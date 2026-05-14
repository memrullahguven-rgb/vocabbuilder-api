import { db } from "../lib/jsonDb.js";
import { PLAN_LIMITS, normalizePlan } from "../config/plans.js";

function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function monthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

function createEmptyDaily(userId, plan, date) {
  return {
    id: `${userId}_${date}`,
    user_id: userId,
    plan,
    date,
    content_generation_count: 0,
    sentence_correction_count: 0,
    essay_feedback_count: 0,
    total_requests: 0,
    total_estimated_cost: 0,
    duplicate_prompt_hits: 0,
    dual_model_count: 0,
    last_request_time: null,
  };
}

function createEmptyMonthly(userId, month) {
  return {
    id: `${userId}_${month}`,
    user_id: userId,
    month,
    input_tokens: 0,
    output_tokens: 0,
    total_estimated_cost: 0,
  };
}

export function getTodayUsage(userId, plan) {
  const rows = db.readDailyUsage();
  const date = todayKey();
  const normalizedPlan = normalizePlan(plan);
  let row = rows.find((entry) => entry.user_id === userId && entry.date === date);
  if (!row) {
    row = createEmptyDaily(userId, normalizedPlan, date);
    rows.push(row);
    db.writeDailyUsage(rows);
  }
  return row;
}

export function getMonthUsage(userId) {
  const rows = db.readMonthlyUsage();
  const month = monthKey();
  let row = rows.find((entry) => entry.user_id === userId && entry.month === month);
  if (!row) {
    row = createEmptyMonthly(userId, month);
    rows.push(row);
    db.writeMonthlyUsage(rows);
  }
  return row;
}

export function buildUsageSummary(userId, plan) {
  const normalizedPlan = normalizePlan(plan);
  const today = getTodayUsage(userId, normalizedPlan);
  const month = getMonthUsage(userId);
  const limits = PLAN_LIMITS[normalizedPlan];
  return {
    user_id: userId,
    plan: normalizedPlan,
    limits: {
      content_calls: limits.contentGenerationPerDay,
      sentence_corrections: limits.sentenceCorrectionPerDay,
      essay_feedback: limits.essayFeedbackPerDay,
      total_requests: limits.totalRequestsPerDay,
    },
    remaining: {
      content_calls: Math.max(0, limits.contentGenerationPerDay - today.content_generation_count),
      sentence_corrections: Math.max(0, limits.sentenceCorrectionPerDay - today.sentence_correction_count),
      essay_feedback: Math.max(0, limits.essayFeedbackPerDay - today.essay_feedback_count),
      total_requests: Math.max(0, limits.totalRequestsPerDay - today.total_requests),
    },
    today,
    month,
  };
}

export function recordUsage({
  userId,
  plan,
  taskType,
  providerUsed,
  modelUsed,
  inputTokens,
  outputTokens,
  estimatedCost,
  status,
  dualModel = false,
}) {
  const normalizedPlan = normalizePlan(plan);
  const dailyRows = db.readDailyUsage();
  const monthlyRows = db.readMonthlyUsage();
  const usageLogs = db.readUsageLogs();

  const date = todayKey();
  const month = monthKey();
  const dailyIndex = dailyRows.findIndex((entry) => entry.user_id === userId && entry.date === date);
  const monthlyIndex = monthlyRows.findIndex((entry) => entry.user_id === userId && entry.month === month);

  const daily = dailyIndex >= 0 ? dailyRows[dailyIndex] : createEmptyDaily(userId, normalizedPlan, date);
  const monthly = monthlyIndex >= 0 ? monthlyRows[monthlyIndex] : createEmptyMonthly(userId, month);

  daily.total_requests += 1;
  daily.total_estimated_cost += estimatedCost;
  daily.last_request_time = new Date().toISOString();
  if (taskType.includes("feedback") || taskType === "academic_feedback") daily.essay_feedback_count += 1;
  else if (taskType === "sentence_correction") daily.sentence_correction_count += 1;
  else daily.content_generation_count += 1;
  if (dualModel) daily.dual_model_count += 1;

  monthly.input_tokens += inputTokens;
  monthly.output_tokens += outputTokens;
  monthly.total_estimated_cost += estimatedCost;

  const log = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    user_id: userId,
    task_type: taskType,
    provider_used: providerUsed,
    model_used: modelUsed,
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    estimated_cost: estimatedCost,
    status,
    created_at: new Date().toISOString(),
  };

  if (dailyIndex >= 0) dailyRows[dailyIndex] = daily;
  else dailyRows.push(daily);
  if (monthlyIndex >= 0) monthlyRows[monthlyIndex] = monthly;
  else monthlyRows.push(monthly);
  usageLogs.push(log);

  db.writeDailyUsage(dailyRows);
  db.writeMonthlyUsage(monthlyRows);
  db.writeUsageLogs(usageLogs);

  return { daily, monthly, log };
}
