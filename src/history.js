const MAX_LEN = 500;
const clip = s => (s.length > MAX_LEN ? `${s.slice(0, MAX_LEN)}...` : s);
const nameOf = m => m.member?.displayName || m.author.username;

// Biến N tin nhắn trước đó + tin đang hỏi thành messages kiểu OpenAI.
// Tin của bot = assistant, còn lại = user (kèm tên để phân biệt người nói).
// Gộp các tin liên tiếp cùng role, và đảm bảo bắt đầu bằng user.
export function buildChat(prior, msg, text, botId) {
  const out = [];
  const push = (role, content) => {
    const last = out[out.length - 1];
    if (last && last.role === role) last.content += `\n${content}`;
    else out.push({ role, content });
  };

  const ordered = [...prior].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  for (const m of ordered) {
    const t = clip((m.cleanContent || "").trim());
    if (!t) continue;
    if (m.author.id === botId) push("assistant", t);
    else push("user", `${nameOf(m)}: ${t}`);
  }
  while (out.length && out[0].role === "assistant") out.shift();

  push("user", `${nameOf(msg)}: ${text}`);
  return out;
}
