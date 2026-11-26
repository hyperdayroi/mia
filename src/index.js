import { Client, GatewayIntentBits, ActivityType } from "discord.js";
import mia from "./mia.js";
import { OWNER_ID, DISCORD_TOKEN, HISTORY_LIMIT, COOLDOWN_MS, MAX_RUNTIME_MS } from "./config.js";
import { callChatModel } from "./ai.js";
import { stripThink, splitMessage } from "./text.js";
import { buildChat } from "./history.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildEmojisAndStickers // để prompt liệt kê emoji server
  ]
});

const cooldowns = new Map(); // userId -> timestamp (RAM)

client.once("ready", () => {
  console.log(`Mia online: ${client.user.tag}`);
  client.user.setPresence({
    activities: [{ name: mia.presence.name, type: ActivityType.Playing }],
    status: "online"
  });
});

client.on("messageCreate", async msg => {
  if (msg.author.bot || !msg.guild) return;
  // Không bị kích hoạt bởi @everyone / @role
  if (!msg.mentions.has(client.user, { ignoreEveryone: true, ignoreRoles: true })) return;

  const content = msg.content.replace(new RegExp(`<@!?${client.user.id}>`, "g"), "").trim();
  if (!content) return;

  const uid = msg.author.id;
  const now = Date.now();
  if (now - (cooldowns.get(uid) || 0) < COOLDOWN_MS) return;
  cooldowns.set(uid, now);

  try {
    // Đọc HISTORY_LIMIT tin gần nhất trước tin đang hỏi
    const fetched = await msg.channel.messages
      .fetch({ limit: HISTORY_LIMIT, before: msg.id })
      .catch(err => {
        console.warn("Không đọc được lịch sử kênh:", err.message);
        return null;
      });
    const chat = buildChat(fetched ? [...fetched.values()] : [], msg, content, client.user.id);

    let repliedMsg = msg.reference?.message;
    if (!repliedMsg && msg.reference) {
      repliedMsg = await msg.fetchReference().catch(() => null);
    }
    const image = msg.attachments.first() || repliedMsg?.attachments?.first();
    if (image) {
      const last = chat[chat.length - 1];
      last.content = [
        { type: "text", text: last.content },
        { type: "image_url", image_url: { url: image.url } }
      ];
    }

    const reply = await callChatModel([
      { role: "system", content: mia.systemPrompt(uid, msg.guild) },
      ...chat
    ]);
    const finalReply = (stripThink(reply || "Lag.") || "Lag.").replace(/^\s*Mia\s*:\s*/i, "");

    const parts = splitMessage(finalReply);
    const noPing = { parse: [], repliedUser: true };
    await msg.reply({ content: parts[0], allowedMentions: noPing });
    for (let i = 1; i < parts.length; i++) {
      await msg.channel.send({ content: parts[i], allowedMentions: { parse: [] } });
    }
  } catch (err) {
    console.error(err);
    msg.reply({ content: mia.apiErrorApology, allowedMentions: { parse: [] } }).catch(() => {});
  }
});

process.on("unhandledRejection", err => console.error("unhandledRejection:", err));

async function shutdown(reason) {
  console.log(`Tắt Mia (${reason})`);
  await client.destroy();
  process.exit(0);
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
setTimeout(() => shutdown("hết phiên, workflow sẽ nối phiên mới"), MAX_RUNTIME_MS);

await client.login(DISCORD_TOKEN);
