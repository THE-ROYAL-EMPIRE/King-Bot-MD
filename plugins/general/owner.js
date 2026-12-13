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

    const text = `♛ 𝐑𝐎𝐘𝐀𝐋 𝐎𝐖𝐍𝐄𝐑 👑\n\nName: King Bot Owner\nWhatsApp: +${ownerNumber}\nStatus: Official Owner`;

    await reply(sock, message, text);
  }
);
