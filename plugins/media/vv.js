import { downloadMediaMessage } from "@whiskeysockets/baileys";
import { registerCommand } from "../../lib/command.js";
import { reply } from "../../lib/message.js";
import { config } from "../../config.js";
import { settings } from "../../lib/database.js";

function findContext(message) {
  const root = message?.message || {};
  const seen = new Set();
  function walk(value, depth = 0) {
    if (!value || typeof value !== "object" || depth > 10 || seen.has(value)) return null;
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

function quotedTarget(message) {
  const context = findContext(message);
  if (!context) return null;
  const quoted = context.quotedMessage || {};
  // Do not unwrap or bypass View Once / disappearing-message wrappers.
  if (quoted.viewOnceMessage || quoted.viewOnceMessageV2 ||
      quoted.viewOnceMessageV2Extension) return { restricted: true };

  const participant = context.participant || message.key.remoteJid;
  return {
    key: {
      remoteJid: message.key.remoteJid,
      id: context.stanzaId,
      fromMe: false,
      ...(context.participant ? { participant: context.participant } : {})
    },
    message: quoted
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
  description: "Send a replied-to, non-ephemeral message or media to the owner's private chat"
}, async ({ sock, message }) => {
  const target = quotedTarget(message);
  if (!target) return reply(sock, message, "Reply to a normal message or media with .vv (or .ok).");
  if (target.restricted) {
    return reply(sock, message, "This is View Once content. King Bot won't bypass the sender's one-time viewing setting.");
  }

  const item = identify(target.message);
  if (!item) return reply(sock, message, "That message type is not supported for saving.");

  const ownerNumber = String(settings.ownerNumber || config.OWNER_NUMBER || "").replace(/[^0-9]/g, "");
  if (!ownerNumber) return reply(sock, message, "Owner number is not configured. Set OWNER_NUMBER first.");
  const ownerJid = ownerNumber + "@s.whatsapp.net";

  try {
    if (item.type === "text") {
      await sock.sendMessage(ownerJid, { text: "♛ 𝐒𝐀𝐕𝐄𝐃 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 ♛\\n\\n" + item.text });
    } else {
      const buffer = await downloadMediaMessage(target, "buffer", {}, {
        logger: { info(){}, error(){}, warn(){}, debug(){}, trace(){}, child(){ return this; } },
        reuploadRequest: sock.updateMediaMessage
      });
      if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("WhatsApp returned an empty media buffer.");

      const node = item.node;
      const caption = node.caption || "";
      if (item.type === "image") await sock.sendMessage(ownerJid, { image: buffer, caption });
      else if (item.type === "video") await sock.sendMessage(ownerJid, { video: buffer, caption, ...(node.gifPlayback ? { gifPlayback: true } : {}) });
      else if (item.type === "audio") await sock.sendMessage(ownerJid, { audio: buffer, mimetype: node.mimetype || "audio/mpeg", ptt: Boolean(node.ptt) });
      else if (item.type === "document") await sock.sendMessage(ownerJid, { document: buffer, mimetype: node.mimetype || "application/octet-stream", fileName: node.fileName || "saved-file", caption });
      else if (item.type === "sticker") await sock.sendMessage(ownerJid, { sticker: buffer });
    }
    return reply(sock, message, "✅ Saved and sent to your private chat.");
  } catch (error) {
    console.error("[VV/OK] save failed:", error?.message || error);
    return reply(sock, message, "I couldn't save that item. It may have expired or WhatsApp may no longer provide its media to this linked session. Try replying to a regular, non-View-Once message.");
  }
});