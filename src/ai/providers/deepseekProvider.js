const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";

export async function callDeepSeek({ model, prompt }) {
  if (!process.env.DEEPSEEK_API_KEY) throw new Error("DEEPSEEK_API_KEY_MISSING");
  const response = await fetch(DEEPSEEK_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.message || "DeepSeek request failed");
    error.provider = "deepseek";
    throw error;
  }
  const text = data.choices?.[0]?.message?.content || "";
  return {
    text,
    inputTokens: data.usage?.prompt_tokens || estimateTokens(prompt),
    outputTokens: data.usage?.completion_tokens || estimateTokens(text),
  };
}

function estimateTokens(text) {
  return Math.ceil(String(text || "").length / 4);
}
