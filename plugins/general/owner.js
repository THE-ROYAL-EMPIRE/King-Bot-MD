import { registerCommand } from "../../lib/command.js";
import { config } from "../../config.js";

registerCommand(
  {
    name: "owner",
    category: "general",
    description: "Show the official King Bot owner"
  },
  async ({ sock, message }) => {
    const ownerNumber = String(config.OWNER_NUMBER || "2347053098253").replace(/[^0-9]/g, "");

    const text = `╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 〕━━╮
           👑 Royal Bot Owner
🦁 Name: King Bot Owner
📱 Number: ${ownerNumber}
💎 Status: Official Owner

      ⚔️ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 🦁
╰━━━━━━━━━━━━━━╯`;

    await sock.sendMessage(message.key.remoteJid, { text }, { quoted: message });
  }
);
