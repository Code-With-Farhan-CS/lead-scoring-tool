"use client";

import { AnimatePresence, motion } from "framer-motion";
import { StatusDot } from "./StatusDot";

type PanelVariant = "streaming" | "running" | "done" | "error";

const BORDER: Record<PanelVariant, string> = {
  streaming: "border-line border-dashed",
  running: "border-warm/60",
  done: "border-[#2F6B4E]/50",
  error: "border-hot/60",
};

const LABEL: Record<PanelVariant, string> = {
  streaming: "reading input",
  running: "running",
  done: "output available",
  error: "output error",
};

export function ToolPanel({
  toolName,
  variant,
  children,
  motionKey,
}: {
  toolName: string;
  variant: PanelVariant;
  children: React.ReactNode;
  motionKey: string;
}) {
  return (
    <div className={`panel-corner rounded-sm border bg-surface/80 px-4 py-3 ${BORDER[variant]}`}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusDot variant={variant} />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
            tool · {toolName}
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted/70">
          {LABEL[variant]}
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={motionKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
