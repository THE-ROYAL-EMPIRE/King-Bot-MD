import { registerCommand, getCommands } from "../lib/command.js";
import { reply } from "../lib/message.js";
import { spawn } from "node:child_process";
import ffmpegPath from "ffmpeg-static";
import youtubeDl from "youtube-dl-exec";
import yts from "yt-search";

const has=n=>getCommands().some(c=>c.name===n||c.aliases?.includes(n));
function reg(name,desc,fn,aliases=[]){if(!has(name)&&!aliases.some(has))registerCommand({name,aliases,category:"search",description:desc},fn);}
const frame=s=>"╭━━〔 ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 〕━━╮\n"+String(s)+"\n\n      🥀 ♜ 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 🦁\n╰━━━━━━━━━━━━━━╯";
const clean=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g," ").trim();
async function get(url,opts={}){const r=await fetch(url,{...opts,headers:{"user-agent":"KingBot/3.0 (WhatsApp assistant)",...(opts.headers||{})},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error("Service returned HTTP "+r.status);return r;}
async function json(url){return get(url).then(r=>r.json());}
function q(s){return encodeURIComponent(String(s||"").trim());}
async function send(sock,message,text){return sock.sendMessage(message.key.remoteJid,{text:frame(text)},{quoted:message});}
function need(text,usage){if(!String(text||"").trim())throw new Error("Usage: "+usage);return String(text).trim();}
async function wiki(query){const d=await json("https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch="+q(query)+"&gsrlimit=5&prop=extracts|info&exintro=1&explaintext=1&inprop=url&format=json&origin=*");return Object.values(d.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0));}
reg("google","Search the web",async({sock,message,text})=>{const s=need(text,".google your search");const d=await json("https://api.duckduckgo.com/?q="+q(s)+"&format=json&no_html=1&skip_disambig=1");let lines=[];if(d.AbstractText)lines.push(d.Heading+"\n"+d.AbstractText+"\n"+d.AbstractURL);for(const x of (d.RelatedTopics||[]).slice(0,5)){if(x.Text)lines.push(x.Text+"\n"+(x.FirstURL||""));}if(!lines.length){const pages=await wiki(s);lines=pages.slice(0,5).map(x=>x.title+"\n"+clean(x.extract).slice(0,350)+"\nhttps://en.wikipedia.org/?curid="+x.pageid);}return send(sock,message,"🔎 WEB SEARCH: "+s+"\n\n"+(lines.join("\n\n")||"No useful results found.")+"\n\nMore: https://www.google.com/search?q="+q(s));},["gsearch"]);
reg("wiki","Search Wikipedia",async({sock,message,text})=>{const s=need(text,".wiki topic"),pages=await wiki(s);return send(sock,message,pages.slice(0,5).map(x=>"📚 "+x.title+"\n"+clean(x.extract).slice(0,650)+"\nhttps://en.wikipedia.org/?curid="+x.pageid).join("\n\n")||"No Wikipedia results.");},["wikipedia"]);
reg("npmsearch","Search npm packages",async({sock,message,text})=>{const s=need(text,".npmsearch package"),d=await json("https://registry.npmjs.org/-/v1/search?text="+q(s)+"&size=8");return send(sock,message,"📦 NPM RESULTS\n\n"+d.objects.map((o,i)=>(i+1)+". "+o.package.name+"@"+o.package.version+"\n"+(o.package.description||"No description")+"\n"+o.package.links.npm).join("\n\n"));},["npmstalk"]);
reg("dictionary","Define a word",async({sock,message,text})=>{const w=need(text,".dictionary word").split(/\s/)[0],d=await json("https://api.dictionaryapi.dev/api/v2/entries/en/"+q(w));const e=d[0];return send(sock,message,"📖 "+e.word+"  / "+(e.phonetic||"") +"\n\n"+(e.meanings||[]).slice(0,4).map(m=>m.partOfSpeech+":\n"+m.definitions.slice(0,3).map(x=>"• "+x.definition+(x.example?"\n  Example: "+x.example:"")).join("\n")).join("\n\n"));},["define"]);
reg("moviesearch","Search movie and TV titles",async({sock,message,text})=>{const s=need(text,".moviesearch title"),key=process.env.OMDB_API_KEY;if(key){const d=await json("https://www.omdbapi.com/?apikey="+q(key)+"&s="+q(s));if(d.Search?.length)return send(sock,message,"🎬 MOVIE SEARCH\n"+d.Search.slice(0,6).map(x=>x.Title+" ("+x.Year+") • "+x.Type+"\nhttps://www.imdb.com/title/"+x.imdbID+"/").join("\n\n"));}const pages=await wiki(s+" film");return send(sock,message,"🎬 TITLE SEARCH\n\n"+pages.slice(0,5).map(x=>x.title+"\n"+clean(x.extract).slice(0,280)+"\nhttps://en.wikipedia.org/?curid="+x.pageid).join("\n\n")||"No title found.");},["movieinfo","imdb","moviedb"]);
reg("recipe","Find recipes",async({sock,message,text})=>{const s=need(text,".recipe dish"),d=await json("https://www.themealdb.com/api/json/v1/1/search.php?s="+q(s));return send(sock,message,(d.meals||[]).slice(0,4).map(m=>"🍲 "+m.strMeal+" ("+m.strArea+")\nCategory: "+m.strCategory+"\n"+m.strInstructions.slice(0,450)+"\n"+m.strYoutube+"\n"+m.strMealThumb).join("\n\n")||"No recipe found.");});
reg("weather","Current weather and forecast",async({sock,message,text})=>{const s=need(text,".weather city"),g=await json("https://geocoding-api.open-meteo.com/v1/search?name="+q(s)+"&count=1&language=en&format=json");const p=g.results?.[0];if(!p)throw new Error("City not found.");const d=await json("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude+"&longitude="+p.longitude+"&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto");const c=d.current;return send(sock,message,"🌤️ WEATHER — "+p.name+", "+(p.country||"") +"\nTemperature: "+c.temperature_2m+"°C (feels "+c.apparent_temperature+"°C)\nHumidity: "+c.relative_humidity_2m+"%\nWind: "+c.wind_speed_10m+" km/h\nRain now: "+c.precipitation+" mm\nToday: "+d.daily.temperature_2m_min[0]+"–"+d.daily.temperature_2m_max[0]+"°C\nRain chance: "+d.daily.precipitation_probability_max[0]+"%\nUpdated: "+c.time);},["wth","wx"]);
reg("myip","Show the bot server's public IP",async({sock,message})=>{const d=await json("https://api.ipify.org?format=json");return send(sock,message,"🌐 King Bot server public IP: "+d.ip+"\nThis is the bot host IP, not necessarily your phone's IP.");});
reg("ipinfo","Look up a public IP address",async({sock,message,text})=>{const ip=need(text,".ipinfo public-IP"),d=await json("http://ip-api.com/json/"+q(ip)+"?fields=status,message,query,country,regionName,city,isp,org,as,timezone");if(d.status!=="success")throw new Error(d.message||"IP lookup failed.");return send(sock,message,"🌍 IP INTELLIGENCE\nIP: "+d.query+"\nLocation: "+[d.city,d.regionName,d.country].filter(Boolean).join(", ")+"\nISP: "+d.isp+"\nOrganisation: "+d.org+"\nASN: "+d.as+"\nTimezone: "+d.timezone+"\n\nIP geolocation is approximate.");},["track-ip"]);
reg("bible","Search Bible verse (e.g. John 3:16)",async({sock,message,text})=>{const s=need(text,".bible John 3:16"),d=await json("https://bible-api.com/"+q(s));return send(sock,message,"✝️ "+d.reference+"\n\n"+d.text+"\n\nTranslation: "+d.translation_name);});
reg("quran","Search Quran surah and ayah (e.g. 2:255)",async({sock,message,text})=>{const s=need(text,".quran 2:255"),d=await json("https://api.alquran.cloud/v1/ayah/"+q(s)+"/en.sahih");if(d.code!==200)throw new Error("Verse not found. Use surah:ayah, e.g. 2:255");return send(sock,message,"☪️ "+d.data.surah.englishName+" "+d.data.numberInSurah+"\n\n"+d.data.text);});
reg("element","Periodic table element lookup",async({sock,message,text})=>{const s=need(text,".element iron"),d=await json("https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/"+q(s)+"/property/IUPACName,MolecularFormula,MolecularWeight/JSON");const p=d.PropertyTable.Properties[0];return send(sock,message,"⚛️ "+s+"\nIUPAC: "+p.IUPACName+"\nFormula: "+p.MolecularFormula+"\nMolecular weight: "+p.MolecularWeight);});
reg("horoscope","Daily horoscope",async({sock,message,text})=>{const sign=need(text,".horoscope aries").toLowerCase(),allowed=["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];if(!allowed.includes(sign))throw new Error("Choose a zodiac sign: "+allowed.join(", "));const d=await json("https://horoscope-app-api.vercel.app/api/v1/get-horoscope/daily?sign="+sign+"&day=TODAY");return send(sock,message,"♈ "+sign.toUpperCase()+" — DAILY\n"+(d.data?. horoscope_data||"No reading available right now.")+"\n\nFor fun and reflection only.");});
reg("inspiration","Get an inspiring quote",async({sock,message})=>{const d=await json("https://zenquotes.io/api/random");return send(sock,message,"✨ DAILY INSPIRATION\n“"+d[0].q+"”\n— "+d[0].a);});
reg("nasaphoto","NASA Astronomy Picture of the Day",async({sock,message})=>{const d=await json("https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY");if(d.media_type==="image")return sock.sendMessage(message.key.remoteJid,{image:{url:d.url},caption:frame("🚀 "+d.title+"\n\n"+d.explanation.slice(0,700)+"\n\nNASA APOD")},{quoted:message});return send(sock,message,"🚀 "+d.title+"\n"+d.explanation.slice(0,900)+"\n"+d.url);},["apod"]);
reg("news","Search recent news headlines",async({sock,message,text})=>{const s=need(text,".news topic"),d=await json("https://api.gdeltproject.org/api/v2/doc/doc?query="+q(s)+"&mode=ArtList&maxrecords=7&format=json&sort=HybridRel");return send(sock,message,"📰 NEWS — "+s+"\n\n"+(d.articles||[]).map((a,i)=>(i+1)+". "+a.title+"\n"+a.domain+" • "+a.seendate+"\n"+a.url).join("\n\n")||"No current headlines found.");});
reg("randomfact","Get a random fact",async({sock,message})=>{const d=await json("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en");return send(sock,message,"🧠 RANDOM FACT\n"+d.text);},["rfact","mfact"]);
reg("numberfact","Get a number fact",async({sock,message,text})=>{const n=need(text,".numberfact 42");const d=await get("http://numbersapi.com/"+q(n)+"/trivia");return send(sock,message,"🔢 NUMBER FACT\n"+await d.text());});
reg("asteroid","NASA near-Earth asteroid information",async({sock,message})=>{const d=await json("https://api.nasa.gov/neo/rest/v1/feed?api_key=DEMO_KEY");const all=Object.values(d.near_earth_objects||{}).flat().slice(0,6);return send(sock,message,"☄️ NEAR-EARTH OBJECTS\n"+all.map(a=>a.name+" — "+a.close_approach_data?.[0]?.close_approach_date+" • "+(a.is_potentially_hazardous_asteroid?"Potentially hazardous":"No hazard flag")).join("\n"));});
async function toWhatsAppAudio(input) {
  if (!ffmpegPath) throw new Error("FFmpeg is unavailable on this host.");
  return new Promise((resolve, reject) => {
    const ff = spawn(ffmpegPath, ["-hide_banner","-loglevel","error","-i","pipe:0","-vn","-c:a","libopus","-b:a","96k","-vbr","on","-f","ogg","pipe:1"]);
    const chunks = [];
    let error = "";
    let size = 0;
    ff.stdout.on("data", chunk => {
      size += chunk.length;
      if (size > 25 * 1024 * 1024) ff.kill("SIGKILL");
      else chunks.push(chunk);
    });
    ff.stderr.on("data", chunk => { error += chunk.toString(); });
    ff.on("error", reject);
    ff.on("close", code => code === 0 && chunks.length
      ? resolve(Buffer.concat(chunks))
      : reject(new Error(error.trim() || "Audio conversion failed.")));
    ff.stdin.end(input);
  });
}
async function downloadYouTubeAudio(url) {
  const proc = youtubeDl.exec(url, {
    format: "bestaudio/best",
    output: "-",
    noPlaylist: true,
    noWarnings: true,
    quiet: true,
    maxFilesize: "25M"
  }, { timeout: 120000 });
  const chunks = [];
  let size = 0;
  proc.stdout.on("data", chunk => {
    size += chunk.length;
    if (size > 25 * 1024 * 1024) proc.cancel();
    else chunks.push(chunk);
  });
  await proc;
  if (!chunks.length) throw new Error("YouTube did not return an audio stream.");
  return Buffer.concat(chunks);
}
reg("play","Search YouTube and send the song as WhatsApp audio",async({sock,message,text})=>{
  const term=need(text,".play artist - song title");
  await send(sock,message,"🔎 Searching for "+term+"...");
  const results=await yts(term);
  const videos=(results.videos||[]).filter(v=>v.videoId&&v.seconds>0&&v.seconds<=900);
  if(!videos.length)throw new Error("No suitable song found. Try the exact artist and title.");
  const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const words=norm(term).split(" ").filter(w=>w.length>2);
  const track=videos.find(v=>words.every(w=>norm(v.title).includes(w)))||videos[0];
  const source=await downloadYouTubeAudio("https://www.youtube.com/watch?v="+track.videoId);
  const audio=await toWhatsAppAudio(source);
  if(!audio.length||audio.length>25*1024*1024)throw new Error("The song is too large to send on WhatsApp.");
  return sock.sendMessage(message.key.remoteJid,{
    audio,
    mimetype:"audio/ogg; codecs=opus",
    fileName:(track.title||"song").replace(/[\\/:*?"<>|]/g,"_")+".ogg",
    ptt:false
  },{quoted:message});
},["music"]);
reg("musicinfo","Search music tracks",async({sock,message,text})=>{const s=need(text,".musicinfo song or artist"),d=await json("https://itunes.apple.com/search?term="+q(s)+"&entity=song&limit=7");return send(sock,message,"🎵 MUSIC SEARCH\n"+d.results.map(x=>x.trackName+" — "+x.artistName+"\nAlbum: "+x.collectionName+"\n"+x.trackViewUrl).join("\n\n")||"No tracks found.");});
reg("wallpaper","Find wallpaper images",async({sock,message,text})=>{const s=need(text,".wallpaper theme"),url="https://www.google.com/search?tbm=isch&q="+q(s+" wallpaper");return send(sock,message,"🖼️ WALLPAPER SEARCH — "+s+"\nOpen image results: "+url+"\nFor licensed Pixabay results, configure PIXABAY_API_KEY.");});
reg("pinterest","Search Pinterest pins",async({sock,message,text})=>{const s=need(text,".pinterest topic");return send(sock,message,"📌 PINTEREST SEARCH\n"+ "https://www.pinterest.com/search/pins/?q="+q(s));});
reg("pixabay","Search Pixabay images",async({sock,message,text})=>{const s=need(text,".pixabay topic"),key=process.env.PIXABAY_API_KEY;if(!key)throw new Error("Set PIXABAY_API_KEY in Railway Variables to enable licensed Pixabay image search.");const d=await json("https://pixabay.com/api/?key="+q(key)+"&q="+q(s)+"&image_type=photo&per_page=6");return send(sock,message,d.hits.map(x=>x.webformatURL+"\n"+x.pageURL).join("\n\n")||"No images found.");});
reg("gimage","Search images",async({sock,message,text})=>{const s=need(text,".gimage subject");return send(sock,message,"🖼️ IMAGE SEARCH — "+s+"\nhttps://www.google.com/search?tbm=isch&q="+q(s));});
reg("tiktokstalk","Open a public TikTok profile",async({sock,message,text})=>{const u=need(text,".tiktokstalk username").replace(/^@/,"");return send(sock,message,"🎬 Public profile link: https://www.tiktok.com/@"+encodeURIComponent(u)+"\nPrivate account data is not accessed.");});
reg("igstalk","Open a public Instagram profile",async({sock,message,text})=>{const u=need(text,".igstalk username").replace(/^@/,"");return send(sock,message,"📸 Public profile link: https://www.instagram.com/"+encodeURIComponent(u)+"/\nPrivate account data is not accessed.");});
for(const [n,site] of [["ytstalk","youtube.com"],["fbstalk","facebook.com"],["twstalk","x.com"],["wastalk","wa.me"]])reg(n,"Open public profile link",async({sock,message,text})=>{const u=need(text,"."+n+" username or ID");return send(sock,message,"🔗 Public profile/search: https://www.google.com/search?q="+q("site:"+site+" "+u)+"\nPrivate account data is not accessed.");});
reg("michsearch","Search King Bot's indexed web references",async({sock,message,text})=>{const s=need(text,".michsearch query");return send(sock,message,"🔎 Search results for "+s+"\n"+(await wiki(s)).slice(0,4).map(x=>x.title+" — "+clean(x.extract).slice(0,260)).join("\n\n"));});
reg("shazam","Identify a song from a replied audio clip",async({sock,message})=>{const token=process.env.AUDD_API_TOKEN;if(!token)throw new Error("Add AUDD_API_TOKEN in Railway Variables to enable song recognition.");const ctx=message.message?.extendedTextMessage?.contextInfo,quoted=ctx?.quotedMessage;const msg=message.message?.audioMessage?message:quoted?.audioMessage?{key:{remoteJid:message.key.remoteJid,id:ctx.stanzaId,participant:ctx.participant,fromMe:false},message:quoted}:null;if(!msg)throw new Error("Send or reply to an audio clip, then use .shazam.");const {downloadMediaMessage}=await import("@whiskeysockets/baileys");const buf=await downloadMediaMessage(msg,"buffer",{},{});const form=new FormData();form.append("api_token",token);form.append("file",new Blob([buf]),"audio.ogg");const r=await fetch("https://api.audd.io/",{method:"POST",body:form,signal:AbortSignal.timeout(30000)});const d=await r.json();if(d.status!=="success"||!d.result)throw new Error("No song match found.");return send(sock,message,"🎵 SONG IDENTIFIED\n"+d.result.title+" — "+d.result.artist+"\nAlbum: "+(d.result.album||"Unknown")+"\n"+(d.result.song_link||""));});
reg("ero","Adult-content command disabled",async({sock,message})=>reply(sock,message,"🔞 This bot does not fetch explicit sexual content. Try .waifu for safe anime art."));
reg("waifu","Get safe anime artwork",async({sock,message})=>{const d=await json("https://api.waifu.pics/sfw/waifu");return sock.sendMessage(message.key.remoteJid,{image:{url:d.url},caption:frame("🌸 A fresh anime waifu for you")},{quoted:message});});
reg("artwork","Discover public artwork",async({sock,message,text})=>{const s=need(text,".artwork artist or style"),d=await json("https://api.artic.edu/api/v1/artworks/search?q="+q(s)+"&limit=5&fields=title,artist_title,date_display,id");return send(sock,message,"🎨 ARTWORK\n"+d.data.map(x=>x.title+" — "+x.artist_title+" ("+x.date_display+")\nhttps://www.artic.edu/artworks/"+x.id).join("\n\n"));});

/* Fun & social command pack — royal framed replies */
reg("truth","Random truth question",async({sock,message})=>send(sock,message,"💭 TRUTH\n"+(await json("https://api.truthordarebot.xyz/v1/truth")).question));
reg("dare","Random dare prompt",async({sock,message})=>send(sock,message,"🔥 DARE\n"+(await json("https://api.truthordarebot.xyz/v1/dare")).question));
reg("wyr","Would-you-rather question",async({sock,message})=>{const d=await json("https://would-you-rather-api.abaal.uk");return send(sock,message,"🤔 WOULD YOU RATHER?\nA) "+d.data);});
reg("wouldyou","Would-you-rather question",async({sock,message})=>{const d=await json("https://would-you-rather-api.abaal.uk");return send(sock,message,"🤔 WOULD YOU RATHER?\n"+(d.data||"Choose between two difficult options!"));});
reg("ship","Ship two names",async({sock,message,text})=>{const names=need(text,".ship name1 name2").split(/\s+/),a=names[0],b=names.slice(1).join(" ")||"your crush";const score=Math.floor(Math.random()*101);return send(sock,message,"💞 ROYAL MATCH\n"+a+" × "+b+"\nCompatibility: "+score+"%\n"+(score>75?"A promising royal pairing!":score>45?"There may be a spark.":"The stars say: just friends?")+"\nFor fun only.");});
reg("riddle","Get a riddle",async({sock,message})=>{const d=await json("https://riddles-api.vercel.app/random");return send(sock,message,"🧩 RIDDLE\n"+d.riddle+"\n\nAnswer: "+d.answer);});
reg("pickupline","Get a playful pickup line",async({sock,message})=>{const d=await json("https://api.popcat.xyz/pickuplines");return send(sock,message,"💘 PICKUP LINE\n"+d.pickupline);});
reg("rizz","Get a playful rizz line",async({sock,message})=>{const d=await json("https://api.popcat.xyz/pickuplines");return send(sock,message,"✨ ROYAL RIZZ\n"+d.pickupline);});
reg("insult","Playful roast (non-hateful)",async({sock,message})=>{const d=await json("https://evilinsult.com/generate_insult.php?lang=en&type=json");return send(sock,message,"😈 PLAYFUL ROAST\n"+clean(d.insult));});
reg("catfact","Random cat fact",async({sock,message})=>{const d=await json("https://catfact.ninja/fact");return send(sock,message,"🐈 CAT FACT\n"+d.fact);});
reg("catpic","Send a cat picture",async({sock,message})=>{const d=await json("https://api.thecatapi.com/v1/images/search");return sock.sendMessage(message.key.remoteJid,{image:{url:d[0].url},caption:frame("🐈 A royal cat for your day")},{quoted:message});});
reg("dogpic","Send a dog picture",async({sock,message})=>{const d=await json("https://dog.ceo/api/breeds/image/random");return sock.sendMessage(message.key.remoteJid,{image:{url:d.message},caption:frame("🐕 A loyal royal companion")},{quoted:message});});
reg("emojimix","Emoji mix helper",async({sock,message,text})=>{const e=need(text,".emojimix 😭 😍").split(/\s+/);if(e.length<2)throw new Error("Give two emojis.");return send(sock,message,"🧪 Emoji mix request: "+e.slice(0,2).join(" + ")+"\nFor image mixing, use an emoji-mix provider/API.");});
reg("emix","Emoji mix helper",async({sock,message,text})=>{const e=need(text,".emix 😭 😍");return send(sock,message,"🧪 Emoji mix: "+e+"\nImage mashup provider is not configured.");});
reg("meme","Send a random meme image",async({sock,message})=>{const d=await json("https://meme-api.com/gimme");return sock.sendMessage(message.key.remoteJid,{image:{url:d.url},caption:frame("😂 "+d.title+"\n"+d.subreddit)},{quoted:message});});
reg("joke","Random joke",async({sock,message})=>{const d=await json("https://official-joke-api.appspot.com/random_joke");return send(sock,message,"😂 JOKE\n"+d.setup+"\n\n"+d.punchline);});
reg("jokeplus","Random joke",async({sock,message})=>{const d=await json("https://official-joke-api.appspot.com/random_joke");return send(sock,message,"🤣 ROYAL COMEDY\n"+d.setup+"\n"+d.punchline);});
reg("dadjoke","Dad joke",async({sock,message})=>{const r=await get("https://icanhazdadjoke.com/",{headers:{Accept:"application/json"}}),d=await r.json();return send(sock,message,"👔 DAD JOKE\n"+d.joke);});
reg("chucknorris","Chuck Norris fact",async({sock,message})=>{const d=await json("https://api.chucknorris.io/jokes/random");return send(sock,message,"🥋 CHUCK NORRIS FACT\n"+d.value);});
reg("fact","Random fact",async({sock,message})=>{const d=await json("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en");return send(sock,message,"🧠 FACT\n"+d.text);});
reg("quote","Inspirational quote",async({sock,message})=>{const d=await json("https://zenquotes.io/api/random");return send(sock,message,"📜 ROYAL QUOTE\n“"+d[0].q+"”\n— "+d[0].a);});
reg("8ball","Magic 8-ball answer",async({sock,message,text})=>{need(text,".8ball question");const a=["Certainly.","The royal stars say yes.","Without a doubt.","Ask again later.","The signs are unclear.","Probably not.","Absolutely not."];return send(sock,message,"🎱 THE KING'S 8-BALL\n"+a[Math.floor(Math.random()*a.length)]);});
reg("fortune","Random fortune",async({sock,message})=>{const d=await json("https://fortune-cookie-api.herokuapp.com/v1/fortune");return send(sock,message,"🥠 YOUR FORTUNE\n"+(d.fortune||d.message||"Good things are on their way."));});
reg("battle","Friendly battle score",async({sock,message,text})=>{const n=need(text,".battle opponent"),score=Math.floor(Math.random()*101);return send(sock,message,"⚔️ ROYAL DUEL\nYou vs "+n+"\nPower score: "+score+" / 100\nA friendly random result.");});
