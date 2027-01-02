import {
  registerCommand
} from "../../lib/command.js";

import {
  reply
} from "../../lib/message.js";

import {
  config
} from "../../config.js";


registerCommand(
  {
    name: "online",
    category: "general",
    description: "Check if KING BOT is online"
  },

  async ({
    sock,
    message
  }) => {

    const connected =
      Boolean(sock.user);


    await reply(
      sock,
      message,

`${connected ? "Hey, I'm online and connected! 🥰" : "I'm offline at the moment. 😔"}

WhatsApp: ${connected ? "Connected" : "Disconnected"} ❤️`
    );
  }
);
