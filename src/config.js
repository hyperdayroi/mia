// Toàn bộ secret lấy từ env (GitHub Actions Secrets) — không hard-code.
export const OWNER_ID = process.env.OWNER_ID || "1217373421504041000";

export const DISCORD_TOKEN = process.env.DISCORD_TOKEN;

export const AI_PROVIDER = (process.env.AI_PROVIDER || "ckey").toLowerCase().trim();
export const CKEY_API_KEY = process.env.CKEY_API_KEY || "";
export const API_BASE = "https://api.xah.io/v1";
export const CHAT_MODEL = "vuduythanh2023/gemini-3.1-pro-high";

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

// Số tin gần nhất trong kênh được đọc mỗi khi có người hỏi
export const HISTORY_LIMIT = Number(process.env.HISTORY_LIMIT || 20);
export const COOLDOWN_MS = Number(process.env.COOLDOWN_MS || 4000);

// Tự tắt sau N phút để workflow nối phiên mới (job Actions tối đa 6h)
export const MAX_RUNTIME_MS = Number(process.env.MAX_RUNTIME_MIN || 345) * 60 * 1000;

const missing = [];
if (!DISCORD_TOKEN) missing.push("DISCORD_TOKEN");
if (!["ckey", "gemini"].includes(AI_PROVIDER)) {
  console.error(`AI_PROVIDER không hợp lệ: "${AI_PROVIDER}". Chỉ chấp nhận "ckey" hoặc "gemini".`);
  process.exit(1);
}
if (AI_PROVIDER === "ckey" && !CKEY_API_KEY) missing.push("CKEY_API_KEY");
if (AI_PROVIDER === "gemini" && !GEMINI_API_KEY) missing.push("GEMINI_API_KEY");
if (missing.length) {
  console.error(`Thiếu secret: ${missing.join(", ")}`);
  process.exit(1);
}
