import {
  registerCommand
} from "../../lib/command.js";

import {
  reply
} from "../../lib/message.js";


registerCommand(
  {
    name: "ping",
    aliases: ["speed"],
    category: "general",
    description: "Check bot response speed"
  },

  async ({
    sock,
    message
  }) => {

    const start =
      Date.now();

    await reply(
      sock,
      message,
      "𝑳𝒆𝒕 𝒎𝒆 𝒄𝒉𝒆𝒄𝒌 𝒉𝒐𝒘 𝒇𝒂𝒔𝒕 𝑰 𝒂𝒎... 🥰"
    );

    const speed =
      Date.now() - start;

    await reply(
      sock,
      message,
      `Pong! 🏓\nI'm responding in ${speed}ms ⚡`
    );
  }
);
