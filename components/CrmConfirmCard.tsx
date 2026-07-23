"use client";

const TIER_COLOR: Record<string, string> = {
  cold: "text-cold",
  warm: "text-warm",
  hot: "text-hot",
};

export function CrmConfirmCard({
  companyName,
  score,
  tier,
  onConfirm,
  onReject,
  resolved,
}: {
  companyName: string;
  score: number;
  tier: string;
  onConfirm: () => void;
  onReject: () => void;
  resolved?: "confirmed" | "rejected";
}) {
  if (resolved) {
    return (
      <p className="font-mono text-xs text-muted">
        {resolved === "confirmed" ? "Logged to CRM." : "Skipped — not logged."}
      </p>
    );
  }

  return (
    <div>
      <p className="text-xs leading-relaxed text-ink/80">
        Log <span className="font-semibold">{companyName}</span> to the CRM as a{" "}
        <span className={`font-semibold ${TIER_COLOR[tier] ?? ""}`}>{tier}</span> lead scoring{" "}
        <span className="font-mono">{score}/100</span>?
      </p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={onConfirm}
          className="rounded-sm border border-ink/20 bg-ink px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide text-paper transition-opacity hover:opacity-80"
        >
          Confirm
        </button>
        <button
          onClick={onReject}
          className="rounded-sm border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide text-muted transition-colors hover:border-ink/30 hover:text-ink"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
