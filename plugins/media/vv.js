import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { registerCommand } from "../../lib/command.js";
import { reply, unwrapMessage } from "../../lib/message.js";
import { config } from "../../config.js";
import { settings } from "../../lib/database.js";

function findContext(message) {
  const root = unwrapMessage(message?.message);
  const seen = new Set();
  function walk(value, depth = 0) {
    if (!value || typeof value !== "object" || depth > 8 || seen.has(value)) return null;
    seen.add(value);
    if (value.contextInfo?.quotedMessage && value.contextInfo?.stanzaId) return value.contextInfo;
    for (const child of Object.values(value)) {
      const found = walk(child, depth + 1);
      if (found) return found;
    }
    return null;
  }
  return walk(root);
}

function unwrapQuoted(message) {
  let value = message || {};
  for (let i = 0; i < 8; i++) {
    const next = value.ephemeralMessage?.message ||
      value.viewOnceMessage?.message ||
      value.viewOnceMessageV2?.message ||
      value.viewOnceMessageV2Extension?.message;
    if (!next) break;
    value = next;
  }
  return value;
}

function quotedTarget(message) {
  const context = findContext(message);
  if (!context) return null;
  const content = unwrapQuoted(context.quotedMessage);
  return {
    key: {
      remoteJid: message.key.remoteJid,
      id: context.stanzaId,
      fromMe: false,
      ...(context.participant ? { participant: context.participant } : {})
    },
    message: content
  };
}

function identify(content) {
  if (content.imageMessage) return { type: "image", node: content.imageMessage };
  if (content.videoMessage) return { type: "video", node: content.videoMessage };
  if (content.audioMessage) return { type: "audio", node: content.audioMessage };
  if (content.documentMessage) return { type: "document", node: content.documentMessage };
  if (content.stickerMessage) return { type: "sticker", node: content.stickerMessage };
  const text = content.conversation || content.extendedTextMessage?.text;
  if (typeof text === "string" && text.trim()) return { type: "text", text };
  return null;
}

registerCommand({
  name: "vv",
  aliases: ["ok"],
  category: "media",
  description: "Forward quoted view-once image, video, audio, text or file to the bot owner"
}, async ({ sock, message }) => {
  const target = quotedTarget(message);
  if (!target) return reply(sock, message, "Reply directly to a view-once message or media with .vv (alias .ok).");

  const item = identify(target.message);
  if (!item) return reply(sock, message, "The quoted message has no supported text or media content.");

  const ownerNumber = String(settings.ownerNumber || config.OWNER_NUMBER || "").replace(/[^0-9]/g, "");
  if (!ownerNumber) return reply(sock, message, "Owner number is not configured. Set OWNER_NUMBER and restart the bot.");
  const ownerJid = ownerNumber + "@s.whatsapp.net";

  try {
    if (item.type === "text") {
      await sock.sendMessage(ownerJid, { text: "♛ 𝐕𝐈𝐄𝐖-𝐎𝐍𝐂𝐄 / 𝐐𝐔𝐎𝐓𝐄𝐃 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 ♛\n\n" + item.text });
    } else {
      const buffer = await downloadMediaMessage(target, "buffer", {}, {
        logger: { info(){}, error(){}, warn(){}, debug(){}, trace(){}, child(){ return this; } },
        reuploadRequest: sock.updateMediaMessage
      });
      if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Media download returned empty data.");

      const node = item.node;
      const caption = node.caption || "";
      if (item.type === "image") await sock.sendMessage(ownerJid, { image: buffer, caption });
      else if (item.type === "video") await sock.sendMessage(ownerJid, { video: buffer, caption, ...(node.gifPlayback ? { gifPlayback: true } : {}) });
      else if (item.type === "audio") await sock.sendMessage(ownerJid, { audio: buffer, mimetype: node.mimetype || "audio/mpeg", ptt: Boolean(node.ptt) });
      else if (item.type === "document") await sock.sendMessage(ownerJid, { document: buffer, mimetype: node.mimetype || "application/octet-stream", fileName: node.fileName || "Forwarded-view-once-file", caption });
      else if (item.type === "sticker") await sock.sendMessage(ownerJid, { sticker: buffer });
    }
    return reply(sock, message, "The quoted view-once message has been forwarded to the owner successfully. ♛");
  } catch (error) {
    console.error("[VV/OK] forward failed:", error?.message || error);
    return reply(sock, message, "I couldn't retrieve or forward that message. It may have expired, or WhatsApp may no longer provide its media to this linked session. Try immediately after receiving it.");
  }
});
