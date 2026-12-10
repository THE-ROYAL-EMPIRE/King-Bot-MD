import {
  config
} from "../config.js";

import { settings } from "./database.js";


export function unwrapMessage(
  message
) {

  if (!message) {
    return {};
  }


  if (
    message.ephemeralMessage
      ?.message
  ) {

    return unwrapMessage(
      message
        .ephemeralMessage
        .message
    );
  }


  if (
    message
      .viewOnceMessage
      ?.message
  ) {

    return unwrapMessage(
      message
        .viewOnceMessage
        .message
    );
  }


  if (
    message
      .viewOnceMessageV2
      ?.message
  ) {

    return unwrapMessage(
      message
        .viewOnceMessageV2
        .message
    );
  }


  return message;
}


export function getText(
  message
) {

  const msg =
    unwrapMessage(
      message
    );


  return (

    msg.conversation ||

    msg.extendedTextMessage
      ?.text ||

    msg.imageMessage
      ?.caption ||

    msg.videoMessage
      ?.caption ||

    msg.documentMessage
      ?.caption ||

    msg.buttonsResponseMessage
      ?.selectedButtonId ||

    msg.listResponseMessage
      ?.singleSelectReply
      ?.selectedRowId ||

    ""
  );
}


export function normalizeNumber(
  jid = ""
) {

  return jid
    .split("@")[0]
    .split(":")[0]
    .replace(
      /[^0-9]/g,
      ""
    );
}


export function getSender(
  message
) {

  return (

    message.key
      ?.participant ||

    message.key
      ?.remoteJid ||

    ""
  );
}


export function isOwner(
  message
) {

  if (
    message.key?.fromMe
  ) {

    return true;
  }


  const ownerNumber = normalizeNumber(settings.ownerNumber || config.OWNER_NUMBER);
  const senderNumbers = [
    message.key?.participant, message.key?.participantAlt,
    message.participant, message.key?.remoteJid
  ].filter(Boolean).map(normalizeNumber).filter(Boolean);
  return senderNumbers.includes(ownerNumber) ||
    senderNumbers.some(number => (settings.sudo || []).map(normalizeNumber).includes(number));
}


export function isGroup(
  jid = ""
) {

  return jid.endsWith(
    "@g.us"
  );
}


function toBoldItalic(value) {
  return Array.from(String(value ?? "")).map(char => {
    const code = char.codePointAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D468 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D482 + code - 97);
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1D7CE + code - 48);
    return char;
  }).join("");
}

export function formatKingBotText(value) {
  const body = String(value ?? "").trim();
  if (!body) return body;

  const cleaned = body
    .replace(/^🛡️ .*? 𝙍𝙚𝙥𝙡𝙮\n?/s, "")
    .replace(/\n+\s*🥀 𓉳 .*? 🥀\n╰━━━━━━━━━━━━━━━━━━━━╯\s*$/s, "")
    .trim();

  // Start with the actual reply/greeting; place King Bot as the final top heading.
  const lines = cleaned.split("\n");
  const opening = lines.shift()?.trim() || "At your command, My Lord. 👑";
  const rest = lines.join("\n").trim();
  const quoteMatch = rest.match(/(?:^|\n)\s*>\s*([\s\S]*)$/);
  const quote = quoteMatch ? quoteMatch[1].trim() : "";
  const content = quoteMatch ? rest.slice(0, quoteMatch.index).trim() : rest;

  const box = [
    "╭━━〔 ♛ 🦁 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐑𝐎𝐘𝐀𝐋 𝐑𝐄𝐏𝐋𝐘 ⚔️ 〕━━╮",
    ...content.split("\n").map(line => line ? "┃ " + line : "┃"),
    "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯"
  ].join("\n");

  return opening + "\n\n" + box + (quote ? "\n\n> “" + quote.replace(/^“|”$/g, "") + "” ⚔️" : "");
}

export async function reply(sock, message, text) {
  return await sock.sendMessage(
    message.key.remoteJid,
    { text: formatKingBotText(text) },
    { quoted: message }
  );
}
