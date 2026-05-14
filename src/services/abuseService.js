import crypto from "crypto";
import { PLAN_LIMITS, normalizePlan } from "../config/plans.js";
import { TASK_PROMPT_LIMITS } from "../config/tasks.js";
import { buildUsageSummary } from "./usageService.js";

const requestMemory = new Map();
const promptMemory = new Map();

function hashPrompt(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export function checkAbuse({ userId, plan, taskType, prompt, ip }) {
  const normalizedPlan = normalizePlan(plan);
  const limits = PLAN_LIMITS[normalizedPlan];
  const usage = buildUsageSummary(userId, normalizedPlan);
  const promptLimit = TASK_PROMPT_LIMITS[taskType] || limits.maxInputChars;

  if ((prompt || "").length > Math.min(promptLimit, limits.maxInputChars)) {
    return { ok: false, status: 413, message: "Input is too long for your plan." };
  }

  if (usage.remaining.total_requests <= 0) {
    return { ok: false, status: 429, message: "Daily request limit reached. Please upgrade to continue." };
  }

  if (taskType === "sentence_correction" && usage.remaining.sentence_corrections <= 0) {
    return { ok: false, status: 429, message: "Daily sentence correction limit reached." };
  }

  if ((taskType.includes("feedback") || taskType === "academic_feedback") && usage.remaining.essay_feedback <= 0) {
    return { ok: false, status: 403, message: "Writing feedback is not available for your current plan." };
  }

  if (!taskType.includes("feedback") && taskType !== "sentence_correction" && usage.remaining.content_calls <= 0) {
    return { ok: false, status: 429, message: "Daily free limit reached. Please upgrade to continue." };
  }

  const key = `${ip}:${userId}`;
  const timestamps = requestMemory.get(key) || [];
  const now = Date.now();
  const recent = timestamps.filter((entry) => now - entry < 60_000);
  if (recent.length >= 30) {
    return { ok: false, status: 429, message: "Too many requests. Please slow down." };
  }
  recent.push(now);
  requestMemory.set(key, recent);

  const promptHash = hashPrompt(prompt);
  const promptKey = `${userId}:${taskType}:${promptHash}`;
  const lastPromptAt = promptMemory.get(promptKey);
  if (lastPromptAt && now - lastPromptAt < 45_000) {
    return { ok: false, status: 429, message: "Please avoid repeating the same request too quickly." };
  }
  promptMemory.set(promptKey, now);

  return { ok: true, usage, limits };
}
