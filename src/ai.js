import {
  API_BASE, CKEY_API_KEY, CHAT_MODEL, AI_PROVIDER,
  GEMINI_API_KEY, GEMINI_API_BASE, GEMINI_MODEL
} from "./config.js";

// Thử lại tối đa 3 lần khi API báo quá tải tạm thời (429/500/503)
export async function callChatModel(messages) {
  const call = AI_PROVIDER === "gemini" ? callGemini : callCkey;
  for (let attempt = 1; ; attempt++) {
    try {
      return await call(messages);
    } catch (err) {
      const retryable = /"code":\s*(429|500|503)/.test(err.message);
      if (!retryable || attempt >= 3) throw err;
      await new Promise(r => setTimeout(r, attempt * 2000));
    }
  }
}

async function callCkey(messages) {
  const res = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${CKEY_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages,
      temperature: 0.85,
      top_p: 0.95,
      max_tokens: 800
    })
  });
  const data = await res.json();
  if (!res.ok) {
    console.error("CKEY CHAT ERROR:", JSON.stringify(data));
    throw new Error(JSON.stringify(data));
  }
  return data.choices?.[0]?.message?.content?.trim() || "";
}

// Gemini: system -> systemInstruction, assistant -> model; ảnh (mảng content) chỉ lấy phần text.
async function callGemini(messages) {
  const textOf = c => (Array.isArray(c) ? c.find(p => p.type === "text")?.text || "" : String(c ?? ""));

  const systemInstruction = messages.filter(m => m.role === "system").map(m => textOf(m.content)).join("\n\n");
  const contents = messages
    .filter(m => m.role !== "system")
    .map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: textOf(m.content) }] }));

  const res = await fetch(`${GEMINI_API_BASE}/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      generationConfig: { temperature: 0.85, maxOutputTokens: 800 }
    })
  });
  const data = await res.json();
  if (!res.ok) {
    console.error("GEMINI CHAT ERROR:", JSON.stringify(data));
    throw new Error(JSON.stringify(data));
  }
  return (data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "").trim();
}
