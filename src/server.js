import "dotenv/config";
import express from "express";
import cors from "cors";
import { createUser, getUserById, resolveUserFromHeaders, signInUser, updateUserPlan } from "./services/userService.js";
import { buildUsageSummary, getMonthUsage, getTodayUsage, recordUsage } from "./services/usageService.js";
import { normalizePlan, PLAN_PRICING } from "./config/plans.js";
import { checkAbuse } from "./services/abuseService.js";
import { runRoutedAiCall } from "./ai/router.js";

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(",") || true }));
app.use(express.json({ limit: "1mb" }));

function getRequestUser(req) {
  const headerUser = resolveUserFromHeaders(req.headers);
  if (headerUser) return headerUser;
  return null;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/signup", (req, res) => {
  try {
    const user = createUser(req.body);
    res.status(201).json({ user });
  } catch (error) {
    if (error.message === "EMAIL_EXISTS") {
      return res.status(409).json({ message: "Email already registered." });
    }
    return res.status(400).json({ message: "Could not create user." });
  }
});

app.post("/api/auth/signin", (req, res) => {
  try {
    const user = signInUser(req.body);
    res.json({ user });
  } catch {
    res.status(401).json({ message: "Invalid email or password." });
  }
});

app.get("/api/subscription/plan", (req, res) => {
  const user = getRequestUser(req);
  if (!user) return res.status(401).json({ message: "User not found." });
  res.json({
    plan: normalizePlan(user.plan),
    subscription_status: user.subscription_status,
    pricing: PLAN_PRICING[normalizePlan(user.plan)],
  });
});

app.patch("/api/subscription/plan", (req, res) => {
  const user = getRequestUser(req);
  if (!user) return res.status(401).json({ message: "User not found." });
  try {
    const updated = updateUserPlan(user.id, req.body.plan);
    res.json({ user: updated });
  } catch {
    res.status(400).json({ message: "Could not update plan." });
  }
});

app.get("/api/usage/today", (req, res) => {
  const user = getRequestUser(req);
  if (!user) return res.status(401).json({ message: "User not found." });
  res.json(buildUsageSummary(user.id, user.plan));
});

app.get("/api/usage/month", (req, res) => {
  const user = getRequestUser(req);
  if (!user) return res.status(401).json({ message: "User not found." });
  res.json(getMonthUsage(user.id));
});

async function handleAiRequest(req, res, taskType) {
  const user = getRequestUser(req);
  if (!user) return res.status(401).json({ message: "Authentication required." });

  const prompt = String(req.body.prompt || req.body.user_input || "").trim();
  if (!prompt) return res.status(400).json({ message: "Prompt is required." });

  const abuse = checkAbuse({
    userId: user.id,
    plan: user.plan,
    taskType,
    prompt,
    ip: req.ip,
  });
  if (!abuse.ok) {
    return res.status(abuse.status).json({ message: abuse.message });
  }

  try {
    const today = getTodayUsage(user.id, user.plan);
    const month = getMonthUsage(user.id);
    const result = await runRoutedAiCall({
      prompt,
      plan: user.plan,
      taskType,
      monthUsage: month,
      allowDualModel: normalizePlan(user.plan) === "MAX",
      dualModelUsedToday: today.dual_model_count,
    });

    recordUsage({
      userId: user.id,
      plan: user.plan,
      taskType,
      providerUsed: result.providerUsed,
      modelUsed: result.modelUsed,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      estimatedCost: result.estimatedCost,
      status: "success",
      dualModel: result.dualModel,
    });

    res.json({
      text: result.validationText
        ? `${result.text}\n\nValidation note:\n${result.validationText}`
        : result.text,
      meta: {
        provider_used: result.providerUsed,
        model_used: result.modelUsed,
        estimated_cost: result.estimatedCost,
        dual_model: result.dualModel,
      },
    });
  } catch (error) {
    recordUsage({
      userId: user.id,
      plan: user.plan,
      taskType,
      providerUsed: "none",
      modelUsed: "none",
      inputTokens: 0,
      outputTokens: 0,
      estimatedCost: 0,
      status: "failed",
    });
    res.status(502).json({ message: "The AI service is temporarily unavailable. Please try again shortly." });
  }
}

app.post("/api/ai/generate", (req, res) => handleAiRequest(req, res, req.body.taskType || "vocabulary_content_generation"));
app.post("/api/ai/generate-content", (req, res) => handleAiRequest(req, res, "vocabulary_content_generation"));
app.post("/api/ai/correct-sentence", (req, res) => handleAiRequest(req, res, "sentence_correction"));
app.post("/api/ai/generate-quiz", (req, res) => handleAiRequest(req, res, "multiple_choice_generation"));
app.post("/api/ai/writing-feedback", (req, res) => handleAiRequest(req, res, "writing_feedback"));

app.get("/api/users/:id", (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json({ user });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`Vocabulary Builder backend listening on http://localhost:${port}`);
});
