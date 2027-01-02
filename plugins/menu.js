import { registerCommand, getCommands } from "../lib/command.js";
import { settings, saveSettings } from "../lib/database.js";
import { config } from "../config.js";
import { saveQuotedImage, savedImagePayload } from "../lib/custom-image.js";

function runtime() {
  const seconds = Math.floor(process.uptime());
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `\${h}h \${m}m \${s}s`;
}

function menuText(message, sock) {
  const jid = message?.key?.remoteJid || "";
  const botNumber = String(sock?.user?.id || "").split("@")[0].split(":")[0] || config.PHONE_NUMBER || "Not linked";
  const host = process.env.PTERODACTYL ? "Pterodactyl" : process.env.RAILWAY_ENVIRONMENT ? "Railway" : "Node.js";
  const prefix = settings.prefix || config.PREFIX || ".";
  const categories = new Map();
  for (const command of getCommands()) {
    const category = String(command.category || "general").toUpperCase();
    if (!categories.has(category)) categories.set(category, []);
    categories.get(category).push(command);
  }
  const lines = [
    "The Royal Empire",
    "",
    "Bot information",
    "Version: " + (config.VERSION || "3.0.0"),
    "Owner: My Lord",
    "Bot: " + botNumber,
    "Runtime: " + runtime(),
    "Mode: " + String(settings.mode || config.MODE || "public").toUpperCase(),
    "Prefix: " + prefix,
    "Chat: " + (jid.endsWith("@g.us") ? "Group" : "Private"),
    "Host: " + host,
    "Platform: " + process.platform,
    "",
    "Commands"
  ];
  for (const [category, entries] of [...categories.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push("", category);
    for (const command of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      lines.push(prefix + command.name);
    }
  }
  lines.push("", "Type " + prefix + "menu2 for the shorter menu.");
  return lines.join("\n");
}
async function sendMenu(sock, message, caption) {
  const jid = message.key.remoteJid;
  const menuImage = settings.menuImage || "https://raw.githubusercontent.com/THE-ROYAL-EMPIRE/Black-Beast-MD-Bot/main/assets/menu.jpg";
  if (menuImage) {
    try {
      const image = savedImagePayload(menuImage);
      if (!image) throw new Error("Saved menu image is unavailable.");
      await sock.sendMessage(jid, { image, caption }, { quoted: message });
      return;
    } catch (error) {
      console.error("Menu image failed; sending text menu:", error?.message || error);
    }
  }
  await sock.sendMessage(jid, { text: caption }, { quoted: message });
}

registerCommand({
  name: "menu",
  aliases: ["help", "commands"],
  category: "general",
  description: "Show the complete {{BOTNAME}} command archive"
}, async ({ sock, message }) => {
  await sendMenu(sock, message, menuText(message, sock));
});

registerCommand({
  name: "menu2",
  category: "general",
  description: "Show a shorter {{BOTNAME}} menu"
}, async ({ sock, message }) => {
  const prefix = settings.prefix || config.PREFIX || ".";
  const shortMenu = `King Bot - Quick Menu

Bot
${prefix}menu
${prefix}alive
${prefix}ping
${prefix}runtime
${prefix}owner
${prefix}botinfo

Media
${prefix}sticker
${prefix}toimage
${prefix}toaudio
${prefix}tourl

Group
${prefix}kick
${prefix}add
${prefix}promote
${prefix}demote
${prefix}tagall
${prefix}hidetag

Settings
${prefix}public
${prefix}private
${prefix}setprefix
${prefix}setmenuimage
${prefix}setaliveimage

Royal Mind
${prefix}royalmind on
${prefix}royalmind off
${prefix}royalmind status

Search and AI
${prefix}google
${prefix}wiki
${prefix}weather
${prefix}ask
${prefix}imagine`;
  await sendMenu(sock, message, shortMenu.replace(/\{\{BOTNAME\}\}/g, settings.botName || config.BOT_NAME || "KING BOT"));
});

registerCommand({
  name: "setmenuimage",
  category: "settings",
  description: "Set the menu image by replying to a picture or providing an image URL",
  ownerOnly: true
}, async ({ sock, message, args = [], isOwner }) => {
  const jid = message.key.remoteJid;
  if (!isOwner) {
    await sock.sendMessage(jid, { text: "⛔ This command is reserved for the KING BOT owner." }, { quoted: message });
    return;
  }

  const input = args.join(" ").trim();
  if (!input) {
    const saved = await saveQuotedImage(message, "menu-image");
    settings.menuImage = saved;
    saveSettings(settings);
    await sock.sendMessage(jid, {
      text: "✅ KING BOT menu image saved from the replied picture.\n\nSend .menu or .menu2 to preview it."
    }, { quoted: message });
    return;
  }

  let imageUrl;
  try {
    const parsed = new URL(input);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Unsupported URL protocol");
    if (parsed.hostname === "ibb.co" || parsed.hostname.endsWith(".ibb.co")) {
      const page = await fetch(parsed.href, {
        headers: { "user-agent": "Mozilla/5.0 KingBot/3.0" },
        signal: AbortSignal.timeout(15000)
      });
      if (!page.ok) throw new Error("ImgBB page could not be opened (HTTP " + page.status + ").");
      const html = await page.text();
      const match = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
        || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      if (!match?.[1]) throw new Error("ImgBB did not provide a direct image link. Check that the image is public.");
      imageUrl = new URL(match[1].replace(/&amp;/g, "&"), parsed.href).href;
    } else imageUrl = parsed.href;

    const check = await fetch(imageUrl, {
      method: "GET",
      headers: { range: "bytes=0-0", "user-agent": "Mozilla/5.0 KingBot/3.0" },
      signal: AbortSignal.timeout(15000)
    });
    const type = check.headers.get("content-type") || "";
    if (!check.ok || !type.toLowerCase().startsWith("image/")) {
      throw new Error("That link does not return an image file. Use a public JPG, PNG, WEBP or GIF image link.");
    }
  } catch (error) {
    await sock.sendMessage(jid, {
      text: "❌ I couldn't use that menu image.\n\n" + (error?.message || "Please check the URL or reply to a picture.")
    }, { quoted: message });
    return;
  }

  settings.menuImage = imageUrl;
  saveSettings(settings);
  await sock.sendMessage(jid, {
    text: "✅ KING BOT menu image saved successfully.\n\nSend .menu or .menu2 to preview it."
  }, { quoted: message });
});
