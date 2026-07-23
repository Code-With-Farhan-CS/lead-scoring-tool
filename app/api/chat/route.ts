import { google } from "@ai-sdk/google";
import { streamText, convertToModelMessages, tool, type UIMessage } from "ai";
import { z } from "zod";
import { scoreLead, scoreLeadInputSchema, scoreLeadOutputSchema } from "@/lib/scoring";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: google("gemini-2.5-flash"),
    system:
      "You are a sales assistant for Flyrank AI. When the user describes a lead or prospect, " +
      "extract only the signals they actually gave you and call scoreLead — do not invent company " +
      "size, budget, urgency, or engagement signal. After scoring, if the tier is 'warm' or 'hot', " +
      "offer to log the lead to the CRM by calling sendToCrm, but let the user confirm before it runs. " +
      "Keep replies short; the UI renders the tool results, so don't repeat the numbers back in prose.",
    messages: convertToModelMessages(messages),
    tools: {
      // ── Server tool: runs immediately, no user confirmation needed ──
      scoreLead: tool({
        description:
          "Score a sales lead from 0–100 based on company size, budget, urgency, and engagement signal. " +
          "Only pass fields the user actually mentioned; omit anything unknown.",
        inputSchema: scoreLeadInputSchema,
        outputSchema: scoreLeadOutputSchema,
        execute: async (input) => {
          // Simulated latency so the input-streaming -> output-available
          // transition is actually visible in the UI during a demo.
          await new Promise((r) => setTimeout(r, 900));
          return scoreLead(input);
        },
      }),

      // ── Client-confirmation tool: no execute() ──
      // Omitting execute() means the SDK pauses after input-available and
      // waits for the client to call addToolResult once the user has
      // confirmed or rejected the action in the UI.
      sendToCrm: tool({
        description:
          "Log a scored lead to the CRM. Always ask the user to confirm in the UI before this runs — " +
          "never assume consent.",
        inputSchema: z.object({
          companyName: z.string().describe("The company name to log."),
          score: z.number().min(0).max(100).describe("The score returned by scoreLead."),
          tier: z.enum(["cold", "warm", "hot"]).describe("The tier returned by scoreLead."),
        }),
        outputSchema: z.object({
          logged: z.boolean(),
          crmRecordId: z.string().optional(),
          message: z.string(),
        }),
        // No execute — this is intentionally a client-side / human-in-the-loop tool.
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}
