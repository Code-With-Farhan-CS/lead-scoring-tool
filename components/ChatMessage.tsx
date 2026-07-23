"use client";

import type { UIMessage } from "ai";
import { ToolPanel } from "./ToolPanel";
import { ScoreCard } from "./ScoreCard";
import { CrmConfirmCard } from "./CrmConfirmCard";
import type { ScoreLeadOutput } from "@/lib/scoring";

type CrmOutput = { logged: boolean; crmRecordId?: string; message: string };

export function ChatMessage({
  message,
  onCrmConfirm,
  onCrmReject,
}: {
  message: UIMessage;
  onCrmConfirm: (toolCallId: string, input: { companyName: string; score: number; tier: string }) => void;
  onCrmReject: (toolCallId: string) => void;
}) {
  const isUser = message.role === "user";

  return (
    <div className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}>
      {message.parts.map((part, i) => {
        // ── Plain text ──
        if (part.type === "text") {
          if (!part.text.trim()) return null;
          return (
            <div
              key={i}
              className={`max-w-[85%] rounded-sm px-3.5 py-2 text-sm leading-relaxed ${
                isUser ? "bg-ink text-paper" : "border border-line bg-surface/60 text-ink"
              }`}
            >
              {part.text}
            </div>
          );
        }

        // ── scoreLead tool ──
        if (part.type === "tool-scoreLead") {
          if (part.state === "input-streaming") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="scoreLead" variant="streaming" motionKey="streaming">
                  <p className="font-mono text-[11px] text-muted">
                    {part.input && typeof part.input === "object" && "companyName" in part.input
                      ? `company: ${String((part.input as { companyName?: string }).companyName ?? "…")}`
                      : "receiving input…"}
                  </p>
                </ToolPanel>
              </div>
            );
          }
          if (part.state === "input-available") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="scoreLead" variant="running" motionKey="running">
                  <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 font-mono text-[11px] text-ink/70">
                    {Object.entries(part.input ?? {}).map(([k, v]) => (
                      <>
                        <dt key={`${k}-k`} className="text-muted">
                          {k}
                        </dt>
                        <dd key={`${k}-v`}>{String(v)}</dd>
                      </>
                    ))}
                  </dl>
                </ToolPanel>
              </div>
            );
          }
          if (part.state === "output-available") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="scoreLead" variant="done" motionKey="done">
                  <ScoreCard result={part.output as ScoreLeadOutput} />
                </ToolPanel>
              </div>
            );
          }
          if (part.state === "output-error") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="scoreLead" variant="error" motionKey="error">
                  <p className="text-xs leading-relaxed text-hot">
                    Couldn&apos;t score this lead — {part.errorText}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    Nothing was saved. Try rephrasing the lead details.
                  </p>
                </ToolPanel>
              </div>
            );
          }
        }

        // ── sendToCrm tool (client-confirmation) ──
        if (part.type === "tool-sendToCrm") {
          const input = part.input as { companyName?: string; score?: number; tier?: string } | undefined;

          if (part.state === "input-streaming") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="sendToCrm" variant="streaming" motionKey="streaming">
                  <p className="font-mono text-[11px] text-muted">preparing CRM entry…</p>
                </ToolPanel>
              </div>
            );
          }

          if (part.state === "input-available" && input?.companyName) {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="sendToCrm" variant="running" motionKey="awaiting-confirmation">
                  <CrmConfirmCard
                    companyName={input.companyName}
                    score={input.score ?? 0}
                    tier={input.tier ?? "warm"}
                    onConfirm={() =>
                      onCrmConfirm(part.toolCallId, {
                        companyName: input.companyName!,
                        score: input.score ?? 0,
                        tier: input.tier ?? "warm",
                      })
                    }
                    onReject={() => onCrmReject(part.toolCallId)}
                  />
                </ToolPanel>
              </div>
            );
          }

          if (part.state === "output-available") {
            const output = part.output as CrmOutput;
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="sendToCrm" variant="done" motionKey="done">
                  <p className="font-mono text-[11px] text-ink/70">
                    {output.logged ? `logged · ${output.crmRecordId}` : output.message}
                  </p>
                </ToolPanel>
              </div>
            );
          }

          if (part.state === "output-error") {
            return (
              <div key={i} className="w-full max-w-md">
                <ToolPanel toolName="sendToCrm" variant="error" motionKey="error">
                  <p className="text-xs text-hot">{part.errorText}</p>
                </ToolPanel>
              </div>
            );
          }
        }

        return null;
      })}
    </div>
  );
}
