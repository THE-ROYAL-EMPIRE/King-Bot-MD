import { registerCommand } from "../lib/command.js";
import { reply } from "../lib/message.js";
import { settings, saveSettings } from "../lib/database.js";
import { downloadMediaMessage } from "@whiskeysockets/baileys";
import sharp from "sharp";

const register = (name, description, handler, ownerOnly = false) => registerCommand({
  name, category: "status", description, ownerOnly
}, handler);

const send = (sock, message, body) => reply(sock, message, body);

function quotedMessage(message) {
  const root = message.message || {};
  const context = root.extendedTextMessage?.contextInfo ||
    root.imageMessage?.contextInfo || root.videoMessage?.contextInfo ||
    root.documentMessage?.contextInfo || root.stickerMessage?.contextInfo;
  if (!context?.quotedMessage) return null;
  return {
    key: {
      remoteJid: message.key.remoteJid,
      participant: context.participant || message.key.participant,
      fromMe: false,
      id: context.stanzaId
    },
    message: context.quotedMessage
  };
}

async function getQuotedMedia(message) {
  const quoted = quotedMessage(message);
  if (!quoted) throw new Error("Reply to an image or video first.");
  const media = quoted.message.imageMessage || quoted.message.videoMessage;
  if (!media) throw new Error("The replied message must contain an image or video.");
  const buffer = await downloadMediaMessage(quoted, "buffer", {}, {
    logger: { info(){}, error(){}, warn(){}, debug(){}, trace(){}, child(){ return this; } }
  });
  return { buffer, type: quoted.message.imageMessage ? "image" : "video", caption: media.caption || "" };
}

async function publishStatus(sock, payload) {
  if (typeof sock.sendMessage !== "function") throw new Error("WhatsApp status publishing is unavailable.");
  return sock.sendMessage("status@broadcast", payload);
}

register("poststatus", "Publish a text, image or video WhatsApp status", async ({ sock, message, args }) => {
  const input = args.join(" ").trim();
  if (input) {
    if (/^https?:\/\//i.test(input)) {
      const response = await fetch(input, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error("Could not download that URL (HTTP " + response.status + ").");
      const type = (response.headers.get("content-type") || "").split(";")[0].toLowerCase();
      if (!type.startsWith("image/") && !type.startsWith("video/")) {
        throw new Error("The URL must point directly to an image or video file.");
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > 15 * 1024 * 1024) throw new Error("Status media must be 15 MB or smaller.");
      const payload = type.startsWith("video/")
        ? { video: buffer, caption: " " }
        : { image: buffer, caption: " " };
      await publishStatus(sock, payload);
    } else {
      await publishStatus(sock, { text: input });
    }
  } else {
    const media = await getQuotedMedia(message);
    const payload = media.type === "video"
      ? { video: media.buffer, caption: media.caption }
      : { image: media.buffer, caption: media.caption };
    await publishStatus(sock, payload);
  }
  return send(sock, message, "📸 STATUS POSTED\n\nYour WhatsApp status was submitted successfully.");
});

register("mstatus", "Publish a text-only WhatsApp status", async ({ sock, message, args }) => {
  const text = args.join(" ").trim();
  if (!text) throw new Error("Usage: .mstatus Your status message");
  await publishStatus(sock, { text });
  return send(sock, message, "📝 TEXT STATUS POSTED\n\nYour status was submitted successfully.");
});

register("reshare", "Repost a replied image or video to your WhatsApp status", async ({ sock, message }) => {
  const media = await getQuotedMedia(message);
  const payload = media.type === "video"
    ? { video: media.buffer, caption: media.caption }
    : { image: media.buffer, caption: media.caption };
  await publishStatus(sock, payload);
  return send(sock, message, "🔁 STATUS RESHARED\n\nThe replied media was submitted to your status.");
});

register("totgstatus2", "Post replied media as a WhatsApp status", async ({ sock, message }) => {
  const media = await getQuotedMedia(message);
  const payload = media.type === "video"
    ? { video: media.buffer, caption: media.caption }
    : { image: media.buffer, caption: media.caption };
  await publishStatus(sock, payload);
  return send(sock, message, "🌐 MEDIA SENT TO YOUR WHATSAPP STATUS.");
});

register("totgstatus", "Alias for .totgstatus2", async ({ sock, message }) => {
  const media = await getQuotedMedia(message);
  const payload = media.type === "video"
    ? { video: media.buffer, caption: media.caption }
    : { image: media.buffer, caption: media.caption };
  await publishStatus(sock, payload);
  return send(sock, message, "🌐 MEDIA SENT TO YOUR WHATSAPP STATUS.");
});

register("togcstatus", "Share replied status media into the current group", async ({ sock, message, isGroup }) => {
  if (!isGroup) throw new Error("Use .togcstatus in the group where you want to share the media.");
  const media = await getQuotedMedia(message);
  const payload = media.type === "video"
    ? { video: media.buffer, caption: media.caption || "Shared status" }
    : { image: media.buffer, caption: media.caption || "Shared status" };
  await sock.sendMessage(message.key.remoteJid, payload, { quoted: message });
  return send(sock, message, "👥 STATUS MEDIA SHARED TO THIS GROUP.");
});

register("groupstatus", "Show the current WhatsApp group information", async ({ sock, message, isGroup, groupMetadata }) => {
  if (!isGroup) throw new Error("Use .groupstatus inside a WhatsApp group.");
  const meta = groupMetadata || await sock.groupMetadata(message.key.remoteJid);
  return send(sock, message,
    "👥 GROUP STATUS\n\n" +
    "🏷️ Name: " + meta.subject + "\n" +
    "🆔 ID: " + meta.id + "\n" +
    "👤 Members: " + (meta.participants?.length || 0) + "\n" +
    "📝 Description: " + (meta.desc || "Not set")
  );
});

register("mutestatus", "Pause or resume automatic status viewing and reactions", async ({ sock, message, args }) => {
  const mode = String(args[0] || "").toLowerCase();
  if (!["on", "off"].includes(mode)) throw new Error("Usage: .mutestatus on/off\nUse on to mute status automation; off to resume it.");
  settings.muteStatus = mode === "on";
  saveSettings(settings);
  return send(sock, message, "🔕 STATUS AUTOMATION " + (mode === "on" ? "MUTED" : "RESUMED") +
    "\n\nAutomatic status views and reactions are now " + (mode === "on" ? "paused." : "active."));
}, true);

register("sharpen", "Enhance a replied image for sharper clarity", async ({ sock, message }) => {
  const media = await getQuotedMedia(message);
  if (media.type !== "image") throw new Error("Reply to an image, not a video, with .sharpen.");
  const output = await sharp(media.buffer)
    .rotate()
    .normalise()
    .sharpen({ sigma: 1.1 })
    .jpeg({ quality: 94, mozjpeg: true })
    .toBuffer();
  return sock.sendMessage(message.key.remoteJid, {
    image: output,
    caption: frame("✨ IMAGE SHARPENED\n\nYour image has been enhanced for clearer details.")
  }, { quoted: message });
});
