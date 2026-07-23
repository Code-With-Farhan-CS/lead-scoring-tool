import { ScoreGauge } from "./ScoreGauge";
import type { ScoreLeadOutput } from "@/lib/scoring";

const TIER_STYLE: Record<ScoreLeadOutput["tier"], string> = {
  cold: "bg-cold/10 text-cold border-cold/40",
  warm: "bg-warm/10 text-warm border-warm/40",
  hot: "bg-hot/10 text-hot border-hot/40",
};

export function ScoreCard({ result }: { result: ScoreLeadOutput }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="flex flex-col items-center gap-2 sm:w-[220px] sm:shrink-0">
        <ScoreGauge score={result.score} tier={result.tier} />
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${TIER_STYLE[result.tier]}`}
        >
          {result.tier} lead
        </span>
      </div>

      <div className="flex-1">
        <h3 className="font-sans text-sm font-semibold text-ink">{result.companyName}</h3>
        <div className="mt-2 flex flex-col gap-1.5">
          {result.breakdown.map((item) => (
            <div key={item.factor} className="flex items-center gap-2">
              <span className="w-32 shrink-0 font-mono text-[10px] uppercase tracking-wide text-muted">
                {item.factor}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/60">
                <div
                  className="h-full rounded-full bg-ink/70"
                  style={{ width: `${(item.points / item.maxPoints) * 100}%` }}
                />
              </div>
              <span className="w-10 shrink-0 text-right font-mono text-[10px] text-muted">
                {item.points}/{item.maxPoints}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 border-t border-line pt-2 text-xs leading-relaxed text-ink/80">
          {result.recommendation}
        </p>
      </div>
    </div>
  );
}
