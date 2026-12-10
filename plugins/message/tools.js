import {
  registerCommand
} from "../../lib/command.js";

import {
  getText,
  normalizeNumber,
  reply,
  unwrapMessage
} from "../../lib/message.js";


function getContext(
  message
) {

  const msg =
    unwrapMessage(
      message.message
    );


  for (
    const value of Object.values(msg)
  ) {

    if (
      value &&
      typeof value === "object" &&
      value.contextInfo
    ) {

      return value.contextInfo;
    }

  }


  return null;
}


function getQuoted(
  sock,
  message
) {

  const context =
    getContext(message);


  if (
    !context?.stanzaId ||
    !context?.quotedMessage
  ) {

    return null;
  }


  const participant =
    context.participant ||
    "";


  const botNumber =
    normalizeNumber(
      sock.user?.id || ""
    );


  const fromMe =
    participant
      ? (
          normalizeNumber(
            participant
          ) === botNumber
        )
      : false;


  const key = {

    remoteJid:
      message.key.remoteJid,

    id:
      context.stanzaId,

    fromMe

  };


  if (
    message.key.remoteJid
      ?.endsWith("@g.us") &&
    participant
  ) {

    key.participant =
      participant;
  }


  return {

    key,

    message:
      context.quotedMessage,

    participant

  };
}


registerCommand(
  {
    name: "react",
    category: "message",
    description: "React to a message"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const emoji =
      args.join(" ").trim() ||
      "❤️";


    const quoted =
      getQuoted(
        sock,
        message
      );


    const key =
      quoted?.key ||
      message.key;


    await sock.sendMessage(
      message.key.remoteJid,

      {
        react: {
          text: emoji,
          key
        }
      }
    );
  }
);


registerCommand(
  {
    name: "delete",
    aliases: ["del"],
    category: "message",
    description: "Delete quoted message"
  },

  async ({
    sock,
    message
  }) => {

    const quoted =
      getQuoted(
        sock,
        message
      );


    if (!quoted) {

      return reply(
        sock,
        message,
        "❌ Reply to the message you want to delete."
      );
    }


    await sock.sendMessage(
      message.key.remoteJid,

      {
        delete:
          quoted.key
      }
    );
  }
);


registerCommand(
  {
    name: "edit",
    category: "message",
    description: "Edit a bot message"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const quoted =
      getQuoted(
        sock,
        message
      );


    if (!quoted) {

      return reply(
        sock,
        message,
        "❌ Reply to a KING BOT message."
      );
    }


    if (
      !quoted.key.fromMe
    ) {

      return reply(
        sock,
        message,
        "❌ I can only edit messages sent by this bot."
      );
    }


    const text =
      args.join(" ").trim();


    if (!text) {

      return reply(
        sock,
        message,
        "Usage: .edit new text"
      );
    }


    await sock.sendMessage(
      message.key.remoteJid,

      {
        text,
        edit:
          quoted.key
      }
    );
  }
);


registerCommand(
  {
    name: "copy",
    category: "message",
    description: "Copy quoted text"
  },

  async ({
    sock,
    message
  }) => {

    const quoted =
      getQuoted(
        sock,
        message
      );


    if (!quoted) {

      return reply(
        sock,
        message,
        "❌ Reply to a text message."
      );
    }


    const text =
      getText(
        quoted.message
      );


    if (!text) {

      return reply(
        sock,
        message,
        "❌ That quoted message doesn't contain text."
      );
    }


    await reply(
      sock,
      message,
      text
    );
  }
);


registerCommand(
  {
    name: "quoted",
    aliases: ["q"],
    category: "message",
    description: "Show quoted text"
  },

  async ({
    sock,
    message
  }) => {

    const quoted =
      getQuoted(
        sock,
        message
      );


    if (!quoted) {

      return reply(
        sock,
        message,
        "❌ No quoted message found."
      );
    }


    const text =
      getText(
        quoted.message
      );


    await reply(
      sock,
      message,

      text ||
      "📎 Quoted message contains media."
    );
  }
);


registerCommand(
  {
    name: "forward",
    category: "message",
    description: "Forward quoted text"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const quoted =
      getQuoted(
        sock,
        message
      );


    if (!quoted) {

      return reply(
        sock,
        message,
        "❌ Reply to a message first."
      );
    }


    const text =
      getText(
        quoted.message
      );


    if (!text) {

      return reply(
        sock,
        message,
        "📎 Media forwarding comes in the Media Pack."
      );
    }


    const number =
      (args[0] || "")
        .replace(/[^0-9]/g, "");


    const target =
      number.length >= 7
        ? `${number}@s.whatsapp.net`
        : message.key.remoteJid;


    await sock.sendMessage(
      target,
      {
        text
      }
    );


    if (
      target !==
      message.key.remoteJid
    ) {

      await reply(
        sock,
        message,
        "✅ Forwarded."
      );
    }
  }
);


registerCommand(
  {
    name: "readmore",
    category: "message",
    description: "Create Read More text"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const input =
      args.join(" ");


    const [
      first,
      ...rest
    ] =
      input.split("|");


    const second =
      rest.join("|");


    if (
      !first ||
      !second
    ) {

      return reply(
        sock,
        message,

        "Usage:\n.readmore first text|hidden text"
      );
    }


    const invisible =
      "\u200e".repeat(
        4000
      );


    await reply(
      sock,
      message,

      `${first}${invisible}${second}`
    );
  }
);


registerCommand(
  {
    name: "timestamp",
    category: "message",
    description: "Show timestamp"
  },

  async ({
    sock,
    message
  }) => {

    const now =
      new Date();


    await reply(
      sock,
      message,

`🕐 *TIMESTAMP*

ISO:
${now.toISOString()}

Unix:
${Math.floor(
  now.getTime() / 1000
)}`
    );
  }
);


registerCommand(
  {
    name: "info",
    aliases: ["inspect"],
    category: "message",
    description: "Inspect safe message information"
  },

  async ({
    sock,
    message
  }) => {

    const msg =
      unwrapMessage(
        message.message
      );


    const type =
      Object.keys(msg)[0] ||
      "unknown";


    const quoted =
      Boolean(
        getQuoted(
          sock,
          message
        )
      );


    await reply(
      sock,
      message,

`🔎 *MESSAGE INFO*

Type: ${type}
ID: ${message.key.id}
Chat: ${message.key.remoteJid}
From Me: ${message.key.fromMe ? "Yes" : "No"}
Quoted: ${quoted ? "Yes" : "No"}`
    );
  }
);
