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


function mathematicalBoldItalic(value) {
  return [...String(value ?? "")].map(char => {
    const code = char.codePointAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D468 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D482 + code - 97);
    return char;
  }).join("");
}

export function formatKingBotText(value) {
  const source = String(value ?? "").trim();
  const protectedParts = [];
  const protect = match => {
    const token = "\uE000" + protectedParts.length + "\uE001";
    protectedParts.push(match);
    return token;
  };
  let safe = source.replace(/https?:\/\/[^\s]+|\bwa\.me\/[^\s]+/gi, protect);
  const prefix = String(settings.prefix || config.PREFIX || ".");
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\  const protectedParts = [];
  const safe = source.replace(/https?:\/\/[^\s]+|\bwa\.me\/[^\s]+|(?<!\w)\.[a-z0-9_-]+/gi, match => {
    const token = "\uE000" + protectedParts.length + "\uE001";
    protectedParts.push(match);
    return token;
  });");
  if (prefix) safe = safe.replace(new RegExp(escapedPrefix + "[a-z0-9_-]+", "gi"), protect);
  safe = safe.replace(/(?<!\w)\.[a-z0-9_-]+/gi, protect);
  const plain = safe
    .replace(/[╭╮╰╯┃┏┓┗┛━─═│┌┐└┘╔╗╚╝]/g, "")
    .replace(/[♛♕👑]/gu, "")
    .replace(/\uE000(\d+)\uE001/g, (_, index) => protectedParts[Number(index)]);
  return mathematicalBoldItalic(plain).replace(/^[ \t]+|[ \t]+$/gm, "").trim();
}

export async function reply(sock, message, text) {
  return await sock.sendMessage(
    message.key.remoteJid,
    { text: formatKingBotText(text) },
    { quoted: message }
  );
}
