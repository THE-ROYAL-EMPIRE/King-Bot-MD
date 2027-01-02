import { registerCommand } from "../../lib/command.js";
import { config } from "../../config.js";
import { reply } from "../../lib/message.js";

registerCommand(
  {
    name: "owner",
    category: "general",
    description: "Show the official King Bot owner"
  },
  async ({ sock, message }) => {
    const ownerNumber = String(config.OWNER_NUMBER || "2347053098253").replace(/[^0-9]/g, "");

    const text = `Here's the bot owner's contact, bby. ❤️\nWhatsApp: +${ownerNumber}`;

    await reply(sock, message, text);
  }
);
