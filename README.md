# Vocabulary Builder with AI Backend

This backend moves all AI provider secrets off the frontend and routes requests by plan, task type, cost, and fallback policy.

## What it includes

- `OpenAI`, `Gemini`, and `DeepSeek` provider adapters
- `FREE`, `PRO`, `MAX` plan limits
- AI router with model selection and fallback
- Daily and monthly usage tracking
- Cost estimation per request
- Abuse protection:
  - rate limiting
  - repeated prompt throttling
  - plan-based input limits
- Auth endpoints for signup/signin
- Subscription and usage endpoints for the frontend

## Quick start

1. Copy `.env.example` to `.env`
2. Put your real provider keys into `.env`
3. Install dependencies:

```bash
npm install
```

4. Start the backend:

```bash
npm run dev
```

The server runs on `http://localhost:3001` by default.

## Important security note

The provider secrets that were previously shared in chat should be treated as compromised.
Rotate all of them in the provider dashboards before deploying this backend.

## Frontend integration

Your frontend should:

- call backend endpoints only
- never send provider API keys
- use backend auth instead of local-only auth
- request usage data from:
  - `GET /api/usage/today`
  - `GET /api/usage/month`
  - `GET /api/subscription/plan`

Recommended next frontend step:

- replace localStorage signup/signin with `/api/auth/signup` and `/api/auth/signin`
- replace local plan switching with `PATCH /api/subscription/plan`
- keep sending only:
  - `taskType`
  - `prompt`
  - user identity/session token
