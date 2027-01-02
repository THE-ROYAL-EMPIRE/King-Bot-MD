import {
  registerCommand,
  getCommands
} from "../../lib/command.js";

import {
  getSender,
  normalizeNumber,
  reply,
  unwrapMessage
} from "../../lib/message.js";

import {
  config
} from "../../config.js";

import * as os from "node:os";


function getContext(message) {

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


function getTarget(
  message,
  args = []
) {

  const context =
    getContext(message);


  const mentioned =
    context?.mentionedJid?.[0];


  if (mentioned) {

    return mentioned;
  }


  if (context?.participant) {

    return context.participant;
  }


  const number =
    (args[0] || "")
      .replace(/[^0-9]/g, "");


  if (number.length >= 7) {

    return `${number}@s.whatsapp.net`;
  }


  return getSender(message);
}


function formatBytes(bytes) {

  if (!bytes) {
    return "0 MB";
  }

  return (
    bytes /
    1024 /
    1024
  ).toFixed(1) + " MB";
}


async function fetchAbout(
  sock,
  jid
) {

  try {

    const data =
      await sock.fetchStatus(jid);


    const item =
      Array.isArray(data)
        ? data[0]
        : data;


    return (
      item?.status?.status ||
      item?.status ||
      item?.value ||
      "Unavailable"
    );

  } catch {

    return "Unavailable";
  }
}


registerCommand(
  {
    name: "botinfo",
    category: "general",
    description: "Show bot information"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,

`♛ 🦁 *KING BOT*

⚡ Version: ${config.VERSION}
🟢 Status: Online
🔑 Prefix: ${config.PREFIX}
🧩 Commands: ${getCommands().length}
🟩 Node: ${process.version}
💻 Platform: ${process.platform}`
    );
  }
);


registerCommand(
  {
    name: "version",
    category: "general",
    description: "Show King Bot version"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,
      `♛ King Bot 🦁 v${config.VERSION}`
    );
  }
);


registerCommand(
  {
    name: "repo",
    category: "general",
    description: "Show repository information"
  },

  async ({
    sock,
    message
  }) => {

    const repo =
      process.env.REPO_URL ||
      "Private GitHub repository";


    await reply(
      sock,
      message,
      `📦 *Repository*\n\n${repo}`
    );
  }
);


registerCommand(
  {
    name: "profile",
    category: "general",
    description: "Show WhatsApp profile information"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const jid =
      getTarget(
        message,
        args
      );


    const number =
      normalizeNumber(jid);


    const about =
      await fetchAbout(
        sock,
        jid
      );


    await reply(
      sock,
      message,

`👤 *PROFILE*

📱 Number:
+${number}

📝 About:
${about}`
    );
  }
);


registerCommand(
  {
    name: "avatar",
    category: "general",
    description: "Get profile picture"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const jid =
      getTarget(
        message,
        args
      );


    try {

      const url =
        await sock.profilePictureUrl(
          jid,
          "image",
          10000
        );


      await sock.sendMessage(
        message.key.remoteJid,
        {
          image: {
            url
          },

          caption:
            `👤 +${normalizeNumber(jid)}`
        },

        {
          quoted: message
        }
      );

    } catch {

      await reply(
        sock,
        message,
        "Sorry, I couldn't find a profile picture for this contact. 😔"
      );
    }
  }
);


registerCommand(
  {
    name: "about",
    category: "general",
    description: "Get WhatsApp About"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const jid =
      getTarget(
        message,
        args
      );


    const about =
      await fetchAbout(
        sock,
        jid
      );


    await reply(
      sock,
      message,

`📝 *ABOUT*

${about}`
    );
  }
);


registerCommand(
  {
    name: "stats",
    category: "general",
    description: "Show bot statistics"
  },

  async ({
    sock,
    message
  }) => {

    const memory =
      process.memoryUsage();


    await reply(
      sock,
      message,

`📊 *KING BOT • ROYAL STATS*

🧩 Commands: ${getCommands().length}
⏱️ Uptime: ${Math.floor(process.uptime())} sec
🧠 RAM: ${formatBytes(memory.rss)}
📦 Heap: ${formatBytes(memory.heapUsed)}
💻 CPUs: ${os.cpus().length}`
    );
  }
);
