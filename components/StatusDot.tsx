const COLORS: Record<string, string> = {
  streaming: "#8A9186",
  running: "#B8862F",
  done: "#2F6B4E",
  error: "#C1441E",
};

export function StatusDot({ variant }: { variant: "streaming" | "running" | "done" | "error" }) {
  const color = COLORS[variant];
  return (
    <span className="relative inline-flex h-2 w-2">
      {(variant === "streaming" || variant === "running") && (
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
          style={{ backgroundColor: color }}
        />
      )}
      <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}
