import { registerCommand, getCommands, renameCommand } from "../lib/command.js";
import { config } from "../config.js";
import { settings, saveSettings } from "../lib/database.js";
import { getSender, normalizeNumber } from "../lib/message.js";
import { saveQuotedImage } from "../lib/custom-image.js";

const started=Date.now();
const reg=(name,description,handler,aliases=[])=>registerCommand({name,aliases,category:"owner",description,ownerOnly:true},handler);
const jidOf=(n)=>String(n||"").replace(/[^0-9]/g,"")+"@s.whatsapp.net";
const say=(sock,jid,text,quoted)=>sock.sendMessage(jid,{text:String(text??"")+"\n\n╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 〕━━╮\n┃ ⚔️ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 🦁\n╰━━━━━━━━━━━━━━╯"},{quoted});
const store=(key,value)=>{settings[key]=value;saveSettings(settings);};
function quotedInfo(message){
 const m=message.message||{};
 const c=m.extendedTextMessage?.contextInfo||m.imageMessage?.contextInfo||m.videoMessage?.contextInfo||m.documentMessage?.contextInfo;
 return c?.quotedMessage?{key:{remoteJid:message.key.remoteJid,participant:c.participant,fromMe:false,id:c.stanzaId},message:c.quotedMessage}:null;
}
function formatTime(ms){
 const s=Math.floor(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),sec=s%60;
 return [d+"d",h+"h",m+"m",sec+"s"].join(" ");
}
reg("support","Show support contact",async({sock,message})=>say(sock,message.key.remoteJid,"♛ King Bot support\nContact the bot owner: wa.me/"+config.OWNER_NUMBER,message));
reg("feedback","Send feedback to the owner",async({sock,message,args})=>{
 const body=args.join(" ").trim(); if(!body) throw new Error("Usage: .feedback your message");
 await sock.sendMessage(jidOf(config.OWNER_NUMBER),{text:"📩 BOT FEEDBACK\nFrom: "+message.key.remoteJid+"\n\n"+body});
 return say(sock,message.key.remoteJid,"✅ Feedback sent to the owner.",message);
});
reg("command","Rename any bot command; the old name stops working",async({sock,message,args})=>{
 const oldName=String(args[0]||"").replace(/^\./,"").trim().toLowerCase();
 const newName=String(args[1]||"").replace(/^\./,"").trim().toLowerCase();
 if(!oldName||!newName) throw new Error("Usage: .command oldname newname\nExample: .command alive Hey");
 const result=renameCommand(oldName,newName);
 return say(sock,message.key.remoteJid,"👑 COMMAND RENAMED\n\n✅ Old command: ."+result.oldName+" (disabled)\n✨ New command: ."+result.newName+"\n\nThe new name is saved permanently, including after Railway restarts.",message);
});
reg("setalive","Change the alive message",async({sock,message,args})=>{const v=args.join(" ").trim();if(!v)throw new Error("Usage: .setalive your message");store("aliveText",v);return say(sock,message.key.remoteJid,"✅ Alive message updated.",message);});

reg("setaliveimage","Set the image displayed by .alive",async({sock,message,args})=>{
 const input=args.join(" ").trim();
 if(!input){
  const saved=await saveQuotedImage(message,"alive-image");
  store("aliveImage",saved);
  return say(sock,message.key.remoteJid,"✅ Alive image saved from the replied picture. It will appear whenever you use .alive.",message);
 }
 let imageUrl;
 try {
  const parsed=new URL(input);
  if(!["http:","https:"].includes(parsed.protocol)) throw new Error("Only HTTP and HTTPS links are supported.");
  if(parsed.hostname==="ibb.co"||parsed.hostname.endsWith(".ibb.co")){
   const page=await fetch(parsed.href,{headers:{"user-agent":"Mozilla/5.0 KingBot/3.0"},signal:AbortSignal.timeout(15000)});
   if(!page.ok) throw new Error("ImgBB page could not be opened (HTTP "+page.status+").");
   const html=await page.text();
   const match=html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)||html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
   if(!match?.[1]) throw new Error("Could not find a public direct image on that ImgBB page.");
   imageUrl=new URL(match[1].replace(/&amp;/g,"&"),parsed.href).href;
  } else imageUrl=parsed.href;
  const check=await fetch(imageUrl,{headers:{range:"bytes=0-0","user-agent":"Mozilla/5.0 KingBot/3.0"},signal:AbortSignal.timeout(15000)});
  const type=check.headers.get("content-type")||"";
  if(!check.ok||!type.toLowerCase().startsWith("image/")) throw new Error("The link does not return an image file.");
 } catch(error){throw new Error("Couldn't set alive image: "+(error?.message||"Check the link."));}
 store("aliveImage",imageUrl);
 return say(sock,message.key.remoteJid,"✅ Alive image saved! It will appear whenever you use .alive.",message);
});
reg("delaliveimage","Remove the image displayed by .alive",async({sock,message})=>{
 store("aliveImage","");
 return say(sock,message.key.remoteJid,"🗑️ Alive image removed. .alive will now send text only.",message);
});
reg("setsudo","Add a sudo user",async({sock,message,args})=>{
 const c=message.message?.extendedTextMessage?.contextInfo; const num=normalizeNumber(c?.mentionedJid?.[0]||args[0]||"");
 if(!num)throw new Error("Mention a user or provide a phone number.");
 const list=settings.sudo||[]; if(!list.includes(num))list.push(num);store("sudo",list);return say(sock,message.key.remoteJid,"✅ Added "+num+" as sudo.",message);
});
reg("delsudo","Remove a sudo user",async({sock,message,args})=>{
 const c=message.message?.extendedTextMessage?.contextInfo;const num=normalizeNumber(c?.mentionedJid?.[0]||args[0]||"");if(!num)throw new Error("Mention or provide a sudo number.");
 store("sudo",(settings.sudo||[]).filter(x=>x!==num));return say(sock,message.key.remoteJid,"✅ Removed "+num+" from sudo.",message);
});
reg("listsudo","List sudo users",async({sock,message})=>say(sock,message.key.remoteJid,"♛ SUDO USERS\n"+((settings.sudo||[]).map((n,i)=>(i+1)+". "+n).join("\n")||"No sudo users."),message));
reg("listblocked","List blocked contacts",async({sock,message})=>{
 const rows=await sock.fetchBlocklist();return say(sock,message.key.remoteJid,"🚫 BLOCKED CONTACTS\n"+(rows||[]).map((x,i)=>(i+1)+". "+x).join("\n")||"No blocked contacts.",message);
});
reg("setpp","Set bot profile picture from replied image",async({sock,message})=>{
 const q=quotedInfo(message);const m=q?.message||message.message;const img=m.imageMessage;
 if(!img)throw new Error("Reply to an image with .setpp.");
 const {downloadMediaMessage}=await import("@whiskeysockets/baileys");
 const target=q||message;const buffer=await downloadMediaMessage(target,"buffer",{},{logger:{info(){},error(){},warn(){},debug(){},trace(){},child(){return this;}}});
 await sock.updateProfilePicture(sock.user.id,buffer);return say(sock,message.key.remoteJid,"✅ Bot profile picture updated.",message);
});
reg("delpp","Remove bot profile picture",async({sock,message})=>{await sock.removeProfilePicture(sock.user.id);return say(sock,message.key.remoteJid,"✅ Bot profile picture removed.",message);});
reg("setppname","Change bot WhatsApp display name",async({sock,message,args})=>{const n=args.join(" ").trim();if(!n)throw new Error("Usage: .setppname King Bot 🦁");await sock.updateProfileName(n);return say(sock,message.key.remoteJid,"✅ Bot name updated.",message);});
reg("getpp","Get profile picture URL for this chat/user",async({sock,message})=>{const jid=message.message?.extendedTextMessage?.contextInfo?.participant||message.key.remoteJid;const url=await sock.profilePictureUrl(jid,"image").catch(()=>null);if(!url)throw new Error("No profile picture is available.");return sock.sendMessage(message.key.remoteJid,{image:{url},caption:"🖼️ 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 𝐏𝐈𝐂𝐓𝐔𝐑𝐄\n\n╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 〕━━╮\n┃ ⚔️ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 🦁\n╰━━━━━━━━━━━━━━╯"},{quoted:message});});
reg("getname","Show the sender's WhatsApp name",async({sock,message})=>{const name=message.pushName||"Name not available";return say(sock,message.key.remoteJid,"👤 WhatsApp name: "+name,message);});
reg("pinchat","Pin this chat",async({sock,message})=>{await sock.chatModify({pin:true},message.key.remoteJid);return say(sock,message.key.remoteJid,"📌 Chat pinned (if supported by this WhatsApp session).",message);});
reg("unpinchat","Unpin this chat",async({sock,message})=>{await sock.chatModify({pin:false},message.key.remoteJid);return say(sock,message.key.remoteJid,"📌 Chat unpinned (if supported by this WhatsApp session).",message);});
reg("join","Join a WhatsApp group invite link",async({sock,message,text})=>{const code=String(text||"").match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/)?.[1];if(!code)throw new Error("Usage: .join https://chat.whatsapp.com/INVITECODE");const result=await sock.groupAcceptInvite(code);return say(sock,message.key.remoteJid,"✅ Joined group: "+result,message);});
reg("joinch","Join a WhatsApp channel invite link",async({sock,message,text})=>{const code=String(text||"").match(/(?:whatsapp\.com\/channel\/|wa\.me\/channel\/)([A-Za-z0-9]+)/)?.[1];if(!code)throw new Error("Usage: .joinch channel invite link");if(!sock.newsletterAcceptInvite)throw new Error("This Baileys version does not expose channel invite joining.");const result=await sock.newsletterAcceptInvite(code);return say(sock,message.key.remoteJid,"✅ Channel joined: "+JSON.stringify(result),message);});
reg("leave","Leave the current group",async({sock,message,isGroup})=>{if(!isGroup)throw new Error("Use .leave inside a group.");await sock.groupLeave(message.key.remoteJid);return say(sock,message.key.remoteJid,"👋 Left the group.",message);});
reg("broadcast2","Send text to a specific number",async({sock,message,args,text})=>{
 const n=normalizeNumber(args[0]||"");const body=args.slice(1).join(" ").trim();if(!n||!body)throw new Error("Usage: .broadcast2 234XXXXXXXXX message");
 await sock.sendMessage(jidOf(n),{text:body});return say(sock,message.key.remoteJid,"✅ Message sent to "+n,message);
});
reg("save","Save replied media to the bot's own chat",async({sock,message})=>{
 const q=quotedInfo(message);if(!q)throw new Error("Reply to a media/message with .save.");
 await sock.sendMessage(sock.user.id,q.message);return say(sock,message.key.remoteJid,"✅ Sent the replied message to the bot's saved chat.",message);
});
reg("sendgclink","Send current group invite link to a number",async({sock,message,args,isGroup})=>{
 if(!isGroup)throw new Error("Use this command in a group.");
 const n=normalizeNumber(args[0]||"");if(!n)throw new Error("Usage: .sendgclink 234XXXXXXXXX");
 const code=await sock.groupInviteCode(message.key.remoteJid);await sock.sendMessage(jidOf(n),{text:"Group invite: https://chat.whatsapp.com/"+code});
 return say(sock,message.key.remoteJid,"✅ Group link sent to "+n,message);
});
reg("reactch","React to a replied message with an emoji",async({sock,message,args})=>{
 const q=quotedInfo(message);const emoji=args[0];if(!q||!emoji)throw new Error("Reply to a message with .reactch ❤️");
 return sock.sendMessage(message.key.remoteJid,{react:{text:emoji,key:q.key}});
});
reg("idch","Show current chat/channel ID",async({sock,message})=>say(sock,message.key.remoteJid,"🆔 Chat ID: "+message.key.remoteJid,message));
reg("checkidch","Check a WhatsApp channel invite/link",async({sock,message,args})=>{
 const id=args.join(" ").trim();if(!id)throw new Error("Usage: .checkidch channel ID or invite link");
 if(!sock.newsletterMetadata)throw new Error("Channel metadata lookup is unavailable in this Baileys version.");
 const code=id.match(/([A-Za-z0-9_-]{15,})/)?.[1]||id;const data=await sock.newsletterMetadata("invite",code);return say(sock,message.key.remoteJid,JSON.stringify(data,null,2),message);
});
for(const [name,key,desc] of [["autoviewstatus","autoViewStatus","Toggle automatic status viewing"],["alwaysonline","alwaysOnline","Toggle always-online presence"],["autoreact","autoReactMsg","Toggle automatic message reactions"],["anticall","antiCall","Toggle incoming-call rejection"]]){
 if (!getCommands().some(command => command.name === name)) reg(name,desc,async({sock,message,args})=>{
  const v=String(args[0]||"").toLowerCase();if(!["on","off"].includes(v))throw new Error("Usage: ."+name+" on/off");
  store(key,v==="on");if(name==="alwaysonline")await sock.sendPresenceUpdate(v==="on"?"available":"unavailable").catch(()=>{});return say(sock,message.key.remoteJid,"✅ "+name+" "+v.toUpperCase(),message);
 });
}
reg("listgc","List groups the bot belongs to",async({sock,message})=>{
 const groups=await sock.groupFetchAllParticipating();const rows=Object.values(groups);return say(sock,message.key.remoteJid,"👥 GROUPS ("+rows.length+")\n"+rows.map((g,i)=>(i+1)+". "+g.subject+" — "+g.id).join("\n"),message);
});
reg("totalcmd","Count registered commands",async({sock,message})=>say(sock,message.key.remoteJid,"⚙️ Registered commands: "+getCommands().length,message));
reg("totalmembers","Count all members across bot groups",async({sock,message})=>{
 const groups=await sock.groupFetchAllParticipating();const total=Object.values(groups).reduce((n,g)=>n+(g.participants?.length||0),0);return say(sock,message.key.remoteJid,"👥 Groups: "+Object.keys(groups).length+"\nTotal group memberships: "+total,message);
});
reg("membercount","Count members in current group",async({sock,message,isGroup,groupMetadata})=>{
 if(!isGroup)throw new Error("Use .membercount inside a group.");const meta=groupMetadata||await sock.groupMetadata(message.key.remoteJid);return say(sock,message.key.remoteJid,"👥 "+meta.subject+": "+meta.participants.length+" members",message);
});
reg("mblock","Block a number from messaging the bot",async({sock,message,args})=>{
 const n=normalizeNumber(args[0]||message.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]||"");
 if(!n)throw new Error("Usage: .mblock 234XXXXXXXXX");
 await sock.updateBlockStatus(jidOf(n),"block");
 return say(sock,message.key.remoteJid,"🚫 Message access blocked for "+n,message);
});
reg("mbsearch","Search the bot's known group member list",async({sock,message,args})=>{
 const q=args.join(" ").trim().toLowerCase();if(!q)throw new Error("Usage: .mbsearch name or number");
 const groups=await sock.groupFetchAllParticipating();const hits=[];
 for(const g of Object.values(groups))for(const p of g.participants||[]){const n=normalizeNumber(p.id);if(n.includes(q)||String(p.notify||"").toLowerCase().includes(q))hits.push(g.subject+": "+(p.notify||n)+" ("+n+")");}
 return say(sock,message.key.remoteJid,"🔎 Matches: "+hits.length+"\n"+hits.slice(0,50).join("\n"),message);
});
