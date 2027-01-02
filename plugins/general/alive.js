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

import { savedImagePayload } from "../../lib/custom-image.js";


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
`Heyyy, I'm here! 🥰 Your King Bot is online and ready for you.

⚡ Version: ${config.VERSION}
🌐 Mode: ${settings.mode}

🍓 Auto Status View: ${settings.autoViewStatus ? "ON" : "OFF"}
🦾 Auto Status React: ${settings.autoReactStatus ? "ON" : "OFF"}
🎭 Status Emoji: ${settings.statusEmoji}

Hope you're having a lovely day! ❤️`)

    const image = savedImagePayload(settings.aliveImage);
    if (image) {
      await sock.sendMessage(
        message.key.remoteJid,
        {
          image,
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
