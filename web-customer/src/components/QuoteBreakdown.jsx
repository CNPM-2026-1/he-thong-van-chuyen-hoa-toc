import { vnd } from "../status";

export default function QuoteBreakdown({ quote }) {
  if (!quote) return null;
  return (
    <div>
      <div className="price-row"><span>Phí cơ bản</span><span>{vnd(quote.baseFeeVnd)}</span></div>
      <div className="price-row"><span>Phí theo cân nặng</span><span>{vnd(quote.weightFeeVnd)}</span></div>
      {quote.expressFeeVnd > 0 && <div className="price-row"><span>Phụ phí hỏa tốc</span><span>{vnd(quote.expressFeeVnd)}</span></div>}
      {quote.codFeeVnd > 0 && <div className="price-row"><span>Phí thu hộ COD</span><span>{vnd(quote.codFeeVnd)}</span></div>}
    </div>
  );
}
