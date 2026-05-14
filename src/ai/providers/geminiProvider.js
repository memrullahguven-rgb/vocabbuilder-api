export async function callGemini({ model, prompt }) {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY_MISSING");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4 },
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error?.message || "Gemini request failed");
    error.provider = "gemini";
    throw error;
  }
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
  return {
    text,
    inputTokens: data.usageMetadata?.promptTokenCount || estimateTokens(prompt),
    outputTokens: data.usageMetadata?.candidatesTokenCount || estimateTokens(text),
  };
}

function estimateTokens(text) {
  return Math.ceil(String(text || "").length / 4);
}
