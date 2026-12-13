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
  "A king's greatest strength is a calm mind.",
  "Let wisdom lead where power could rush.",
  "A noble word is worth more than a loud command.",
  "Rule your temper, and no storm can rule you.",
  "True power moves quietly and arrives with purpose.",
  "Honor the promise; protect the peace.",
  "A steady mind makes a mighty throne.",
  "Lead with courage, answer with grace.",
  "The crown is light when the heart is honorable.",
  "Patience is the silent weapon of kings.",
  "Choose respect, even when pride asks otherwise.",
  "A wise king listens before he commands.",
  "Let your actions speak in a voice no rumor can drown.",
  "Strength without wisdom is only noise.",
  "Keep your peace; keep your power.",
  "Great kings build legacies, not fear."
];

const KING_FRAME = {
  top: "┏━━━ ♛ ᴛʜᴇ ᴋɪɴɢ'ꜱ ᴄᴏᴜʀᴛ 🦁 ━━━┓",
  side: "┃",
  bottom: "┗━━━━━━━━━━━━━━━━━━━━━━━━┛"
};

function chooseRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function formatKingBotText(value) {
  const body = String(value ?? "").trim();
  if (!body) return body;

  // Strip any previous royal wrapper so the message can never be boxed twice.
  const cleaned = body
    .replace(/^ᴀᴛ ʏᴏᴜʀ ᴄᴏᴍᴍᴀɴᴅ, ᴍʏ ʟᴏʀᴅ\. 👑\s*/i, "")
    .replace(/^┏━━━ ♛ ᴛʜᴇ ᴋɪɴɢ'ꜱ ᴄᴏᴜʀᴛ 🦁 ━━━┓\n/i, "")
    .replace(/^┃ ?/gm, "")
    .replace(/^┗━━━━━━━━━━━━━━━━━━━━━━━━┛\s*/m, "")
    .replace(/^❝ .*? ❞\s*\n\s*♜ ʀᴏʏᴀʟ ᴡɪꜱᴅᴏᴍ ⚜️\s*$/m, "")
    .replace(/^┈┈ ⚜️ .*? ⚜️ ┈┈\s*\n> “.*?””\s*$/s, "")
    .trim();

  const content = cleaned || "ʏᴏᴜʀ ᴄᴏᴍᴍᴀɴᴅ ʜᴀꜱ ʙᴇᴇɴ ʀᴇᴄᴇɪᴠᴇᴅ ᴡɪᴛʜ ʀᴏʏᴀʟ ʀᴇꜱᴘᴇᴄᴛ.";
  const boxed = [
    KING_FRAME.top,
    ...content.split("\\n").map(line => line ? KING_FRAME.side + " " + line : KING_FRAME.side),
    KING_FRAME.bottom
  ].join("\\n");
  const quote = chooseRandom(KING_QUOTES);

  return "ᴀᴛ ʏᴏᴜʀ ᴄᴏᴍᴍᴀɴᴅ, ᴍʏ ʟᴏʀᴅ. 👑\\n" +
    boxed +
    "\\n❝ " + quote + " ❞\\n" +
    "                                   ♜ ʀᴏʏᴀʟ ᴡɪꜱᴅᴏᴍ ⚜️";
}

export async function reply(sock, message, text) {
  return await sock.sendMessage(
    message.key.remoteJid,
    { text: formatKingBotText(text) },
    { quoted: message }
  );
}
