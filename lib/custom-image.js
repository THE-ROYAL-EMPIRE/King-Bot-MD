import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "../config.js";

const logger = {
  info() {}, error() {}, warn() {}, debug() {}, trace() {},
  child() { return this; }
};

function quotedImage(message) {
  const body = message?.message || {};
  const context = body.extendedTextMessage?.contextInfo
    || body.imageMessage?.contextInfo
    || body.videoMessage?.contextInfo
    || body.documentMessage?.contextInfo;
  const quotedMessage = context?.quotedMessage;

  if (quotedMessage?.imageMessage) {
    return {
      target: {
        key: {
          remoteJid: message.key.remoteJid,
          participant: context.participant,
          fromMe: false,
          id: context.stanzaId
        },
        message: quotedMessage
      },
      image: quotedMessage.imageMessage
    };
  }

  if (body.imageMessage) return { target: message, image: body.imageMessage };
  return null;
}

export async function saveQuotedImage(message, name) {
  const found = quotedImage(message);
  if (!found) throw new Error("Reply directly to a picture with this command.");

  const mime = String(found.image.mimetype || "image/jpeg").toLowerCase().split(";")[0];
  const extensions = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif"
  };
  const extension = extensions[mime];
  if (!extension) throw new Error("Please reply to a JPG, PNG, WEBP or GIF image.");

  const { downloadMediaMessage } = await import("@whiskeysockets/baileys");
  const buffer = await downloadMediaMessage(found.target, "buffer", {}, { logger });
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("WhatsApp could not download that picture.");
  if (buffer.length > 12 * 1024 * 1024) throw new Error("That picture is larger than 12 MB. Please use a smaller image.");

  const directory = join(config.DATA_PATH, "custom-images");
  mkdirSync(directory, { recursive: true });
  const filePath = join(directory, name + extension);
  writeFileSync(filePath, buffer);
  return "local:" + filePath;
}

export function savedImagePayload(value) {
  const image = String(value || "");
  if (image.startsWith("local:")) {
    const filePath = image.slice(6);
    if (!existsSync(filePath)) return null;
    return { buffer: readFileSync(filePath) };
  }
  if (image.startsWith("http://") || image.startsWith("https://")) return { url: image };
  return null;
}
