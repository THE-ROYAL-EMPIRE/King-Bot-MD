import { registerCommand, getCommands } from "../../lib/command.js";
import { normalizeNumber, reply, unwrapMessage } from "../../lib/message.js";
import { settings, saveSettings } from "../../lib/database.js";
import { getGroupPresence } from "../../lib/group-presence.js";

const has = name => getCommands().some(c => c.name === name);
const reg = (name, description, handler, opts = {}) => {
  if (!has(name)) registerCommand({ name, category: "group", description, groupOnly: true, ...opts }, handler);
};
const jidNum = n => String(n || "").replace(/[^0-9]/g, "") + "@s.whatsapp.net";
function ctx(message) {
  const m = unwrapMessage(message.message);
  for (const v of Object.values(m)) if (v?.contextInfo) return v.contextInfo;
  return null;
}
async function targetJids(sock, message, args = []) {
  const c = ctx(message);
  const found = [...(c?.mentionedJid || [])];
  if (c?.participant) found.push(c.participant);
  for (const token of args) {
    const n = normalizeNumber(token);
    if (n.length >= 7) {
      const hit = await sock.onWhatsApp(n).catch(() => []);
      found.push(hit?.[0]?.jid || jidNum(n));
    }
  }
  return [...new Set(found)];
}
const metaOf = async (sock, message, meta) => meta || sock.groupMetadata(message.key.remoteJid);
const store = () => saveSettings(settings);
const groupKey = jid => String(jid || "");
function groupMap(key) { settings[key] ||= {}; return settings[key]; }
async function tag(sock, message, people, text) {
  const list = people.slice(0, 150);
  return sock.sendMessage(message.key.remoteJid, {
    text: String(text || "📢 Group notice") + (list.length ? "\n\n" + list.map(p => "@" + normalizeNumber(p.id)).join(" ") : ""),
    mentions: list.map(p => p.id)
  }, { quoted: message });
}
async function runBatch(action, context, confirmation) {
  const { sock, message, args, groupMetadata } = context;
  const meta = await metaOf(sock, message, groupMetadata);
  const bot = normalizeNumber(sock.user?.id || "");
  const targets = (meta.participants || []).filter(p => {
    const n = normalizeNumber(p.id);
    if (n === bot || p.admin === "superadmin") return false;
    if (action === "demote" && !p.admin) return false;
    if (action === "promote" && p.admin) return false;
    if (action === "remove" && p.admin) return false;
    return true;
  });
  if (!targets.length) return reply(sock, message, "No eligible members found.");
  if (String(args[0] || "").toLowerCase() !== "confirm") return reply(sock, message, "⚠️ This affects " + targets.length + " member(s).\nReview the count, then confirm with:\n." + context.command.name + " confirm");
  let done = 0, failed = 0;
  for (const p of targets) {
    try { await sock.groupParticipantsUpdate(message.key.remoteJid, [p.id], action); done++; }
    catch { failed++; }
    await new Promise(r => setTimeout(r, 450));
  }
  return reply(sock, message, "👑 " + confirmation + "\n✅ Completed: " + done + "\n⚠️ Failed: " + failed);
}

reg("promoteall", "Promote all eligible members (requires confirmation)", c => runBatch("promote", c, "Promotion batch finished"), { adminOnly: true, botAdminOnly: true });
reg("demoteall", "Demote all group admins (requires confirmation)", c => runBatch("demote", c, "Demotion batch finished"), { adminOnly: true, botAdminOnly: true });
reg("demotealladmins", "Demote all group admins (requires confirmation)", c => runBatch("demote", c, "Admin demotion finished"), { adminOnly: true, botAdminOnly: true });
reg("kickall", "Remove non-admin members (requires confirmation)", c => runBatch("remove", c, "Member removal batch finished"), { adminOnly: true, botAdminOnly: true });

reg("ban", "Ban a member from this group", async c => {
  const ids = await targetJids(c.sock, c.message, c.args); if (!ids.length) throw new Error("Mention/reply to a member or provide their number.");
  const map = groupMap("groupBans"); const list = map[groupKey(c.message.key.remoteJid)] ||= [];
  for (const id of ids) if (!list.includes(id)) list.push(id);
  store();
  await c.sock.groupParticipantsUpdate(c.message.key.remoteJid, ids, "remove");
  return reply(c.sock, c.message, "🚫 Banned and removed: " + ids.map(normalizeNumber).join(", "));
}, { adminOnly: true, botAdminOnly: true });
reg("unban", "Remove a member from this group's ban list", async c => {
  const ids = await targetJids(c.sock, c.message, c.args); if (!ids.length) throw new Error("Mention/reply or provide a number.");
  const map = groupMap("groupBans"), key = groupKey(c.message.key.remoteJid);
  map[key] = (map[key] || []).filter(x => !ids.includes(x)); store();
  return reply(c.sock, c.message, "✅ Unbanned: " + ids.map(normalizeNumber).join(", "));
}, { adminOnly: true });
reg("listban", "List banned members in this group", async c => {
  const list = settings.groupBans?.[groupKey(c.message.key.remoteJid)] || [];
  return reply(c.sock, c.message, "🚫 BANNED MEMBERS\n" + (list.map((x,i) => (i+1)+". "+normalizeNumber(x)).join("\n") || "No banned members."));
}, { adminOnly: true });
reg("warn", "Issue a warning to a member", async c => {
  const ids = await targetJids(c.sock, c.message, c.args); if (!ids.length) throw new Error("Mention/reply to a member or provide their number.");
  const map = groupMap("groupWarnings"), key = groupKey(c.message.key.remoteJid); map[key] ||= {};
  for (const id of ids) map[key][id] = (map[key][id] || 0) + 1;
  store();
  return reply(c.sock, c.message, "⚠️ Warning issued.\n" + ids.map(id => normalizeNumber(id)+": "+map[key][id]).join("\n"));
}, { adminOnly: true });
reg("unwarn", "Remove one warning from a member", async c => {
  const ids = await targetJids(c.sock, c.message, c.args); if (!ids.length) throw new Error("Mention/reply or provide a number.");
  const map = groupMap("groupWarnings"), key = groupKey(c.message.key.remoteJid); map[key] ||= {};
  for (const id of ids) { map[key][id] = Math.max(0, (map[key][id] || 0)-1); if (!map[key][id]) delete map[key][id]; }
  store(); return reply(c.sock, c.message, "✅ Warning count updated.");
}, { adminOnly: true });
reg("listwarn", "Show warning counts in this group", async c => {
  const list = settings.groupWarnings?.[groupKey(c.message.key.remoteJid)] || {};
  return reply(c.sock, c.message, "⚠️ WARNINGS\n" + (Object.entries(list).map(([id,n])=>normalizeNumber(id)+": "+n).join("\n") || "No warnings."));
}, { adminOnly: true });
reg("resetwarns", "Clear all warnings in this group", async c => {
  groupMap("groupWarnings")[groupKey(c.message.key.remoteJid)] = {}; store();
  return reply(c.sock, c.message, "✅ All group warnings cleared.");
}, { adminOnly: true });

reg("setbadwords","Set this group’s blocked words (comma-separated)",async c=>{const words=c.args.join(" ").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(!words.length)throw new Error("Usage: .setbadwords word1, word2, word3");settings.groupBadWords||={};settings.groupBadWords[groupKey(c.message.key.remoteJid)]=words;store();return reply(c.sock,c.message,"All done! I've saved these blocked words: "+words.join(", ")+" ❤️");},{adminOnly:true});
reg("autolink", "Toggle group invite-link automation: on/off", async c => {
  const v = String(c.args[0]||"").toLowerCase(); if (!["on","off"].includes(v)) throw new Error("Usage: .autolink on/off");
  settings.groupProtection ||= {}; settings.groupProtection[groupKey(c.message.key.remoteJid)] ||= {}; settings.groupProtection[groupKey(c.message.key.remoteJid)].antilink = v === "on"; store();
  return reply(c.sock, c.message, "🔗 Group auto-link setting: "+v.toUpperCase());
}, { adminOnly: true });
reg("mtag", "Mention members in batches", async c => {
  const meta = await metaOf(c.sock,c.message,c.groupMetadata);
  return tag(c.sock,c.message,meta.participants||[],c.args.join(" ") || "📢 Attention everyone");
}, { adminOnly: true });
reg("announce", "Send an announcement and mention all members", async c => {
  const body = c.args.join(" ").trim(); if (!body) throw new Error("Usage: .announce your announcement");
  const meta = await metaOf(c.sock,c.message,c.groupMetadata);
  return tag(c.sock,c.message,meta.participants||[],"📣 ANNOUNCEMENT\n"+body);
}, { adminOnly: true });
reg("open", "Open the group for all members", async c => { await c.sock.groupSettingUpdate(c.message.key.remoteJid,"not_announcement"); return reply(c.sock,c.message,"The group is open now. Everyone can chat! 😊"); }, { adminOnly:true, botAdminOnly:true });
reg("close", "Close the group to members", async c => { await c.sock.groupSettingUpdate(c.message.key.remoteJid,"announcement"); return reply(c.sock,c.message,"The group is closed for members now. ❤️"); }, { adminOnly:true, botAdminOnly:true });
async function scheduleSetting(c, key, open) {
  const value = c.args[0]; if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error("Usage: ."+c.command.name+" HH:MM (24-hour time)");
  const schedules = groupMap("groupSchedules"); schedules[groupKey(c.message.key.remoteJid)] ||= {};
  schedules[groupKey(c.message.key.remoteJid)][key] = value; store();
  return reply(c.sock,c.message,"⏰ "+key+" saved for "+value+". The bot applies it while online.");
}
reg("opentime","Set daily group-open time (HH:MM)",c=>scheduleSetting(c,"open",true),{adminOnly:true});
reg("closetime","Set daily group-close time (HH:MM)",c=>scheduleSetting(c,"close",false),{adminOnly:true});
reg("setgcname","Change the group name",async c=>{const n=c.args.join(" ").trim();if(!n)throw new Error("Usage: .setgcname New group name");await c.sock.groupUpdateSubject(c.message.key.remoteJid,n);return reply(c.sock,c.message,"The group name has been updated. 🥰");},{adminOnly:true,botAdminOnly:true});
reg("setgcdesc","Change the group description",async c=>{const d=c.args.join(" ").trim();if(!d)throw new Error("Usage: .setgcdesc New description");await c.sock.groupUpdateDescription(c.message.key.remoteJid,d);return reply(c.sock,c.message,"The group description has been updated. 🥰");},{adminOnly:true,botAdminOnly:true});
reg("setgcpp","Set group photo from a replied image",async c=>{
 const m=unwrapMessage(c.message.message), q=m.extendedTextMessage?.contextInfo?.quotedMessage;
 const image=q?.imageMessage||m.imageMessage;if(!image)throw new Error("Reply to an image with .setgcpp.");
 const {downloadMediaMessage}=await import("@whiskeysockets/baileys");
 const quoted=q?{key:{remoteJid:c.message.key.remoteJid,participant:m.extendedTextMessage.contextInfo.participant,id:m.extendedTextMessage.contextInfo.stanzaId},message:q}:c.message;
 const buf=await downloadMediaMessage(quoted,"buffer",{},{logger:{info(){},error(){},warn(){},debug(){},trace(){},child(){return this;}}});
 await c.sock.updateProfilePicture(c.message.key.remoteJid,buf);return reply(c.sock,c.message,"The new group picture is set! 😊");
},{adminOnly:true,botAdminOnly:true});
reg("delgcpp","Remove group photo",async c=>{await c.sock.removeProfilePicture(c.message.key.remoteJid);return reply(c.sock,c.message,"The group picture has been removed.");},{adminOnly:true,botAdminOnly:true});
reg("getlink","Get this group's invite link",async c=>{const code=await c.sock.groupInviteCode(c.message.key.remoteJid);return reply(c.sock,c.message,"🔗 https://chat.whatsapp.com/"+code);},{adminOnly:true,botAdminOnly:true});
async function acceptRequests(c, requested = null) {
  const jid = c.message.key.remoteJid;
  const pending = await c.sock.groupRequestParticipantsList(jid);
  if (!pending?.length) return reply(c.sock, c.message, "No pending join requests.");
  const ids = pending.map(p => p.jid || p.id).filter(Boolean).slice(0, requested == null ? undefined : requested);
  if (!ids.length) return reply(c.sock, c.message, "No valid pending requests found.");
  let accepted = 0;
  for (let i = 0; i < ids.length; i += 10) {
    const batch = ids.slice(i, i + 10);
    try {
      const result = await c.sock.groupRequestParticipantsUpdate(jid, batch, "approve");
      accepted += Array.isArray(result) ? result.filter(x => x.status === 200 || x.status === "200").length : batch.length;
    } catch (error) { console.log("Join request approval failed:", error?.message || error); }
  }
  if (accepted) {
    const welcome = "Welcome guys 🤭🥹\\nIf you are among this " + accepted + " please\\nDrop your 👇🫢\\nNAME 🍧📛\\nPICTURE/VIDEO 🥹\\nLOCATION 🥶\\n.... Don't be shy";
    await c.sock.sendMessage(jid, { text: formatKingBotText(welcome) }, { quoted: c.message });
  }
  return reply(c.sock, c.message, "Accepted " + accepted + " join request(s).");
}
reg("acceptall","Accept all pending group join requests and welcome them",c=>acceptRequests(c),{adminOnly:true,botAdminOnly:true});
reg("accept","Accept a number of pending join requests: .accept 16",async c=>{const count=Number(c.args[0]);if(!Number.isInteger(count)||count<1)return reply(c.sock,c.message,"Usage: .accept 16");return acceptRequests(c,count);},{adminOnly:true,botAdminOnly:true});
reg("rejectall","Reject all pending group join requests",async c=>{const pending=await c.sock.groupRequestParticipantsList(c.message.key.remoteJid);if(!pending?.length)return reply(c.sock,c.message,"No pending join requests.");const ids=pending.map(p=>p.jid||p.id).filter(Boolean);await c.sock.groupRequestParticipantsUpdate(c.message.key.remoteJid,ids,"reject");return reply(c.sock,c.message,"✅ Rejected "+ids.length+" request(s).");},{adminOnly:true,botAdminOnly:true});
reg("gcinfo","Show detailed group information",async c=>{const m=await metaOf(c.sock,c.message,c.groupMetadata);const admins=(m.participants||[]).filter(p=>p.admin).length;return reply(c.sock,c.message,"👥 GROUP INFO\n📛 "+m.subject+"\n👤 Members: "+m.participants.length+"\n👑 Admins: "+admins+"\n🆔 "+m.id+"\n📝 "+(m.desc||"No description"));});
reg("mention","Mention a specific member",async c=>{const ids=await targetJids(c.sock,c.message,c.args);if(!ids.length)throw new Error("Mention/reply to a member or provide a number.");const body=c.args.filter(x=>!/^\+?\d{7,}$/.test(x)).join(" ")||"Hello";return c.sock.sendMessage(c.message.key.remoteJid,{text:body+" "+ids.map(normalizeNumber).map(n=>"@"+n).join(" "),mentions:ids},{quoted:c.message});});
reg("grouptag","Tag all members with a message",async c=>{const m=await metaOf(c.sock,c.message,c.groupMetadata);return tag(c.sock,c.message,m.participants||[],c.args.join(" ")||"📢 Group notice");},{adminOnly:true});
reg("groupid","Show the current group JID",async c=>reply(c.sock,c.message,"🆔 Group ID: "+c.message.key.remoteJid));
reg("listmembers","List group members",async c=>{const m=await metaOf(c.sock,c.message,c.groupMetadata);const ps=(m.participants||[]).slice(0,150);return c.sock.sendMessage(c.message.key.remoteJid,{text:"👥 MEMBERS ("+m.participants.length+")\n"+ps.map((p,i)=>(i+1)+". @"+normalizeNumber(p.id)).join("\n"),mentions:ps.map(p=>p.id)},{quoted:c.message});});
reg("pin","Pin the replied message",async c=>{const ci=ctx(c.message);const id=ci?.stanzaId;if(!id)throw new Error("Reply to the message you want to pin, then use .pin.");const participant=ci.participant||c.message.key.participant;await c.sock.sendMessage(c.message.key.remoteJid,{pin:{type:1,time:86400,key:{remoteJid:c.message.key.remoteJid,id,participant,fromMe:false}}},{quoted:c.message});return reply(c.sock,c.message,"📌 Pin request sent.");},{adminOnly:true});
reg("unpin","Unpin the replied message",async c=>{const ci=ctx(c.message);const id=ci?.stanzaId;if(!id)throw new Error("Reply to the pinned message, then use .unpin.");await c.sock.sendMessage(c.message.key.remoteJid,{pin:{type:0,time:0,key:{remoteJid:c.message.key.remoteJid,id,participant:ci.participant||c.message.key.participant,fromMe:false}}},{quoted:c.message});return reply(c.sock,c.message,"📌 Unpin request sent.");},{adminOnly:true});
reg("poll","Create a group poll: .poll Question | Option 1 | Option 2",async c=>{const parts=c.args.join(" ").split("|").map(x=>x.trim()).filter(Boolean);if(parts.length<3)throw new Error("Usage: .poll Question | Option 1 | Option 2 (up to 12 options)");if(parts.length>13)throw new Error("A poll supports at most 12 options.");return c.sock.sendMessage(c.message.key.remoteJid,{poll:{name:parts[0],values:parts.slice(1),selectableCount:1}},{quoted:c.message});});
reg("creategc","Create a WhatsApp group with invited participants",async c=>{const parts=c.args.join(" ").split("|").map(x=>x.trim());const name=parts.shift();if(!name||!parts.length)throw new Error("Usage: .creategc Group name | 234XXXXXXXXX | 234YYYYYYYYY");const ids=parts.flatMap(x=>x.split(/[ ,]+/)).map(normalizeNumber).filter(n=>n.length>=7).map(jidNum);if(!ids.length)throw new Error("Add at least one valid participant number after |.");const created=await c.sock.groupCreate(name,ids);return reply(c.sock,c.message,"✅ Group created: "+(created.subject||name)+"\nID: "+created.id+"\nInvited: "+ids.length+" participant(s).");});
reg("left","Leave the current group",async c=>{await c.sock.groupLeave(c.message.key.remoteJid);},{adminOnly:true});
reg("find","Search current group members by name or number",async c=>{const q=c.args.join(" ").trim().toLowerCase();if(!q)throw new Error("Usage: .find name or number");const m=await metaOf(c.sock,c.message,c.groupMetadata);const hits=(m.participants||[]).filter(p=>normalizeNumber(p.id).includes(q)||String(p.notify||p.name||"").toLowerCase().includes(q));return reply(c.sock,c.message,"🔎 MATCHES ("+hits.length+")\n"+hits.slice(0,50).map(p=>(p.notify||normalizeNumber(p.id))+" — "+normalizeNumber(p.id)).join("\n"))});
reg("findfriends","Find group members by name or number",async c=>{const q=c.args.join(" ").trim().toLowerCase();if(!q)throw new Error("Usage: .findfriends name or number");const m=await metaOf(c.sock,c.message,c.groupMetadata);const hits=(m.participants||[]).filter(p=>normalizeNumber(p.id).includes(q)||String(p.notify||p.name||"").toLowerCase().includes(q));return reply(c.sock,c.message,"🤝 FRIENDS FOUND ("+hits.length+")\n"+hits.slice(0,50).map(p=>(p.notify||normalizeNumber(p.id))+" — "+normalizeNumber(p.id)).join("\n"))});
reg("listactive","List group members whose online presence WhatsApp has shared",async c=>{const m=await metaOf(c.sock,c.message,c.groupMetadata);const live=getGroupPresence(c.message.key.remoteJid);const active=(m.participants||[]).filter(p=>["available","composing","recording"].includes(live.get(p.id)));return reply(c.sock,c.message,"🟢 RECENTLY ACTIVE ("+active.length+")\n"+(active.map(p=>normalizeNumber(p.id)+" — "+live.get(p.id)).join("\n")||"No live presence data has been shared by WhatsApp yet."));});
reg("mute-gc","Mute the group (admins only)",async c=>{await c.sock.groupSettingUpdate(c.message.key.remoteJid,"announcement");return reply(c.sock,c.message,"🔇 Group muted for members.");},{adminOnly:true,botAdminOnly:true});
reg("unmute-gc","Unmute the group",async c=>{await c.sock.groupSettingUpdate(c.message.key.remoteJid,"not_announcement");return reply(c.sock,c.message,"🔊 Group unmuted.");},{adminOnly:true,botAdminOnly:true});
reg("announcement","Send an admin announcement",async c=>{const body=c.args.join(" ").trim();if(!body)throw new Error("Usage: .announcement your message");await c.sock.groupSettingUpdate(c.message.key.remoteJid,"announcement");return reply(c.sock,c.message,"📣 Group switched to announcement-only mode.\n"+body);},{adminOnly:true,botAdminOnly:true});
reg("report","Report a group member to the group admins",async c=>{const ids=await targetJids(c.sock,c.message,c.args);if(!ids.length)throw new Error("Mention/reply to the member you want to report.");const m=await metaOf(c.sock,c.message,c.groupMetadata);const admins=(m.participants||[]).filter(p=>p.admin).map(p=>p.id);const reason=c.args.filter(x=>!/^\+?\d{7,}$/.test(x)).join(" ")||"No reason supplied";return c.sock.sendMessage(c.message.key.remoteJid,{text:"🚩 MEMBER REPORT\nReported: "+ids.map(normalizeNumber).join(", ")+"\nReason: "+reason+"\nAdmins: "+admins.map(x=>"@"+normalizeNumber(x)).join(" "),mentions:[...ids,...admins]},{quoted:c.message});});
reg("event","Create a simple group event notice: .event title | date/time | details",async c=>{const p=c.args.join(" ").split("|").map(x=>x.trim());if(!p[0]||!p[1])throw new Error("Usage: .event Title | Date/time | Details");settings.groupEvents||={};settings.groupEvents[groupKey(c.message.key.remoteJid)]={title:p[0],when:p[1],details:p.slice(2).join(" | "),createdAt:Date.now()};store();return reply(c.sock,c.message,"📅 EVENT SAVED\n"+p[0]+"\n🕒 "+p[1]+"\n"+(p.slice(2).join(" | ")||"No extra details"));},{adminOnly:true});
reg("eventinfo","Show the saved group event",async c=>{const e=settings.groupEvents?.[groupKey(c.message.key.remoteJid)];return reply(c.sock,c.message,e?"📅 "+e.title+"\n🕒 "+e.when+"\n"+(e.details||""):"No group event has been saved.");});
reg("contact","Share the bot owner's contact number",async c=>reply(c.sock,c.message,"📞 Bot owner contact: "+(settings.ownerNumber||"Not configured")));
