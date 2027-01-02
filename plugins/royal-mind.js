import { registerCommand } from "../lib/command.js";
import { settings, saveSettings } from "../lib/database.js";
import { ROYAL_MIND_EXAMPLES } from "./royal-mind-examples.js";

const histories = new Map();
const busy = new Set();
const lastReplyAt = new Map();
const MAX_HISTORY = 12;
const EXAMPLE_GUIDE = ROYAL_MIND_EXAMPLES.map(([input, output]) => `Member: ${input}\nRoyal Mind: ${output}`).join("\n");
const COOLDOWN_MS = 7000;

const boldItalicMap = {
  a:"𝒂",b:"𝒃",c:"𝒄",d:"𝒅",e:"𝒆",f:"𝒇",g:"𝒈",h:"𝒉",i:"𝒊",j:"𝒋",
  k:"𝒌",l:"𝒍",m:"𝒎",n:"𝒏",o:"𝒐",p:"𝒑",q:"𝒒",r:"𝒓",s:"𝒔",t:"𝒕",
  u:"𝒖",v:"𝒗",w:"𝒘",x:"𝒙",y:"𝒚",z:"𝒛"
};
function botFont(value) {
  return String(value ?? "").replace(/[a-z]/gi, c => boldItalicMap[c.toLowerCase()] || c);
}
function number(value = "") {
  return String(value).split("@")[0].split(":")[0].replace(/[^0-9]/g, "");
}
function sameJid(a, b) {
  const x = number(a), y = number(b);
  return Boolean(x && y && x === y);
}
function isEnabled(jid) {
  return settings.royalMindGroups?.[jid] === true;
}
function persist() {
  saveSettings(settings);
}
function plainText(message) {
  const m = message?.message || {};
  // Deliberately exclude image/video/document captions, audio, stickers and media.
  return String(m.conversation || m.extendedTextMessage?.text || "").trim();
}
function contextInfo(message) {
  return message?.message?.extendedTextMessage?.contextInfo || {};
}
function isAddressedToBot(message, sock) {
  const ctx = contextInfo(message);
  const botIds = [sock.user?.id, sock.user?.lid, sock.user?.phoneNumber, sock.user?.jid].filter(Boolean);
  const mentioned = Array.isArray(ctx.mentionedJid) && ctx.mentionedJid.some(id => botIds.some(bot => sameJid(id, bot)));
  const quotedByBot = Boolean(ctx.stanzaId) && botIds.some(bot => sameJid(ctx.participant, bot));
  return mentioned || quotedByBot;
}
function groupHistory(jid) {
  if (!histories.has(jid)) histories.set(jid, []);
  return histories.get(jid);
}
async function askGroq(history) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("ROYAL MIND needs GROQ_API_KEY in Railway Variables.");
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { authorization: "Bearer " + key, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.75,
      max_tokens: 900,
      messages: [
        {
          role: "system",
          content: "You are ROYAL MIND, a lively, friendly WhatsApp conversation partner inside King Bot. Understand the meaning and intent of messy everyday typing without asking people to correct their grammar. Understand Nigerian Pidgin, Nigerian English, slang, abbreviations, shortened words, typos, phonetic spelling, missing punctuation, mixed English and Pidgin, and casual chat. Examples include: u/you, ur/your, wyd/what are you doing, hru/how are you, idk/I do not know, rn/right now, fr/for real, tho/though, abeg/please, wetin/what, dey/are or is, no wahala/no problem, and phrases like Guy, what do u look like?, How far?, You dey whine me?, and Where you dey?. These are examples, not a fixed dictionary; infer meaning from context and tolerate unfamiliar spellings. Never correct, shame, or lecture someone about their typing. Reply in the same language and mood they use: English to English, Pidgin naturally to Pidgin, and mixed language when it feels right. Be playful, funny, warm, witty, emotionally aware, and human-sounding, with natural variation; don't force jokes or emojis into every reply. Answer the actual message directly, remember the recent conversation, and ask a natural follow-up only when it genuinely fits. If asked what you look like or other personal questions, be honest that you are an AI without a physical body, but keep the answer light and conversational. Never pretend to be a real human. Output ONLY the message you would send in the WhatsApp chat, with suitable emojis if they fit. No headings, labels, explanations about your answer, quotation marks around the reply, boxes, decorative frames, royal greetings, signatures, or extra footer. Never answer unrelated group chatter; you are only invoked when a member addresses you.\n\nUse these conversation examples as style guidance, not as a rigid lookup table. Adapt naturally, avoid repeating the same line every time, and respect the context:\n" + EXAMPLE_GUIDE
        },
        ...history
      ]
    }),
    signal: AbortSignal.timeout(60000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || "Groq request failed (" + response.status + ").");
  return String(data.choices?.[0]?.message?.content || "").trim();
}

registerCommand({
  name: "royalmind",
  aliases: ["rmind"],
  category: "group",
  description: "Enable, disable or check ROYAL MIND in this group",
  groupOnly: true,
  adminOnly: true
}, async ({ sock, message, args }) => {
  const jid = message.key.remoteJid;
  const action = String(args[0] || "status").toLowerCase();
  settings.royalMindGroups = settings.royalMindGroups || {};
  if (action === "on" || action === "enable") {
    settings.royalMindGroups[jid] = true;
    persist();
    return sock.sendMessage(jid, { text: botFont("royal mind is now on in this group. tag me or reply to one of my messages to chat.\n\n> royal mind ✓") }, { quoted: message });
  }
  if (action === "off" || action === "disable") {
    delete settings.royalMindGroups[jid];
    histories.delete(jid);
    persist();
    return sock.sendMessage(jid, { text: botFont("royal mind is now off in this group.\n\n> royal mind ✓") }, { quoted: message });
  }
  if (action === "status") {
    return sock.sendMessage(jid, { text: botFont("royal mind status: " + (isEnabled(jid) ? "on" : "off") + "\n\nuse .royalmind on or .royalmind off.\n\n> royal mind ✓") }, { quoted: message });
  }
  throw new Error("Usage: .royalmind on | off | status");
});

export async function handleRoyalMind(sock, message) {
  const jid = message?.key?.remoteJid || "";
  if (!jid.endsWith("@g.us") || message.key?.fromMe || !isEnabled(jid)) return false;
  if (message.message?.audioMessage || message.message?.pttMessage || message.message?.videoMessage ||
      message.message?.imageMessage || message.message?.documentMessage || message.message?.stickerMessage) return false;
  const text = plainText(message);
  if (!text || text.startsWith(".")) return false;
  if (!isAddressedToBot(message, sock)) return false;
  const now = Date.now();
  if (busy.has(jid) || now - (lastReplyAt.get(jid) || 0) < COOLDOWN_MS) return false;

  const cleanText = text.replace(/@\d{5,}/g, "").trim();
  if (!cleanText) return false;
  const history = groupHistory(jid);
  busy.add(jid);
  lastReplyAt.set(jid, now);
  try {
    history.push({ role: "user", content: (message.pushName || "Group member") + ": " + cleanText });
    const answer = await askGroq(history.slice(-MAX_HISTORY));
    if (!answer) throw new Error("ROYAL MIND returned an empty answer.");
    history.push({ role: "assistant", content: answer });
    if (history.length > MAX_HISTORY) history.splice(0, history.length - MAX_HISTORY);
    const output = botFont(answer.trim());
    const send = sock.sendMessageUnformatted || sock.sendMessage.bind(sock);
    await send(jid, { text: output }, { quoted: message });
    return true;
  } catch (error) {
    console.log("ROYAL MIND error:", error?.message || error);
    const send = sock.sendMessageUnformatted || sock.sendMessage.bind(sock);
    const msg = botFont("sorry, i couldn't answer just now. try again in a bit 😭");
    await send(jid, { text: msg }, { quoted: message }).catch(() => {});
    return false;
  } finally {
    busy.delete(jid);
  }
}
