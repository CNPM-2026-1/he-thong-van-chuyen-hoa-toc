import { Injectable } from '@nestjs/common';
import { Prisma, PriceRule, ServiceLevel } from '@prisma/client';
import { ApiException } from '../common/api-exception';
import { PrismaService } from '../prisma/prisma.service';

export interface PriceQuote {
  currency: 'VND';
  baseFeeVnd: number;
  weightFeeVnd: number;
  expressFeeVnd: number;
  codFeeVnd: number;
  totalVnd: number;
  ruleId: string;
}

export interface QuoteInput {
  routeId: string;
  weightGrams: number;
  serviceLevel: ServiceLevel;
  codAmountVnd?: number;
}

type Db = PrismaService | Prisma.TransactionClient;

/**
 * Công thức cước (khớp ví dụ trong docs/openapi.yaml):
 *   weightFee  = ceil(weightGrams / 1000) * pricePerKgVnd
 *   expressFee = round((baseFee + weightFee) * (expressMultiplier - 1))   (chỉ khi EXPRESS)
 *   codFee     = codFeeVnd                                                 (chỉ khi codAmountVnd > 0)
 *   total      = baseFee + weightFee + expressFee + codFee
 */
@Injectable()
export class PricingService {
  constructor(private readonly prisma: PrismaService) {}

  async quote(input: QuoteInput, db: Db = this.prisma, at = new Date()): Promise<PriceQuote> {
    const route = await db.route.findFirst({
      where: { id: input.routeId, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!route) throw ApiException.notFound('Không tìm thấy tuyến đường');
    const rule = await this.findEffectiveRule(db, route.id, at);
    return this.calculate(rule, input);
  }

  /** Tìm tuyến đang hoạt động nối 2 bến; dùng khi tạo đơn theo bến gửi/bến nhận. */
  async findRouteBetween(db: Db, originStationId: string, destinationStationId: string) {
    const route = await db.route.findFirst({
      where: { originStationId, destinationStationId, deletedAt: null, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!route) {
      throw ApiException.unprocessable(
        'ROUTE_NOT_AVAILABLE',
        'Chưa có tuyến vận chuyển đang hoạt động giữa bến gửi và bến nhận',
      );
    }
    return route;
  }

  async findEffectiveRule(db: Db, routeId: string, at = new Date()): Promise<PriceRule> {
    const rule = await db.priceRule.findFirst({
      where: {
        routeId,
        deletedAt: null,
        isActive: true,
        effectiveFrom: { lte: at },
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: at } }],
      },
      orderBy: { effectiveFrom: 'desc' },
    });
    if (!rule) {
      throw ApiException.unprocessable(
        'PRICE_RULE_NOT_FOUND',
        'Tuyến đường chưa có bảng giá đang có hiệu lực',
      );
    }
    return rule;
  }

  calculate(rule: PriceRule, input: Omit<QuoteInput, 'routeId'>): PriceQuote {
    const baseFeeVnd = rule.baseFeeVnd;
    const weightFeeVnd = Math.ceil(input.weightGrams / 1000) * rule.pricePerKgVnd;
    const expressFeeVnd =
      input.serviceLevel === ServiceLevel.EXPRESS
        ? Math.max(0, Math.round((baseFeeVnd + weightFeeVnd) * (rule.expressMultiplier - 1)))
        : 0;
    const codFeeVnd = (input.codAmountVnd ?? 0) > 0 ? rule.codFeeVnd : 0;
    return {
      currency: 'VND',
      baseFeeVnd,
      weightFeeVnd,
      expressFeeVnd,
      codFeeVnd,
      totalVnd: baseFeeVnd + weightFeeVnd + expressFeeVnd + codFeeVnd,
      ruleId: rule.id,
    };
  }
}
