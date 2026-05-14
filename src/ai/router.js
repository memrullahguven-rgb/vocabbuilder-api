import { CRITICAL_TASKS, TASK_TYPES } from "../config/tasks.js";
import { FALLBACK_MAP, MODEL_CATALOG } from "../config/models.js";
import { normalizePlan } from "../config/plans.js";
import { callOpenAI } from "./providers/openaiProvider.js";
import { callGemini } from "./providers/geminiProvider.js";
import { callDeepSeek } from "./providers/deepseekProvider.js";

function callProvider(provider, args) {
  if (provider === "openai") return callOpenAI(args);
  if (provider === "gemini") return callGemini(args);
  if (provider === "deepseek") return callDeepSeek(args);
  throw new Error(`Unsupported provider: ${provider}`);
}

function addVerbosityInstruction(prompt, plan) {
  const normalizedPlan = normalizePlan(plan);
  if (normalizedPlan === "FREE") return `${prompt}\n\nReturn concise output with minimal explanation.`;
  if (normalizedPlan === "PRO") return `${prompt}\n\nReturn medium-detail pedagogical feedback.`;
  return `${prompt}\n\nReturn detailed pedagogical feedback with concise structure.`;
}

function selectCandidates({ plan, taskType, monthlyCost }) {
  // Always use the best available models (Gemini 2.5 Pro primary, Flash fallback).
  // User explicitly requested top-tier models for every plan tier.
  void plan; void taskType; void monthlyCost;
  return ["GEMINI_PRO", "GEMINI_FLASH", "GEMINI_FLASH_LITE"];
}

function buildChain(primaryKeys) {
  const seen = new Set();
  const chain = [];
  const queue = [...primaryKeys];
  while (queue.length) {
    const key = queue.shift();
    if (seen.has(key)) continue;
    seen.add(key);
    chain.push(key);
    (FALLBACK_MAP[key] || []).forEach((fallback) => queue.push(fallback));
  }
  return chain;
}

function estimateCost(modelKey, inputTokens, outputTokens) {
  const cfg = MODEL_CATALOG[modelKey];
  if (!cfg) return 0;
  return Number((((inputTokens / 1_000_000) * cfg.inputPricePer1M) + ((outputTokens / 1_000_000) * cfg.outputPricePer1M)).toFixed(6));
}

export async function runRoutedAiCall({
  prompt,
  plan,
  taskType,
  monthUsage,
  allowDualModel,
  dualModelUsedToday,
}) {
  const chain = buildChain(selectCandidates({
    plan,
    taskType,
    monthlyCost: monthUsage.total_estimated_cost,
  }));
  const routedPrompt = addVerbosityInstruction(prompt, plan);
  const errors = [];

  for (const modelKey of chain) {
    try {
      const cfg = MODEL_CATALOG[modelKey];
      const result = await callProvider(cfg.provider, {
        model: cfg.model,
        prompt: routedPrompt,
      });
      const estimatedCost = estimateCost(modelKey, result.inputTokens, result.outputTokens);
      let validation = null;
      let dualModel = false;

      if (
        normalizePlan(plan) === "MAX" &&
        allowDualModel &&
        CRITICAL_TASKS.has(taskType) &&
        dualModelUsedToday < Number(process.env.MAX_DUAL_MODEL_DAILY_LIMIT || 20)
      ) {
        dualModel = true;
        const validatorKey = modelKey === "OPENAI_GPT54" ? "GEMINI_PRO" : "OPENAI_GPT54";
        const validatorCfg = MODEL_CATALOG[validatorKey];
        validation = await callProvider(validatorCfg.provider, {
          model: validatorCfg.model,
          prompt: `Validate this feedback for consistency and pedagogy. Original task: ${taskType}\n\nFeedback:\n${result.text}\n\nReturn short verdict and key disagreement if any.`,
        });
      }

      return {
        text: result.text,
        providerUsed: cfg.provider,
        modelUsed: cfg.model,
        modelKey,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        estimatedCost,
        dualModel,
        validationText: validation?.text || null,
        fallbackHistory: errors,
      };
    } catch (error) {
      errors.push({ modelKey, message: error.message });
    }
  }

  const err = new Error("All AI providers failed.");
  err.fallbackHistory = errors;
  throw err;
}
