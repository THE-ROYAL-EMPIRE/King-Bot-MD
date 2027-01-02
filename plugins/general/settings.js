import {
  registerCommand
} from "../../lib/command.js";

import {
  isOwner,
  reply
} from "../../lib/message.js";

import {
  settings,
  saveSettings
} from "../../lib/database.js";


registerCommand(
  {
    name: "autoview",
    category: "status",
    description: "Enable or disable status auto-view",
    ownerOnly: true
  },

  async ({
    sock,
    message,
    args
  }) => {

    if (!isOwner(message)) {

      return reply(
        sock,
        message,
        "Sorry bby, only the bot owner can change this setting. ❤️"
      );
    }


    const value =
      (args[0] || "")
        .toLowerCase();


    if (
      value !== "on" &&
      value !== "off"
    ) {

      return reply(
        sock,
        message,

`.autoview on
.autoview off`
      );
    }


    settings.autoViewStatus =
      value === "on";

    saveSettings(settings);


    await reply(
      sock,
      message,

      `Done bby! Auto status viewing is now ${value}. 🥰`
    );
  }
);


registerCommand(
  {
    name: "autoreact",
    category: "status",
    description: "Enable or disable status reactions",
    ownerOnly: true
  },

  async ({
    sock,
    message,
    args
  }) => {

    if (!isOwner(message)) {

      return reply(
        sock,
        message,
        "Sorry bby, only the bot owner can change this setting. ❤️"
      );
    }


    const value =
      (args[0] || "")
        .toLowerCase();


    if (
      value !== "on" &&
      value !== "off"
    ) {

      return reply(
        sock,
        message,

`.autoreact on
.autoreact off`
      );
    }


    settings.autoReactStatus =
      value === "on";

    saveSettings(settings);


    await reply(
      sock,
      message,

      `All set! Auto status reactions are now ${value}. ❤️`
    );
  }
);


registerCommand(
  {
    name: "statusemoji",
    category: "status",
    description: "Choose status reaction emoji",
    ownerOnly: true
  },

  async ({
    sock,
    message,
    args
  }) => {

    if (!isOwner(message)) {

      return reply(
        sock,
        message,
        "Sorry bby, only the bot owner can change this setting. ❤️"
      );
    }


    const emoji =
      args.join(" ").trim();


    if (!emoji) {

      return reply(
        sock,
        message,

`Current: ${settings.statusEmoji}

Examples:

.statusemoji ❤️
.statusemoji 🔥
.statusemoji random`
      );
    }


    settings.statusEmoji =
      emoji.toLowerCase() ===
      "random"
        ? "random"
        : emoji;


    saveSettings(settings);


    await reply(
      sock,
      message,

      `Your status reaction emoji is now ${settings.statusEmoji}. 💕`
    );
  }
);
