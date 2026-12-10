import {
  registerCommand
} from "../../lib/command.js";

import {
  reply
} from "../../lib/message.js";

import {
  config
} from "../../config.js";

import {
  settings
} from "../../lib/database.js";


registerCommand(
  {
    name: "alive",
    category: "general",
    description: "Check whether bot is online"
  },

  async ({
    sock,
    message
  }) => {

    const text =
(settings.aliveText ||
`At your command, My Lord. 👑🦁 I am online and ready.

⚡ Version: ${config.VERSION}
🌐 Mode: ${settings.mode}

👁️ Auto Status View: ${settings.autoViewStatus ? "ON ✅" : "OFF ❌"}
💖 Auto Status React: ${settings.autoReactStatus ? "ON ✅" : "OFF ❌"}
🎭 Status Emoji: ${settings.statusEmoji}

> “A king leads with honor, and protects with strength.” ⚔️`)

    if (settings.aliveImage) {
      await sock.sendMessage(
        message.key.remoteJid,
        {
          image: { url: settings.aliveImage },
          caption: text
        },
        { quoted: message }
      );
    } else {
      await reply(
        sock,
        message,
        text
      );
    }
  }
);
