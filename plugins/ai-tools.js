import { registerCommand, getCommands } from "../lib/command.js";
import { downloadMediaMessage } from "@whiskeysockets/baileys";

const has = n => getCommands().some(c => c.name === n || c.aliases?.includes(n));
function reg(name, desc, fn, aliases = []) {
  if (!has(name) && !aliases.some(has)) registerCommand({ name, aliases, category: "ai", description: desc }, fn);
}
const frame = s => "╭━━〔 ♛ 𝐏𝐑𝐈𝐍𝐂𝐄 〕━━╮\\n" + String(s) + "\\n\\n      🥀 𓉳 𝐏𝐫𝐢𝐧𝐜𝐞 🥀\\n╰━━━━━━━━━━━━━━╯";
const groqKey = () => process.env.GROQ_API_KEY;
const groqModel = () => process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const visionModel = () => process.env.GROQ_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct";
const pollinationsKey = () => process.env.POLLINATIONS_API_KEY;

async function groq(messages, model = groqModel()) {
  const key = groqKey();
  if (!key) throw new Error("Groq is not configured. Add GROQ_API_KEY to Railway Variables, then redeploy King Bot.");
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "authorization": "Bearer " + key, "content-type": "application/json" },
    body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 2048 }),
    signal: AbortSignal.timeout(120000)
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.message || "Groq request failed (" + r.status + "). Check GROQ_API_KEY, model availability, and rate limits.");
  return data.choices?.[0]?.message?.content?.trim() || "I couldn't generate a response.";
}
async function chat(prompt, system = "You are King Bot, a helpful, accurate WhatsApp assistant. Be clear, friendly, concise, and use useful emojis sparingly.") {
  return groq([{ role: "system", content: system }, { role: "user", content: prompt }]);
}
async function send(sock, message, title, body) {
  return sock.sendMessage(message.key.remoteJid, { text: frame(title + "\\n\\n" + body) }, { quoted: message });
}
function need(t, usage) {
  if (!String(t || "").trim()) throw new Error("Usage: " + usage);
  return String(t).trim();
}

reg("ask", "Ask King Bot AI using Groq", async ({ sock, message, text }) =>
  send(sock, message, "🧠 King Bot AI · GROQ", await chat(need(text, ".ask your question"))), ["ai", "gpt", "chatbot"]);
reg("codeai", "Groq coding assistant", async ({ sock, message, text }) =>
  send(sock, message, "💻 CODE INTELLIGENCE", await chat(need(text, ".codeai describe your coding task"), "You are a senior software engineer. Give correct, secure, runnable code with a brief explanation. Ask for missing requirements only when essential.")), ["codegen"]);
reg("summarize", "Summarize text with Groq", async ({ sock, message, text }) =>
  send(sock, message, "📚 SMART SUMMARY", await chat("Summarize the following accurately. Give key points and action items if useful:\\n" + need(text, ".summarize paste text"))), ["summary", "tldr"]);
reg("rewrite", "Rewrite and polish text with Groq", async ({ sock, message, text }) =>
  send(sock, message, "✍️ REFINED WRITING", await chat("Rewrite this clearly and naturally while preserving its meaning:\\n" + need(text, ".rewrite paste text"))));
reg("explain", "Explain a topic simply with Groq", async ({ sock, message, text }) =>
  send(sock, message, "💡 SIMPLE EXPLANATION", await chat("Explain this in simple language with an example:\\n" + need(text, ".explain topic"))));

reg("imagine", "Generate an image with Pollinations", async ({ sock, message, text }) => {
  const prompt = need(text, ".imagine describe the image");
  const key = pollinationsKey();
  if (!key) throw new Error("Pollinations is not configured. Add POLLINATIONS_API_KEY to Railway Variables.");
  const model = process.env.POLLINATIONS_IMAGE_MODEL || "flux";
  const url = "https://gen.pollinations.ai/image/" + encodeURIComponent(prompt) + "?model=" + encodeURIComponent(model) + "&width=1024&height=1024";
  const r = await fetch(url, {
    headers: { "authorization": "Bearer " + key },
    signal: AbortSignal.timeout(180000)
  });
  if (!r.ok) {
    const detail = (await r.text().catch(() => "")).slice(0, 500);
    throw new Error("Pollinations image request failed (" + r.status + "). Check your key, Pollen balance, model permissions, and image model. " + detail);
  }
  const type = r.headers.get("content-type") || "image/jpeg";
  if (!type.startsWith("image/")) throw new Error("Pollinations did not return an image. Try another prompt or image model.");
  const buffer = Buffer.from(await r.arrayBuffer());
  if (!buffer.length || buffer.length > 20 * 1024 * 1024) throw new Error("Generated image is empty or exceeds the 20 MB limit.");
  return sock.sendMessage(message.key.remoteJid, {
    image: buffer,
    mimetype: type,
    caption: frame("🎨 POLLINATIONS IMAGE GENERATED\\n" + prompt.slice(0, 500))
  }, { quoted: message });
}, ["imagine-ai", "imagine2", "sdimage", "aiimage", "aiimage2", "aigenimage", "flux", "fluxxmd", "pollinations", "genimage", "nanobananapro", "gen", "generate"]);

reg("gemini-vision", "Understand an attached or replied image using Groq vision", async ({ sock, message, text }) => {
  let target = message;
  if (!message.message?.imageMessage) {
    const context = message.message?.extendedTextMessage?.contextInfo;
    const quoted = context?.quotedMessage;
    if (!quoted?.imageMessage) throw new Error("Attach an image or reply to an image, then use .gemini-vision your question");
    target = {
      key: { remoteJid: message.key.remoteJid, id: context.stanzaId, participant: context.participant, fromMe: false },
      message: quoted
    };
  }
  const buffer = await downloadMediaMessage(target, "buffer", {}, {});
  if (buffer.length > 12 * 1024 * 1024) throw new Error("Image must be under 12 MB.");
  const mime = target.message.imageMessage.mimetype || "image/jpeg";
  const prompt = String(text || "Describe this image accurately.");
  const answer = await groq([{
    role: "user",
    content: [
      { type: "text", text: prompt },
      { type: "image_url", image_url: { url: "data:" + mime + ";base64," + buffer.toString("base64") } }
    ]
  }], visionModel());
  return send(sock, message, "👁️ GROQ VISION", answer);
}, ["vision"]);
