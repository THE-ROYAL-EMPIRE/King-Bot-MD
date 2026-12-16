import { registerCommand } from "../lib/command.js";
import { reply } from "../lib/message.js";
import { settings, saveSettings } from "../lib/database.js";
import { config } from "../config.js";

const register = (name, description, handler) => registerCommand({
  name, category: "settings", description, ownerOnly: true
}, handler);

const save = (key, value) => {
  settings[key] = value;
  saveSettings(settings);
};

const send = (sock, message, body) => reply(sock, message, body);

async function changeMode(mode, sock, message) {
  if (!["private", "public"].includes(mode)) {
    throw new Error("Usage: .mode private OR .mode public");
  }
  // Mode changes must never alter group protection settings.
  save("mode", mode);
  if (mode === "private") {
    return send(sock, message,
      "🔒 PRIVATE MODE ENABLED\n\n" +
      "KING BOT will stay silent in every group where you are not an admin.\n" +
      "In groups where you are an admin, enable only the protections you want, for example .antilink on.\n" +
      "Existing group protections were switched OFF; turn on the ones you want in each group.");
  }
  return send(sock, message, "🌍 PUBLIC MODE ENABLED\n\nThe bot can respond to everyone. Group protections remain controlled per group.");
}

register("mode", "Set bot mode: private or public", async ({ sock, message, args }) => {
  return changeMode(String(args[0] || "").toLowerCase(), sock, message);
});

register("setprefix", "Change the command prefix to a character or emoji", async ({ sock, message, args }) => {
  const next = String(args.join(" ") || "").trim();
  if (!next) throw new Error("Usage: .setprefix 👑");
  if (/\\s/u.test(next) || [...next].length > 8 || /[\\u0000-\\u001f\\u007f]/u.test(next)) {
    throw new Error("Choose one prefix character or emoji (up to 8 characters, no spaces).");
  }
  save("prefix", next);
  return sock.sendMessage(message.key.remoteJid, {
    text: "✅ COMMAND PREFIX UPDATED\\n\\nNew prefix: " + next + "\\nExample: " + next + "menu"
  }, { quoted: message });
});

register("setowner", "Change the bot owner number", async ({ sock, message, args }) => {
  const number = String(args[0] || "").replace(/[^0-9]/g, "");
  if (number.length < 7 || number.length > 15) {
    throw new Error("Usage: .setowner 234XXXXXXXXX");
  }
  save("ownerNumber", number);
  config.OWNER_NUMBER = number;
  return send(sock, message, "👑 OWNER NUMBER UPDATED\n\nNew owner: " + number);
});

register("setwelcome", "Set the welcome message for new group members", async ({ sock, message, args, isGroup }) => {
  if (!isGroup) throw new Error("Use .setwelcome inside the group where you want to set it.");
  const value = args.join(" ").trim();
  if (!value) throw new Error("Usage: .setwelcome Welcome {user} to {group}!");
  save("welcomeText", value);
  return send(sock, message, "👋 WELCOME MESSAGE SAVED\n\nUse {user} for the member mention and {group} for the group name.");
});

register("setgoodbye", "Set the goodbye message for group members who leave", async ({ sock, message, args, isGroup }) => {
  if (!isGroup) throw new Error("Use .setgoodbye inside the group where you want to set it.");
  const value = args.join(" ").trim();
  if (!value) throw new Error("Usage: .setgoodbye Goodbye {user}, see you again!");
  save("goodbyeText", value);
  return send(sock, message, "👋 GOODBYE MESSAGE SAVED\n\nUse {user} for the member mention and {group} for the group name.");
});

register("modstatus", "Enable or disable status moderation controls", async ({ sock, message, args }) => {
  const mode = String(args[0] || "").toLowerCase();
  if (!["on", "off"].includes(mode)) throw new Error("Usage: .modstatus on/off");
  save("statusModeration", mode === "on");
  return send(sock, message, "🛡️ STATUS MODERATION " + mode.toUpperCase() + "\n\nStatus automation will follow the moderation setting.");
});

register("modsettings", "Show current bot and status moderation settings", async ({ sock, message }) => {
  const prefix = settings.prefix || config.PREFIX;
  return send(sock, message,
    "⚙️ CURRENT SETTINGS\n\n" +
    "🔑 Prefix: " + prefix + "\n" +
    "🌐 Mode: " + (settings.mode || config.MODE) + "\n" +
    "👑 Bot name: " + (settings.botName || config.BOT_NAME) + "\n" +
    "👤 Owner: " + (settings.ownerNumber || config.OWNER_NUMBER) + "\n" +
    "🛡️ Status moderation: " + (settings.statusModeration ? "ON" : "OFF") + "\n" +
    "👁️ Auto-view status: " + (settings.autoViewStatus ? "ON" : "OFF") + "\n" +
    "💖 Auto-react status: " + (settings.autoReactStatus ? "ON" : "OFF")
  );
});
