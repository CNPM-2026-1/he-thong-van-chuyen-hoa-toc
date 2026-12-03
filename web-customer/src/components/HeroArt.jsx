// Minh họa: xe khách chở kiện hàng lao nhanh giữa hai bến
export default function HeroArt() {
  return (
    <svg viewBox="0 0 520 300" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" role="img" aria-label="Xe chở hàng hỏa tốc">
      <defs>
        <linearGradient id="bus" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#ffe6d6" /></linearGradient>
        <linearGradient id="road" x1="0" x2="1"><stop offset="0" stopColor="#5a1709" stopOpacity="0" /><stop offset=".3" stopColor="#5a1709" stopOpacity=".55" /><stop offset="1" stopColor="#5a1709" stopOpacity=".55" /></linearGradient>
      </defs>
      <rect x="0" y="238" width="520" height="34" fill="url(#road)" rx="4" />
      {[30, 110, 190, 270, 350, 430].map((x) => <rect key={x} x={x} y="253" width="44" height="4" rx="2" fill="#ffd9a8" opacity=".7" />)}
      {[[18, 128, 120], [6, 160, 90], [26, 190, 140]].map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height="6" rx="3" fill="#fff" opacity={0.35 - i * 0.07} />)}
      <g transform="translate(150 96)">
        <ellipse cx="160" cy="150" rx="170" ry="10" fill="#4a1206" opacity=".35" />
        <rect x="0" y="0" width="330" height="132" rx="22" fill="url(#bus)" />
        <path d="M290 0h18a22 22 0 0 1 22 22v70h-60V20a20 20 0 0 1 20-20z" fill="#ffd2bc" />
        <rect x="282" y="14" width="40" height="48" rx="8" fill="#9e2410" opacity=".85" />
        {[18, 78, 138, 198].map((x) => <rect key={x} x={x} y="16" width="50" height="38" rx="7" fill="#9e2410" opacity=".85" />)}
        <rect x="0" y="72" width="330" height="16" fill="#d9381e" />
        <text x="100" y="112" fontSize="18" fontWeight="800" fill="#d9381e" fontFamily="Be Vietnam Pro, sans-serif">HỎA TỐC</text>
        <g transform="translate(150 -46)">
          <rect x="0" y="16" width="60" height="44" rx="5" fill="#ffb020" /><rect x="26" y="16" width="8" height="44" fill="#e08d00" />
          <rect x="66" y="0" width="74" height="60" rx="5" fill="#ffc95c" /><rect x="98" y="0" width="10" height="60" fill="#e8a020" />
        </g>
        {[62, 262].map((x) => (
          <g key={x} transform={`translate(${x} 132)`}>
            <circle r="26" fill="#2b0d05" /><circle r="11" fill="#ffd9a8" />
          </g>
        ))}
      </g>
    </svg>
  );
}
