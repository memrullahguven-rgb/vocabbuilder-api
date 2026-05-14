export const PLAN_LIMITS = {
  FREE: {
    contentGenerationPerDay: 3,
    sentenceCorrectionPerDay: 5,
    essayFeedbackPerDay: 0,
    totalRequestsPerDay: 15,
    maxWords: 15,
    maxInputChars: 1200,
    answerVerbosity: "short",
    allowLongWriting: false,
    allowDualModel: false,
  },
  PRO: {
    contentGenerationPerDay: 20,
    sentenceCorrectionPerDay: 50,
    essayFeedbackPerDay: 5,
    totalRequestsPerDay: 120,
    maxWords: 50,
    maxInputChars: 5000,
    answerVerbosity: "medium",
    allowLongWriting: true,
    allowDualModel: false,
  },
  MAX: {
    contentGenerationPerDay: 200,
    sentenceCorrectionPerDay: 200,
    essayFeedbackPerDay: 20,
    totalRequestsPerDay: 500,
    maxWords: 120,
    maxInputChars: 12000,
    answerVerbosity: "detailed",
    allowLongWriting: true,
    allowDualModel: true,
  },
};

export const PLAN_PRICING = {
  FREE: { monthlyPrice: 0, currency: "USD" },
  PRO: { monthlyPrice: 5.99, currency: "USD" },
  MAX: { monthlyPrice: 14.99, currency: "USD" },
};

export function normalizePlan(plan) {
  const upper = String(plan || "FREE").toUpperCase();
  return PLAN_LIMITS[upper] ? upper : "FREE";
}
