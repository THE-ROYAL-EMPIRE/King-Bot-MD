import { registerCommand } from "../../lib/command.js";
import { generateWAMessageFromContent, proto } from "@whiskeysockets/baileys";
import { reply, getText, normalizeNumber, unwrapMessage, formatKingBotText } from "../../lib/message.js";
import { settings, saveSettings } from "../../lib/database.js";

const PROTECTIONS = {
  antilink: "Remove links posted by non-admins",
  antifwd: "Remove forwarded messages",
  antibot: "Remove senders whose message exposes a non-primary device JID or a clear bot-name signature; WhatsApp does not expose every linked device at join time",
  antigroupmention: "Delete group-wide/mass mentions and warn the sender",
  antispam: "Remove repeated spam",
  antitag: "Block excessive member tagging",
  antibadword: "Block configured bad words",
  antipromote: "Notify about member promotions",
  antidemote: "Notify about member demotions",
  flood: "Block rapid message flooding",
  antidelete: "Notify when a message is deleted (when WhatsApp exposes the event)",
  antigroupstatus: "Delete non-admin Group Status posts, warn the author, and kick at a configurable 1-5 offence limit",
  antiaudio: "Block audio and voice messages",
  onlyadminpost: "Allow only admins to publish Group Status posts"
};

const linkPattern = /(https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/|t\.me\/|telegram\.me\/|bit\.ly\/|tinyurl\.com\/|\b[a-z0-9][a-z0-9-]*\.(com|net|org|io|co|me|info|biz|xyz|app|dev|ng|uk|site|online|store|link|live|tech|ai|gg|tv|edu|gov)\b)/i;
const burst = new Map();
const repeats = new Map();
const processedGroupStatusIds = new Map();

function groupConfig(jid) {
  settings.groupProtection ||= {};
  if (!settings.groupProtection[jid]) {
    settings.groupProtection[jid] = {
      protectionEnabled: true,
      antilink: true, antifwd: false, antibot: false, antigroupmention: true,
      antispam: true, antitag: false, antibadword: true, antipromote: false,
      antidemote: false, flood: false, antidelete: false, antigroupstatus: true,
      antiaudio: false, onlyadminpost: true, groupStatusOnlyAdmins: true
    };
    settings.groupPolicies ||= {};
    settings.groupPolicies[jid] ||= {};
    settings.groupPolicies[jid].groupStatus = { warnings: 1, action: "kick" };
    saveSettings(settings);
  }
  return settings.groupProtection[jid];
}
if (settings.protectionDefaultsVersion !== 1) {
  settings.groupProtection ||= {};
  for (const [jid, cfg] of Object.entries(settings.groupProtection)) {
    Object.assign(cfg, {
      antilink: true, antibadword: true, antispam: true, antigroupmention: true,
      antigroupstatus: true, onlyadminpost: true, groupStatusOnlyAdmins: true,
      antifwd: false, antibot: false, antitag: false, antipromote: false,
      antidemote: false, flood: false, antidelete: false, antiaudio: false
    });
    settings.groupPolicies ||= {};
    settings.groupPolicies[jid] ||= {};
    settings.groupPolicies[jid].groupStatus = { warnings: 1, action: "kick" };
  }
  settings.protectionDefaultsVersion = 1;
  saveSettings(settings);
}

function kickThreshold(value) {
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const parsed = words[String(value || "").toLowerCase()] ?? Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : null;
}

function policyFor(jid, key) {
  return settings.groupPolicies?.[jid]?.[key] || { warnings: 3, action: "kick" };
}
function collectMessageStrings(value, depth = 0, out = []) {
  if (depth > 8 || value == null) return out;
  if (typeof value === "string") {
    if (value.length <= 5000) out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMessageStrings(item, depth + 1, out);
    return out;
  }
  if (typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (/^(jpegThumbnail|thumbnail|fileSha256|fileEncSha256|mediaKey|directPath|streamingSidecar|waveform|data)$/i.test(key)) continue;
      collectMessageStrings(item, depth + 1, out);
    }
  }
  return out;
}
function cleanText(message) {
  const raw = unwrapMessage(message?.message || {});
  return [...new Set([getText(raw), ...collectMessageStrings(raw)].filter(Boolean))].join("\n").trim();
}
function hasForwarded(message) {
  const raw = unwrapMessage(message?.message || {});
  return Object.values(raw).some(v => v?.contextInfo?.isForwarded || v?.contextInfo?.forwardingScore > 0);
}
function mentionedJids(message) {
  const raw = unwrapMessage(message?.message || {});
  const found = [];
  const visit = (value, depth = 0) => {
    if (!value || typeof value !== "object" || depth > 8) return;
    if (Array.isArray(value)) return value.forEach(item => visit(item, depth + 1));
    if (Array.isArray(value.contextInfo?.mentionedJid)) found.push(...value.contextInfo.mentionedJid);
    for (const child of Object.values(value)) visit(child, depth + 1);
  };
  visit(raw);
  return [...new Set(found)];
}
function hasNonPrimaryDeviceJid(message) {
  // A device-scoped JID is evidence for this message only, not a complete
  // inventory of the member's linked devices.
  const candidates = [message?.key?.participant, message?.participant, message?.key?.participantAlt].filter(Boolean);
  return candidates.some(jid => /:\s*[1-9]\d*(?::\d+)?@/.test(String(jid)));
}
function moderationSender(message) {
  const candidates = [message?.key?.participantAlt, message?.key?.participant, message?.participant].filter(Boolean);
  const sender = candidates.find(jid => /@s\.whatsapp\.net$/.test(String(jid))) ||
    candidates.find(jid => /@lid$/.test(String(jid))) || candidates[0] || "";
  return String(sender).replace(/:\d+(?::\d+)?(?=@)/, "");
}
function participantIds(participant) {
  return [
    participant?.id,
    participant?.jid,
    participant?.phoneNumber,
    participant?.lid
  ].filter(Boolean).map(normalizeNumber).filter(Boolean);
}

function isAdmin(metadata, jid) {
  const targetIds = new Set([String(jid || ""), normalizeNumber(jid)].filter(Boolean));
  return (metadata?.participants || []).some(participant => {
    const admin = participant.admin === "admin" ||
      participant.admin === "superadmin" ||
      Boolean(participant.admin);
    return admin && participantIds(participant).some(id => targetIds.has(id));
  });
}

function botIsAdmin(metadata, sock) {
  const botIds = new Set([
    sock.user?.id,
    sock.user?.jid,
    sock.user?.phoneNumber,
    sock.user?.lid
  ].filter(Boolean).map(normalizeNumber).filter(Boolean));
  return (metadata?.participants || []).some(participant => {
    const admin = participant.admin === "admin" ||
      participant.admin === "superadmin" ||
      Boolean(participant.admin);
    return admin && participantIds(participant).some(id => botIds.has(id));
  });
}

function warningStore(jid) {
  settings.groupWarnings ||= {};
  settings.groupWarnings[jid] ||= {};
  return settings.groupWarnings[jid];
}
async function removeMessage(sock, jid, key) {
  const candidates = [key];
  if (key?.participantAlt && key.participantAlt !== key.participant) candidates.push({ ...key, participant: key.participantAlt });
  if (key?.participant && /:\d+(?::\d+)?@/.test(String(key.participant))) {
    candidates.push({ ...key, participant: String(key.participant).replace(/:\d+(?::\d+)?(?=@)/, "") });
  }
  for (const candidate of candidates) {
    try { await sock.sendMessage(jid, { delete: candidate }); return true; }
    catch (error) { console.log("Protection delete attempt failed:", error?.message || error); }
  }
  return false;
}
async function removeMember(sock, jid, sender) {
  try {
    const result = await sock.groupParticipantsUpdate(jid, [sender], "remove");
    return Array.isArray(result) && result.some(x => x.status === 200 || x.status === "200");
  } catch (error) { console.log("Protection kick failed:", error?.message || error); return false; }
}
function hasGroupWideMention(message) {
  const raw = unwrapMessage(message?.message || {});
  const seen = new Set();
  const visit = (value, depth = 0) => {
    if (!value || typeof value !== "object" || depth > 10 || seen.has(value)) return false;
    seen.add(value);
    if (Array.isArray(value)) return value.some(item => visit(item, depth + 1));
    for (const [key, child] of Object.entries(value)) {
      if (/group.?mentions?|mentioned.?everyone|everyone.?mention|mention.?all/i.test(key)) {
        if (child === true || (Array.isArray(child) && child.length > 0) || (child && typeof child === "object")) return true;
      }
      if (visit(child, depth + 1)) return true;
    }
    return false;
  };
  return /@all\\b|@everyone\\b/i.test(cleanText(message)) || visit(raw);
}

function classify(message, jid, sender, cfg) {
  const text = cleanText(message);
  const lower = text.toLowerCase();
  const mentions = mentionedJids(message);
  const raw = unwrapMessage(message.message || {});
  const audio = Boolean(raw.audioMessage || raw.ptvMessage?.audioMessage);
  const botLike = /@bot|\[bot\]/i.test(String(message.pushName || ""));
  const deviceScoped = hasNonPrimaryDeviceJid(message);
  const badWords = (settings.groupBadWords?.[jid]?.length ? settings.groupBadWords[jid] : (settings.badWords || ["fuck","fucking","shit","bitch","bastard","asshole","motherfucker","dick","pussy","cunt","idiot","stupid"])).map(x => String(x).toLowerCase()).filter(Boolean);
  const bad = badWords.some(word => lower.includes(word));
  const key = jid + "|" + sender;
  const now = Date.now();
  const recent = (burst.get(key) || []).filter(t => now - t < 8000);
  recent.push(now); burst.set(key, recent);
  const normalized = lower.replace(/\s+/g, " ").trim();
  const previous = repeats.get(key) || { text: "", count: 0, at: 0 };
  const repeatCount = normalized && previous.text === normalized && now - previous.at < 20000 ? previous.count + 1 : 1;
  repeats.set(key, { text: normalized, count: repeatCount, at: now });

  if (cfg.antilink && linkPattern.test(text)) return ["antilink", "posting links"];
  if (cfg.antifwd && hasForwarded(message)) return ["antifwd", "forwarding messages"];
  if (cfg.antiaudio && audio) return ["antiaudio", "sending audio or voice messages"];
  if (cfg.antibot && deviceScoped) return ["antibot", "sending from a non-primary device identifier exposed by WhatsApp"];
  if (cfg.antibot && botLike) return ["antibot", "using a bot-like account name"];
  if ((cfg.antigroupmention && (/@all\b|@everyone\b/i.test(text) || mentions.length >= 5))) return ["antigroupmention", "mentioning the whole group"];
  if (cfg.antitag && mentions.length >= 6) return ["antitag", "tagging too many members"];
  if (cfg.antibadword && bad) return ["antibadword", "using prohibited words"];
  if (cfg.antispam && repeatCount >= 5) return ["antispam", "sending the same message repeatedly"];
  if (cfg.flood && recent.length >= 6) return ["flood", "flooding the group"];
  return null;
}


// Master protection switch: OFF disables every group protection handler in this
// group only. The setting is stored in settings.json and survives restarts.
registerCommand({ name: "protection", aliases: ["protect"], category: "protection", description: "Turn all protections OFF or ON for this group", groupOnly: true, adminOnly: true }, async c => {
  const jid = c.message.key.remoteJid;
  const cfg = groupConfig(jid);
  const value = String(c.args[0] || "").toLowerCase();
  if (!["on", "off"].includes(value)) {
    return reply(c.sock, c.message, "Usage: .protection on/off\\nCurrent status: " + (cfg.protectionEnabled === false ? "OFF" : "ON"));
  }
  cfg.protectionEnabled = value === "on";
  saveSettings(settings);
  return reply(c.sock, c.message, "🛡️ All King Bot protections are now " + value.toUpperCase() + " in this group only. " + (value === "off" ? "No protection will delete messages, warn, or kick anyone here—even admins or the group owner." : "Group protection rules are active again."));
});

for (const [name, description] of Object.entries(PROTECTIONS).filter(([name]) => !["antigroupstatus", "onlyadminpost"].includes(name))) {
  registerCommand({ name, aliases: [], category: "protection", description, groupOnly: true, adminOnly: true }, async c => {
    const jid = c.message.key.remoteJid;
    const cfg = groupConfig(jid);
    const value = String(c.args[0] || "").toLowerCase();
    if (kickThreshold(value) && String(c.args[1] || "").toLowerCase() === "kick") {
      settings.groupPolicies ||= {};
      settings.groupPolicies[jid] ||= {};
      settings.groupPolicies[jid][name] = { warnings: kickThreshold(value), action: "kick" };
      cfg[name] = true;
      saveSettings(settings);
      return reply(c.sock, c.message, "🛡️ " + name + " is ON. Member will be removed after " + settings.groupPolicies[jid][name].warnings + " warning(s).");
    }
    if (!["on","off"].includes(value)) return reply(c.sock, c.message, "Usage: ." + name + " on/off OR ." + name + " 1-5 kick (example: ." + name + " 3 kick)");
    cfg[name] = value === "on";
    saveSettings(settings);
    return reply(c.sock, c.message, "🛡️ " + name + " is now " + value.toUpperCase() + " for this group.");
  });
}

// Both commands control the same Group Status-only moderation feature.
async function toggleGroupStatusProtection(c) {
  const jid = c.message.key.remoteJid;
  const cfg = groupConfig(jid);
  const value = String(c.args[0] || "").toLowerCase();
  if (kickThreshold(value) && String(c.args[1] || "").toLowerCase() === "kick") {
    settings.groupPolicies ||= {};
    settings.groupPolicies[jid] ||= {};
    settings.groupPolicies[jid].groupStatus = { warnings: kickThreshold(value), action: "kick" };
    cfg.antigroupstatus = cfg.onlyadminpost = cfg.groupStatusOnlyAdmins = true;
    saveSettings(settings);
    return reply(c.sock, c.message, "Group Status protection is ON. Every non-admin post will be deleted/revoked immediately and the author warned; the member will be kicked after " + settings.groupPolicies[jid].groupStatus.warnings + " offence(s).");
  }
  if (!["on", "off"].includes(value)) return reply(c.sock, c.message, "Usage: ." + c.command.name + " on/off OR ." + c.command.name + " 1-5 kick (example: ." + c.command.name + " 2 kick)");
  cfg.antigroupstatus = value === "on";
  cfg.onlyadminpost = value === "on";
  cfg.groupStatusOnlyAdmins = value === "on";
  settings.groupPolicies ||= {};
  settings.groupPolicies[jid] ||= {};
  settings.groupPolicies[jid].groupStatus ||= { warnings: 1, action: "kick" };
  saveSettings(settings);
  return reply(c.sock, c.message, "Group Status protection is now " + value.toUpperCase() + ". Non-admin Group Status posts will be deleted/revoked immediately and the author warned. Kick limit is configurable with .antigroupstatus 1-5 kick.");
}
registerCommand({ name: "onlyadminpost", category: "protection", description: PROTECTIONS.onlyadminpost, groupOnly: true, adminOnly: true }, toggleGroupStatusProtection);
registerCommand({ name: "antigroupstatus", category: "protection", description: PROTECTIONS.antigroupstatus, groupOnly: true, adminOnly: true }, toggleGroupStatusProtection);

registerCommand({ name: "antibadwords", category: "protection", description: "Manage this group's prohibited words", groupOnly: true, adminOnly: true }, async c => {
  const jid = c.message.key.remoteJid;
  settings.groupBadWords ||= {};
  settings.groupBadWords[jid] ||= [];
  const mode = String(c.args[0] || "list").toLowerCase();
  const words = c.args.slice(1).join(" ").toLowerCase().split(",").map(x => x.trim()).filter(Boolean);
  if (mode === "list") return reply(c.sock, c.message, "🤬 BADWORDS\n" + (settings.groupBadWords[jid].length ? settings.groupBadWords[jid].join(", ") : "No group-specific words added."));
  if (!words.length || !["add","remove","del"].includes(mode)) return reply(c.sock, c.message, "Usage: .antibadwords add word,word OR .antibadwords remove word");
  if (mode === "add") {
    for (const word of words) if (!settings.groupBadWords[jid].includes(word)) settings.groupBadWords[jid].push(word);
  } else {
    settings.groupBadWords[jid] = settings.groupBadWords[jid].filter(word => !words.includes(word));
  }
  saveSettings(settings);
  return reply(c.sock, c.message, "✅ Group bad-word list updated.");
});

registerCommand({ name: "resetgroupwarns", category: "protection", description: "Reset a member's or all group warnings", groupOnly: true, adminOnly: true }, async c => {
  const jid = c.message.key.remoteJid;
  const target = mentionedJids(c.message)[0] || (c.args[0] ? c.args[0].replace(/\D/g, "") + "@s.whatsapp.net" : "");
  const warnings = warningStore(jid);
  if (target) delete warnings[target]; else settings.groupWarnings[jid] = {};
  saveSettings(settings);
  return reply(c.sock, c.message, target ? "♻️ Member warnings reset." : "♻️ All group warnings reset.");
});


function groupStatusPayload(message) {
  const root = unwrapMessage(message?.message || {});
  return root.groupStatusMessageV2?.message ||
    root.groupStatusMessageV2 ||
    root.groupStatusMessage?.message ||
    root.groupStatusMessage ||
    null;
}

async function revokeGroupStatus(sock, groupJid, message) {
  try {
    const key = message?.key || {};
    const author = key.participant || message.participant || key.participantAlt;
    if (!author || !key.id) return false;
    const authorLid = String(author).endsWith("@lid")
      ? author
      : String(key.participantAlt || "").endsWith("@lid") ? key.participantAlt : author;
    const revoke = {
      protocolMessage: {
        key: { remoteJid: groupJid, id: key.id, fromMe: false, participant: authorLid },
        type: proto.Message.ProtocolMessage.Type.REVOKE
      }
    };
    const generated = generateWAMessageFromContent(groupJid, revoke, { userJid: sock.user?.id });
    await sock.relayMessage(groupJid, generated.message, {
      messageId: generated.key.id,
      additionalAttributes: { edit: "8" },
      additionalNodes: [{ tag: "meta", attrs: { is_group_status: "true", origin: "group_status" } }]
    });
    return true;
  } catch (error) {
    console.log("Group Status revoke failed:", error?.message || error);
    return false;
  }
}

export async function handleGroupStatusProtection(sock, message) {
  const groupJid = message?.key?.remoteJid;
  const payload = groupStatusPayload(message);
  if (!groupJid?.endsWith("@g.us") || !payload || message.key?.fromMe) return false;
  const messageId = message.key?.id;
  if (messageId && processedGroupStatusIds.has(messageId)) return true;
  if (messageId) {
    processedGroupStatusIds.set(messageId, Date.now());
    if (processedGroupStatusIds.size > 2000) {
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      for (const [id, timestamp] of processedGroupStatusIds) if (timestamp < cutoff) processedGroupStatusIds.delete(id);
      while (processedGroupStatusIds.size > 2000) processedGroupStatusIds.delete(processedGroupStatusIds.keys().next().value);
    }
  }
  const cfg = groupConfig(groupJid);
  if (cfg.protectionEnabled === false || !cfg.groupStatusOnlyAdmins) return false;
  const participantAlt = String(message.key?.participantAlt || "");
  const sender = moderationSender(message) || payload?.extendedTextMessage?.contextInfo?.participant;
  if (!sender) return false;
  const metadata = await sock.groupMetadata(groupJid).catch(() => null);
  if (!metadata || isAdmin(metadata, sender)) return false;
  const botAdmin = botIsAdmin(metadata, sock);
  const revoked = botAdmin ? await revokeGroupStatus(sock, groupJid, message) : false;
  const warnings = warningStore(groupJid);
  warnings[sender] = (Number(warnings[sender]) || 0) + 1;
  const count = warnings[sender];
  const policy = settings.groupPolicies?.[groupJid]?.groupStatus || { warnings: 1, action: "kick" };
  const limit = Math.max(1, Math.min(5, Number(policy.warnings) || 1));
  let kicked = false;
  if (count >= limit && botAdmin) kicked = await removeMember(sock, groupJid, sender);
  saveSettings(settings);
  const mention = "@" + normalizeNumber(sender);
  const lines = [
    "🛡️ Group Status Protection",
    mention + ": Only group admins are allowed to post Group Status updates.",
    "🗑️ Group Status post " + (revoked ? "was revoked for everyone." : "could not be revoked. Make KING BOT a group admin and ensure Group Status support is active."),
    "⚠️ Warning: " + count + "/" + limit
  ];
  if (count >= limit) lines.push(kicked ? "⛔ You have been removed from the group for repeated Group Status posting." : "⛔ Kick failed. KING BOT must be a group admin.");
  await sock.sendMessage(groupJid, { text: formatKingBotText(lines.join("\n")), mentions: [sender] });
  return true;
}

export async function handleGroupProtection(sock, message) {
  const jid = message?.key?.remoteJid;
  const sender = moderationSender(message);
  if (!jid?.endsWith("@g.us") || !sender || message.key.fromMe || !message.message) return false;
  if (groupStatusPayload(message)) return false;
  const cfg = groupConfig(jid);
  if (cfg.protectionEnabled === false) return false;
  if (!Object.entries(cfg).some(([key, value]) => key !== "protectionEnabled" && Boolean(value))) return false;
  const text = cleanText(message);
  if (text.startsWith(settings.prefix || process.env.PREFIX || ".")) return false;
  const meta = await sock.groupMetadata(jid).catch(() => null);
  if (!meta || isAdmin(meta, sender)) return false;
  const botAdmin = botIsAdmin(meta, sock);
  const reason = classify(message, jid, sender, cfg);
  if (!reason) return false;
  const [policyKey, description] = reason;
  const deleted = botAdmin ? await removeMessage(sock, jid, message.key) : false;
  const warnings = warningStore(jid);
  warnings[sender] = (warnings[sender] || 0) + 1;
  const count = warnings[sender];
  const policy = policyFor(jid, policyKey);
  let kicked = false;
  if (count >= Math.max(1, Number(policy.warnings) || 3)) {
    if (botAdmin) kicked = await removeMember(sock, jid, sender);
  }
  saveSettings(settings);
  const mention = "@" + normalizeNumber(sender);
  const lines = [
    "🛡️ Royal Empire Protection",
    mention + ": Please stop " + description + ".",
    "🗑️ Message " + (deleted ? "removed." : "could not be removed; make KING BOT a group admin.") ,
    "⚠️ Warning: " + count + "/" + (Math.max(1, Number(policy.warnings) || 3))
  ];
  if (count >= Math.max(1, Number(policy.warnings) || 3)) lines.push(kicked ? "⛔ You have been removed from the group after repeated violations." : "⛔ Removal failed. KING BOT must be a group admin.");
  await sock.sendMessage(jid, { text: formatKingBotText(lines.join("\n")), mentions: [sender] });
  return true;
}

export async function handleGroupAdminEvent(sock, update) {
  const jid = update?.id, action = update?.action;
  if (!jid || settings.groupProtection?.[jid]?.protectionEnabled === false) return;
  if (action === "add") {
    const banned = settings.groupBans?.[jid] || [];
    const kicked = (update.participants || []).filter(id => banned.includes(id));
    if (kicked.length) {
      try {
        await sock.groupParticipantsUpdate(jid, kicked, "remove");
        await sock.sendMessage(jid, { text: "🚫 Banned participant(s) were removed when they rejoined: " + kicked.map(normalizeNumber).join(", ") });
      } catch (error) { console.log("Could not enforce group ban:", error?.message || error); }
    }
    return;
  }
  if (!["promote","demote"].includes(action)) return;
  const key = action === "promote" ? "antipromote" : "antidemote";
  if (!settings.groupProtection?.[jid]?.[key]) return;
  const names = (update.participants || []).map(x => "@" + normalizeNumber(x)).join(" ");
  await sock.sendMessage(jid, { text: "🛡️ Royal Empire Protection\n" + (action === "promote" ? "Promotion" : "Demotion") + " event detected: " + names, mentions: update.participants || [] });
}

export async function runGroupSchedules(sock, isGroupAllowed = async () => true) {
  const schedules = settings.groupSchedules || {};
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const hm = parts.find(p => p.type === "hour")?.value + ":" + parts.find(p => p.type === "minute")?.value;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  settings.groupScheduleRuns ||= {};
  for (const [jid, plan] of Object.entries(schedules)) {
    if (!(await isGroupAllowed(jid))) continue;
    for (const [kind, action] of [["open", "not_announcement"], ["close", "announcement"]]) {
      if (plan?.[kind] !== hm || settings.groupScheduleRuns[jid + "|" + kind] === day) continue;
      try {
        await sock.groupSettingUpdate(jid, action);
        settings.groupScheduleRuns[jid + "|" + kind] = day;
        await sock.sendMessage(jid, { text: "⏰ Royal Empire scheduled action: group " + kind + "ed at " + hm + " (Africa/Lagos)." });
      } catch (error) { console.log("Group schedule failed:", jid, kind, error?.message || error); }
    }
  }
  saveSettings(settings);
}

export async function handleDeletedMessage(sock, update) {
  const jid = update?.key?.remoteJid;
  if (!jid?.endsWith("@g.us") || !settings.groupProtection?.[jid]?.antidelete) return;
  const protocol = update?.update?.message?.protocolMessage;
  if (!protocol || protocol.type !== 0) return;
  const author = protocol.key?.participant || update.key.participant || "unknown";
  await sock.sendMessage(jid, { text: "🗑️ Royal Empire detected a deleted message by @" + normalizeNumber(author) + ". The original content may not be recoverable.", mentions: [author] });
}
