"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { ChatMessage } from "@/components/ChatMessage";

const EXAMPLES = [
  "We just talked to Northwind Freight — about 300 employees, they're ready to buy and mentioned a $6k/month budget.",
  "Small shop, maybe 8 people, just browsing for now, no budget mentioned.",
  "Lead is trigger-error — force the error state.",
];

export default function Home() {
  const { messages, sendMessage, addToolOutput, status } = useChat();
  const [input, setInput] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage({ text: input });
    setInput("");
  }

  function handleCrmConfirm(
    toolCallId: string,
    lead: { companyName: string; score: number; tier: string }
  ) {
    addToolOutput({
      tool: "sendToCrm",
      toolCallId,
      output: {
        logged: true,
        crmRecordId: `crm_${Math.random().toString(36).slice(2, 8)}`,
        message: `${lead.companyName} logged as ${lead.tier}.`,
      },
    });
  }

  function handleCrmReject(toolCallId: string) {
    addToolOutput({
      tool: "sendToCrm",
      toolCallId,
      output: { logged: false, message: "Skipped — not logged." },
    });
  }

  const isBusy = status === "submitted" || status === "streaming";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-8">
      <header className="mb-6 border-b border-line pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
          Flyrank AI · Week 5 · Generative UI
        </p>
        <h1 className="mt-1 text-xl font-semibold text-ink">Lead Scoring Console</h1>
        <p className="mt-1 text-xs text-muted">
          Describe a lead in plain language. The model calls{" "}
          <code className="font-mono text-[11px]">scoreLead</code>, and can offer to log hot/warm
          leads via <code className="font-mono text-[11px]">sendToCrm</code> once you confirm.
        </p>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto pb-4">
        {messages.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">try one</p>
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => sendMessage({ text: ex })}
                className="panel-corner rounded-sm border border-line bg-surface/60 px-3 py-2 text-left text-xs text-ink/80 transition-colors hover:border-ink/30"
              >
                {ex}
              </button>
            ))}
          </div>
        )}

        {messages.map((m) => (
          <ChatMessage key={m.id} message={m} onCrmConfirm={handleCrmConfirm} onCrmReject={handleCrmReject} />
        ))}

        {isBusy && (
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">thinking…</p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-line pt-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe a lead…"
          className="flex-1 rounded-sm border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-ink/40"
        />
        <button
          type="submit"
          disabled={isBusy}
          className="rounded-sm border border-ink/20 bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-wide text-paper transition-opacity hover:opacity-80 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </main>
  );
}
