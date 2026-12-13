import { registerCommand } from "../lib/command.js";
import { downloadContentFromMessage } from "@whiskeysockets/baileys";
import { execFile } from "child_process";
import { promisify } from "util";
import { writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
const run=promisify(execFile);
const frame=s=>"╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 🎹 〕━━╮\n"+s+"\n\n♜ 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 🦁\n╰━━━━━━━━━━━━━━━━━━╯";
const effects={bass:"-af bass=g=10",blown:"-af acrusher=bits=8:mix=0.6",deep:"-af asetrate=44100*0.82,aresample=44100",robot:"-af afftfilt=real='hypot(re,im)':imag='0'",tiny:"-af asetrate=44100*1.35,aresample=44100",chipmunk:"-af asetrate=44100*1.5,aresample=44100",slowed:"-af atempo=0.75",reverb:"-af aecho=0.8:0.88:60:0.4",nightcore:"-af atempo=1.15,asetrate=44100*1.12,aresample=44100",earrape:"-af volume=4",echo:"-af aecho=0.8:0.9:400:0.35",underwater:"-af lowpass=f=500,highpass=f=80",telephone:"-af bandpass=f=1500:width_type=h:width=900",reverse:"-af areverse",vaporwave:"-af atempo=0.8,asetrate=44100*0.85,aresample=44100"};
function audio(message){const m=message.message||{};return m.audioMessage||m.extendedTextMessage?.contextInfo?.quotedMessage?.audioMessage||m.imageMessage&&m.imageMessage.audioMessage||m.videoMessage&&m.videoMessage.audioMessage;}
async function reg(name,args){registerCommand({name,aliases:[],category:"audio",description:"Apply audio effect to a replied audio/voice note"},async({sock,message})=>{const m=message.message?.extendedTextMessage?.contextInfo?.quotedMessage;if(!m?.audioMessage&&!m?.videoMessage)throw new Error("Reply to an audio or voice note with ."+name);const am=m.audioMessage||m.videoMessage;const stream=await downloadContentFromMessage(am,m.audioMessage?"audio":"video");let buf=Buffer.alloc(0);for await(const c of stream)buf=Buffer.concat([buf,c]);const dir=tmpdir(),src=join(dir,"king-audio-"+Date.now()+".bin"),dst=src+".mp3";try{await writeFile(src,buf);await run("ffmpeg",["-y","-i",src,...args.split(" "),"-vn","-codec:a","libmp3lame","-q:a","3",dst]);const out=await readFile(dst);return sock.sendMessage(message.key.remoteJid,{audio:out,mimetype:"audio/mpeg",fileName:"king-"+name+".mp3"},{quoted:message});}catch(e){throw new Error("Audio effect failed. Ensure ffmpeg is installed on the bot host. "+e.message);}finally{await unlink(src).catch(()=>{});await unlink(dst).catch(()=>{});}});}
for(const [n,a] of Object.entries(effects))await reg(n,a);
