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


const KING_QUOTES = [
  "ᴛʀᴜᴇ ᴘᴏᴡᴇʀ ɴᴇᴇᴅs ɴᴏ ɴᴏɪsᴇ.",
  "ʜᴏɴᴏʀ ɪs ᴛʜᴇ ᴄʀᴏᴡɴ ᴛʜᴀᴛ ɴᴇᴠᴇʀ ғᴀᴅᴇs.",
  "ᴀ ᴡɪsᴇ ᴍɪɴᴅ ʀᴜʟᴇs ᴀ ᴍɪɢʜᴛʏ ᴛʜʀᴏɴᴇ.",
  "ʟᴇᴀᴅ ᴡɪᴛʜ ᴄᴏᴜʀᴀɢᴇ, sᴘᴇᴀᴋ ᴡɪᴛʜ ɢʀᴀᴄᴇ.",
  "ᴛʜᴇ ᴄʀᴏᴡɴ ɪs ᴡᴏʀɴ ʙʏ ᴄᴏɴᴅᴜᴄᴛ, ɴᴏᴛ ɴᴏɪsᴇ.",
  "ᴘᴀᴛɪᴇɴᴄᴇ ɪs ᴀ ᴋɪɴɢ's sɪʟᴇɴᴛ ᴡᴇᴀᴘᴏɴ.",
  "ᴄʜᴏᴏsᴇ ʀᴇsᴘᴇᴄᴛ, ᴇᴠᴇɴ ᴡʜᴇɴ ᴘʀɪᴅᴇ ᴀsᴋs ᴏᴛʜᴇʀᴡɪsᴇ.",
  "sᴛʀᴇɴɢᴛʜ ᴡɪᴛʜᴏᴜᴛ ᴡɪsᴅᴏᴍ ɪs ᴏɴʟʏ ɴᴏɪsᴇ.",
  "ᴋᴇᴇᴘ ʏᴏᴜʀ ᴘᴇᴀᴄᴇ; ᴋᴇᴇᴘ ʏᴏᴜʀ ᴘᴏᴡᴇʀ.",
  "ʟᴇɢᴀᴄɪᴇs ᴀʀᴇ ʙᴜɪʟᴛ ᴡɪᴛʜ ʜᴏɴᴏʀ.",
  "ᴀ ᴄᴀʟᴍ ᴍɪɴᴅ ɪs ᴀ ᴋɪɴɢ's ɢʀᴇᴀᴛᴇsᴛ sᴛʀᴇɴɢᴛʜ.",
  "ᴡɪsᴅᴏᴍ ᴍᴀᴋᴇs ᴘᴏᴡᴇʀ ᴡᴏʀᴛʜʏ.",
  "ᴛʀᴜᴇ ɴᴏʙɪʟɪᴛʏ ɪs ᴋɪɴᴅɴᴇss ᴡɪᴛʜ ᴄᴏᴜʀᴀɢᴇ.",
  "ᴛʜᴇ ʙᴇsᴛ ᴄᴏᴍᴍᴀɴᴅ ɪs ᴏɴᴇ ᴡɪsᴇʟʏ ᴄʜᴏsᴇɴ.",
  "ᴄʜᴀʀᴀᴄᴛᴇʀ ɪs ᴛʜᴇ ᴛʀᴜᴇ ᴄʀᴇsᴛ ᴏғ ᴀ ᴅʏɴᴀsᴛʏ.",
  "ᴘᴏᴡᴇʀ ɪs ʙᴇsᴛ ᴡʜᴇɴ ɪᴛ ᴘʀᴏᴛᴇᴄᴛs."
];

const ROYAL_ACKS = [
  "♛ ʏᴏᴜʀ ʜɪɢʜɴᴇss' ᴡɪʟʟ ɪs ᴅᴏɴᴇ. ♛",
  "♛ ᴀᴛ ʏᴏᴜʀ ᴄᴏᴍᴍᴀɴᴅ, ᴍʏ ʟᴏʀᴅ. ♛",
  "♛ ᴀs ʏᴏᴜ ᴄᴏᴍᴍᴀɴᴅᴇᴅ, ᴍʏ ᴋɪɴɢ. ♛",
  "♛ ᴅᴏɴᴇ, ᴍʏ ᴋɪɴɢ. ♛",
  "♛ ʏᴏᴜʀ ʀᴏʏᴀʟ ᴡɪsʜ ɪs ғᴜʟғɪʟʟᴇᴅ. ♛",
  "♛ ᴀs ᴛʜᴇ ᴄʀᴏᴡɴ ᴄᴏᴍᴍᴀɴᴅs. ♛",
  "♛ ᴀᴛ ʏᴏᴜʀ sᴇʀᴠɪᴄᴇ, ʏᴏᴜʀ ʜɪɢʜɴᴇss. ♛"
];

function chooseRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function smallCaps(value) {
  const map = { a:"ᴀ", b:"ʙ", c:"ᴄ", d:"ᴅ", e:"ᴇ", f:"ғ", g:"ɢ", h:"ʜ", i:"ɪ", j:"ᴊ", k:"ᴋ", l:"ʟ", m:"ᴍ", n:"ɴ", o:"ᴏ", p:"ᴘ", q:"ǫ", r:"ʀ", s:"s", t:"ᴛ", u:"ᴜ", v:"ᴠ", w:"ᴡ", x:"x", y:"ʏ", z:"ᴢ" };
  return String(value).replace(/[a-z]/gi, char => map[char.toLowerCase()] || char);
}

export function formatKingBotText(value) {
  const body = String(value ?? "").trim();
  if (!body) return body;
  const cleaned = body
    .replace(/^(?:ᴀᴛ ʏᴏᴜʀ ᴄᴏᴍᴍᴀɴᴅ, ᴍʏ ʟᴏʀᴅ\.? 👑|♛ .*? ♛)\s*/i, "")
    .replace(/┏━━━.*?┓\n|┗━━━━━━━━.*?┛/g, "")
    .replace(/^┃\s?/gm, "")
    .replace(/❝.*?❞\s*(?:♜ ʀᴏʏᴀʟ ᴡɪꜱᴅᴏᴍ ⚜️)?/gs, "")
    .replace(/\\n/g, "\n")
    .trim();
  const compact = smallCaps(cleaned || "ᴄᴏᴍᴍᴀɴᴅ ʀᴇᴄᴇɪᴠᴇᴅ.");
  return chooseRandom(ROYAL_ACKS) + "\n\n" + compact + "\n\n❝ " + chooseRandom(KING_QUOTES) + " ❞";
}

export async function reply(sock, message, text) {
  return await sock.sendMessage(
    message.key.remoteJid,
    { text: formatKingBotText(text) },
    { quoted: message }
  );
}
