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
  "A true king rules first over himself.",
  "Power is quiet; purpose speaks clearly.",
  "Lead with honor, and loyalty will follow.",
  "A crown is earned through character, not noise.",
  "Greatness is built one wise decision at a time.",
  "Stand firm, speak wisely, and move with grace.",
  "The strongest throne rests on a steady mind.",
  "Respect is the royal language of the worthy.",
  "Let your actions carry the weight of your name.",
  "A noble heart makes every victory meaningful.",
  "Discipline is the unseen jewel of a king.",
  "Calm minds make powerful moves.",
  "Keep your word; let your reputation shine.",
  "The crown shines brightest when worn with humility.",
  "Choose wisdom before reaction, and honor before pride.",
  "A king's legacy is measured by what he protects."
];

const KING_FRAMES = [
  { top: "╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐑𝐎𝐘𝐀𝐋 𝐑𝐄𝐏𝐋𝐘 ⚔️ 〕━━╮", side: "┃", bottom: "╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯" },
  { top: "╔═══ ♚ 𝑲𝑰𝑵𝑮 𝑩𝑶𝑻 | 𝑹𝑶𝒀𝑨𝑳 𝑪𝑯𝑨𝑴𝑩𝑬𝑹 ═══╗", side: "║", bottom: "╚════════════════════════════════╝" },
  { top: "┏━━━ 👑 𝐓𝐇𝐄 𝐊𝐈𝐍𝐆'𝐒 𝐂𝐎𝐔𝐑𝐓 🦁 ━━━┓", side: "┃", bottom: "┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛" },
  { top: "╭─── ⚜️ 𝙍𝙊𝙔𝘼𝙇 𝙀𝙈𝙋𝙄𝙍𝙀 • 𝙆𝙄𝙉𝙂 ───╮", side: "│", bottom: "╰────────────────────────────────╯"
  }
];

function chooseRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function formatKingBotText(value) {
  const body = String(value ?? "").trim();
  if (!body) return body;

  // Remove a previous King Bot wrapper before adding one clean signature.
  const cleaned = body
    .replace(/^🛡️ .*? 𝙍𝙚𝙥𝙡𝙮\n?/s, "")
    .replace(/^At your command, My Lord\. 👑\n\n/s, "")
    .replace(/^╭━━〔 ♛ 🦁 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 .*?\n/s, "")
    .replace(/^╔═══ ♚ .*?\n/s, "")
    .replace(/^┏━━━ 👑 .*?\n/s, "")
    .replace(/^╭─── ⚜️ .*?\n/s, "")
    .replace(/^┃ |^║ |^│ /gm, "")
    .replace(/\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯\s*$/s, "")
    .replace(/\n╚════════════════════════════════╝\s*$/s, "")
    .replace(/\n┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛\s*$/s, "")
    .replace(/\n╰────────────────────────────────╯\s*$/s, "")
    .replace(/\n+\s*🥀 𓉳 .*? 🥀\n╰━━━━━━━━━━━━━━━━━━━━╯\s*$/s, "")
    .trim();

  const lines = cleaned.split("\n");
  const opening = lines.shift()?.trim() || "At your command, My Lord. 👑";
  const rest = lines.join("\n").trim();
  const frame = chooseRandom(KING_FRAMES);
  const quote = chooseRandom(KING_QUOTES);
  const content = rest || "Your command has been received with royal respect.";

  const boxed = [
    frame.top,
    ...content.split("\n").map(line => line ? frame.side + " " + line : frame.side),
    frame.bottom
  ].join("\n");

  return "♛ 𝐀𝐓 𝐘𝐎𝐔𝐑 𝐂𝐎𝐌𝐌𝐀𝐍𝐃, 𝐌𝐘 𝐋𝐎𝐑𝐃 👑\n\n" +
    boxed +
    "\n\n┈┈ ⚜️ 𝐑𝐎𝐘𝐀𝐋 𝐖𝐈𝐒𝐃𝐎𝐌 ⚜️ ┈┈\n> “" + quote + "”";
}

export async function reply(sock, message, text) {
  return await sock.sendMessage(
    message.key.remoteJid,
    { text: formatKingBotText(text) },
    { quoted: message }
  );
}
