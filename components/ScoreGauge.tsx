const TIER_COLOR: Record<"cold" | "warm" | "hot", string> = {
  cold: "#3E6FA6",
  warm: "#B8862F",
  hot: "#C1441E",
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

// Sweep runs from -90deg (score 0) to +90deg (score 100), mapped over bands.
const BANDS: { from: number; to: number; tier: "cold" | "warm" | "hot" }[] = [
  { from: -90, to: -18, tier: "cold" }, // 0–40
  { from: -18, to: 36, tier: "warm" }, // 40–70
  { from: 36, to: 90, tier: "hot" }, // 70–100
];

export function ScoreGauge({ score, tier }: { score: number; tier: "cold" | "warm" | "hot" }) {
  const cx = 100;
  const cy = 92;
  const r = 72;
  const needleAngle = -90 + (Math.min(Math.max(score, 0), 100) / 100) * 180;
  const needleTip = polarToCartesian(cx, cy, r - 14, needleAngle);
  const ticks = Array.from({ length: 11 }, (_, i) => -90 + i * 18);

  return (
    <svg viewBox="0 0 200 110" className="w-full max-w-[220px]">
      {BANDS.map((b) => (
        <path
          key={b.tier}
          d={arcPath(cx, cy, r, b.from, b.to)}
          fill="none"
          stroke={TIER_COLOR[b.tier]}
          strokeOpacity={b.tier === tier ? 0.9 : 0.22}
          strokeWidth={10}
          strokeLinecap="butt"
        />
      ))}
      {ticks.map((angle) => {
        const outer = polarToCartesian(cx, cy, r + 8, angle);
        const inner = polarToCartesian(cx, cy, r - 2, angle);
        return (
          <line
            key={angle}
            x1={inner.x}
            y1={inner.y}
            x2={outer.x}
            y2={outer.y}
            stroke="#152018"
            strokeOpacity={0.25}
            strokeWidth={1}
          />
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={needleTip.x}
        y2={needleTip.y}
        stroke="#152018"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={4} fill="#152018" />
      <text x={cx} y={cy - 24} textAnchor="middle" className="font-mono" fontSize={26} fontWeight={600} fill="#152018">
        {score}
      </text>
      <text
        x={cx}
        y={cy - 8}
        textAnchor="middle"
        className="font-mono"
        fontSize={9}
        letterSpacing={2}
        fill="#5B665A"
      >
        / 100
      </text>
    </svg>
  );
}
