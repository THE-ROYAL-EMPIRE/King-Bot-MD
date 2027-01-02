import {
  registerCommand
} from "../../lib/command.js";

import {
  reply
} from "../../lib/message.js";


function formatTime(seconds) {

  const days =
    Math.floor(seconds / 86400);

  const hours =
    Math.floor(
      (seconds % 86400) / 3600
    );

  const minutes =
    Math.floor(
      (seconds % 3600) / 60
    );

  const secs =
    Math.floor(seconds % 60);


  return (
    `${days}d ${hours}h ` +
    `${minutes}m ${secs}s`
  );
}


registerCommand(
  {
    name: "runtime",
    aliases: ["uptime"],
    category: "general",
    description: "Show bot uptime"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,
      `I've been up and running for ${formatTime(
        process.uptime()
      )}`
    );
  }
);
