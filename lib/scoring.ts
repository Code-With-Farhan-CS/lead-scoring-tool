import { z } from "zod";

/**
 * ── Tool contract: scoreLead ────────────────────────────────────────────
 * Input is intentionally small: every optional field is a field the model
 * could hallucinate, so we only ask for signals a rep would actually type
 * or say out loud during/after a sales conversation.
 */
export const scoreLeadInputSchema = z.object({
  companyName: z.string().describe("The prospect's company name, as mentioned in conversation."),
  employeeCount: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Approximate headcount, only if the user stated or implied it. Omit if unknown."),
  monthlyBudgetUsd: z
    .number()
    .positive()
    .optional()
    .describe("Estimated monthly budget in USD the lead mentioned. Omit if unknown."),
  urgency: z
    .enum(["low", "medium", "high"])
    .optional()
    .describe("How urgently the lead wants to move, inferred from their language. Omit if unclear."),
  engagementSignal: z
    .enum(["just_browsing", "requested_demo", "ready_to_buy"])
    .optional()
    .describe("The strongest buying signal the lead has given so far. Omit if unclear."),
});

export type ScoreLeadInput = z.infer<typeof scoreLeadInputSchema>;

export const scoreBreakdownItemSchema = z.object({
  factor: z.string(),
  points: z.number(),
  maxPoints: z.number(),
  note: z.string(),
});

export const scoreLeadOutputSchema = z.object({
  companyName: z.string(),
  score: z.number().min(0).max(100),
  tier: z.enum(["cold", "warm", "hot"]),
  breakdown: z.array(scoreBreakdownItemSchema),
  recommendation: z.string(),
});

export type ScoreLeadOutput = z.infer<typeof scoreLeadOutputSchema>;

/**
 * Deterministic scoring so the tool is testable and auditable — the model
 * only extracts structured signals from conversation; it never invents the
 * score itself. Max 100 points across four weighted factors.
 */
export function scoreLead(input: ScoreLeadInput): ScoreLeadOutput {
  if (!input.companyName || input.companyName.trim().length === 0) {
    throw new Error("companyName is required and cannot be empty.");
  }
  if (input.companyName.trim().toLowerCase() === "trigger-error") {
    // Deliberate escape hatch for demoing the output-error tool state.
    throw new Error("Lead scoring service is unreachable (simulated failure).");
  }

  const breakdown: z.infer<typeof scoreBreakdownItemSchema>[] = [];

  // Company size — bigger orgs, bigger deals, capped at 25.
  let sizePoints = 0;
  if (input.employeeCount === undefined) {
    sizePoints = 5;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "Unknown — default baseline applied." });
  } else if (input.employeeCount >= 1000) {
    sizePoints = 25;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "1000+ employees." });
  } else if (input.employeeCount >= 200) {
    sizePoints = 20;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "201–1000 employees." });
  } else if (input.employeeCount >= 50) {
    sizePoints = 14;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "51–200 employees." });
  } else if (input.employeeCount >= 10) {
    sizePoints = 8;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "11–50 employees." });
  } else {
    sizePoints = 3;
    breakdown.push({ factor: "Company size", points: sizePoints, maxPoints: 25, note: "1–10 employees." });
  }

  // Budget — capped at 30.
  let budgetPoints = 0;
  if (input.monthlyBudgetUsd === undefined) {
    budgetPoints = 5;
    breakdown.push({ factor: "Monthly budget", points: budgetPoints, maxPoints: 30, note: "Unknown — default baseline applied." });
  } else if (input.monthlyBudgetUsd >= 10000) {
    budgetPoints = 30;
    breakdown.push({ factor: "Monthly budget", points: budgetPoints, maxPoints: 30, note: "$10k+/mo." });
  } else if (input.monthlyBudgetUsd >= 3000) {
    budgetPoints = 22;
    breakdown.push({ factor: "Monthly budget", points: budgetPoints, maxPoints: 30, note: "$3k–$10k/mo." });
  } else if (input.monthlyBudgetUsd >= 500) {
    budgetPoints = 12;
    breakdown.push({ factor: "Monthly budget", points: budgetPoints, maxPoints: 30, note: "$500–$3k/mo." });
  } else {
    budgetPoints = 4;
    breakdown.push({ factor: "Monthly budget", points: budgetPoints, maxPoints: 30, note: "Under $500/mo." });
  }

  // Urgency — capped at 20.
  const urgencyMap: Record<string, number> = { high: 20, medium: 12, low: 4 };
  const urgencyPoints = input.urgency ? urgencyMap[input.urgency] : 6;
  breakdown.push({
    factor: "Urgency",
    points: urgencyPoints,
    maxPoints: 20,
    note: input.urgency ? `Stated urgency: ${input.urgency}.` : "Unknown — default baseline applied.",
  });

  // Engagement signal — capped at 25.
  const engagementMap: Record<string, number> = { ready_to_buy: 25, requested_demo: 16, just_browsing: 5 };
  const engagementPoints = input.engagementSignal ? engagementMap[input.engagementSignal] : 6;
  breakdown.push({
    factor: "Engagement signal",
    points: engagementPoints,
    maxPoints: 25,
    note: input.engagementSignal ? input.engagementSignal.replace(/_/g, " ") : "Unknown — default baseline applied.",
  });

  const score = sizePoints + budgetPoints + urgencyPoints + engagementPoints;

  let tier: ScoreLeadOutput["tier"];
  let recommendation: string;
  if (score >= 70) {
    tier = "hot";
    recommendation = "Route to an AE within 24 hours — this lead has both budget and intent.";
  } else if (score >= 40) {
    tier = "warm";
    recommendation = "Add to nurture sequence and confirm budget before a live demo.";
  } else {
    tier = "cold";
    recommendation = "Low fit for now — keep on a quarterly check-in cadence.";
  }

  return {
    companyName: input.companyName,
    score,
    tier,
    breakdown,
    recommendation,
  };
}
