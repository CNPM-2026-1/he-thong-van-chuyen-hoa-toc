import { PrismaService } from '../prisma/prisma.service';
import { IdempotencyService } from './idempotency.service';

const ACTOR_ID = '11111111-1111-4111-8111-111111111111';
const VALID_KEY = '22222222-2222-4222-8222-222222222222';

describe('IdempotencyService', () => {
  let service: IdempotencyService;
  let tx: any;
  let prisma: any;

  beforeEach(() => {
    tx = {
      idempotencyRecord: {
        findUnique: jest.fn(),
        delete: jest.fn(),
        create: jest.fn(),
      },
    };
    prisma = {
      $transaction: jest.fn(async (fn: any) => fn(tx)),
      idempotencyRecord: {
        findUnique: jest.fn(),
      },
    };
    service = new IdempotencyService(prisma as unknown as PrismaService);
  });

  it('rejects missing or non-UUID Idempotency-Key', async () => {
    await expect(
      service.executeWithMeta(ACTOR_ID, 'POST:/test', undefined, {}, async () => ({ ok: true })),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(
      service.executeWithMeta(ACTOR_ID, 'POST:/test', 'not-a-uuid', {}, async () => ({ ok: true })),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('executes work once, persists record, and replays with replayed=true regardless of key ordering', async () => {
    let storedRecord: any = null;
    tx.idempotencyRecord.findUnique.mockImplementation(async () => storedRecord);
    tx.idempotencyRecord.create.mockImplementation(async ({ data }: any) => {
      storedRecord = { id: 'rec-1', ...data };
      return storedRecord;
    });

    const work = jest.fn(async () => ({ id: 'res-1', amount: 500000 }));
    const first = await service.executeWithMeta(ACTOR_ID, 'POST:/test', VALID_KEY, { b: 2, a: 1 }, work);
    expect(first).toEqual({ data: { id: 'res-1', amount: 500000 }, replayed: false });
    expect(work).toHaveBeenCalledTimes(1);

    const second = await service.executeWithMeta(ACTOR_ID, 'POST:/test', VALID_KEY, { a: 1, b: 2 }, work);
    expect(second).toEqual({ data: { id: 'res-1', amount: 500000 }, replayed: true });
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('throws 409 IDEMPOTENCY_KEY_REUSED when key is reused with different payload', async () => {
    let storedRecord: any = null;
    tx.idempotencyRecord.findUnique.mockImplementation(async () => storedRecord);
    tx.idempotencyRecord.create.mockImplementation(async ({ data }: any) => {
      storedRecord = { id: 'rec-1', ...data };
      return storedRecord;
    });

    await service.executeWithMeta(ACTOR_ID, 'POST:/test', VALID_KEY, { amount: 100 }, async () => ({ ok: true }));

    await expect(
      service.executeWithMeta(ACTOR_ID, 'POST:/test', VALID_KEY, { amount: 200 }, async () => ({ ok: true })),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('replaces expired record and runs work fresh', async () => {
    tx.idempotencyRecord.findUnique.mockResolvedValue({
      id: 'expired-1',
      requestHash: 'old',
      response: { stale: true },
      expiresAt: new Date(Date.now() - 1000),
    });

    const res = await service.executeWithMeta(ACTOR_ID, 'POST:/test', VALID_KEY, { x: 1 }, async () => ({ fresh: true }));

    expect(tx.idempotencyRecord.delete).toHaveBeenCalledWith({ where: { id: 'expired-1' } });
    expect(res).toEqual({ data: { fresh: true }, replayed: false });
  });
});
