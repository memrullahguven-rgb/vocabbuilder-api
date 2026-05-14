const env = process.env;

export const MODEL_CATALOG = {
  OPENAI_GPT54: {
    provider: "openai",
    model: env.OPENAI_MODEL_GPT54 || "gpt-5.4",
    qualityTier: "premium",
    inputPricePer1M: 5,
    outputPricePer1M: 15,
  },
  OPENAI_GPT54_MINI: {
    provider: "openai",
    model: env.OPENAI_MODEL_GPT54_MINI || "gpt-5.4-mini",
    qualityTier: "balanced",
    inputPricePer1M: 0.6,
    outputPricePer1M: 2.4,
  },
  GEMINI_FLASH_LITE: {
    provider: "gemini",
    model: env.GEMINI_MODEL_FLASH_LITE || "gemini-2.5-flash-lite",
    qualityTier: "budget",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.4,
  },
  GEMINI_FLASH: {
    provider: "gemini",
    model: env.GEMINI_MODEL_FLASH || "gemini-2.5-flash",
    qualityTier: "balanced",
    inputPricePer1M: 0.35,
    outputPricePer1M: 1.2,
  },
  GEMINI_PRO: {
    provider: "gemini",
    model: env.GEMINI_MODEL_PRO || "gemini-2.5-pro",
    qualityTier: "premium",
    inputPricePer1M: 1.25,
    outputPricePer1M: 5,
  },
  DEEPSEEK_FLASH: {
    provider: "deepseek",
    model: env.DEEPSEEK_MODEL_FLASH || "deepseek-chat",
    qualityTier: "budget",
    inputPricePer1M: 0.14,
    outputPricePer1M: 0.28,
  },
  DEEPSEEK_PRO: {
    provider: "deepseek",
    model: env.DEEPSEEK_MODEL_PRO || "deepseek-reasoner",
    qualityTier: "premium",
    inputPricePer1M: 0.55,
    outputPricePer1M: 2.19,
  },
};

export const FALLBACK_MAP = {
  GEMINI_FLASH_LITE: ["DEEPSEEK_FLASH"],
  DEEPSEEK_FLASH: ["GEMINI_FLASH_LITE"],
  GEMINI_FLASH: ["OPENAI_GPT54_MINI"],
  OPENAI_GPT54_MINI: ["GEMINI_FLASH"],
  OPENAI_GPT54: ["GEMINI_PRO", "OPENAI_GPT54_MINI"],
  GEMINI_PRO: ["OPENAI_GPT54_MINI"],
  DEEPSEEK_PRO: ["GEMINI_FLASH", "OPENAI_GPT54_MINI"],
};
