import { registerCommand, getCommands } from "../lib/command.js";
import { settings, saveSettings } from "../lib/database.js";
import { config } from "../config.js";
import { saveQuotedImage, savedImagePayload } from "../lib/custom-image.js";

const FULL_MENU = String.raw`𓉳
𝐓𝐇𝐄 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 {{ʙᴏᴛɴᴀᴍᴇ}} 🦁⚔️
━━━━━━━━━━━━━━━━━━━━━━━━━━

╭━━━〔 ♛ 𝐁𝐎𝐓 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 ☠️〕━━━╮
┃
┃ ♛ 𝐕𝐄𝐑𝐒𝐈𝐎𝐍   »  {{ᴠᴇʀꜱɪᴏɴ}}
┃ ♛ 𝐑𝐎𝐘𝐀𝐋 𝐎𝐖𝐍𝐄𝐑 » 𝐌𝐘 𝐋𝐎𝐑𝐃 👑
┃ ♛ 𝐔𝐒𝐄𝐑      »  {{ʙᴏᴛɴᴀᴍᴇ}} 
┃ ♛ 𝐁𝐎𝐓       »  ᴋɪɴɢ ʙᴏᴛ 🦁
┃ ♛ 𝐑𝐔𝐍𝐓𝐈𝐌𝐄   »  {{ʀᴜɴᴛɪᴍᴇ}}
┃ ♛ 𝐌𝐎𝐃𝐄      »  {{ᴍᴏᴅᴇ}}
┃ ♛ 𝐏𝐑𝐄𝐅𝐈𝐗    »  {{ᴘʀᴇꜰɪx}}
┃ ♛ 𝐒𝐓𝐀𝐓𝐔𝐒    »  {{ꜱᴛᴀᴛᴜꜱ}}
┃ ♛ 𝐇𝐎𝐒𝐓      »  {{ʜᴏꜱᴛ}}
┃ ♛ 𝐏𝐋𝐀𝐓𝐅𝐎𝐑𝐌  »  {{ᴘʟᴀᴛꜰᴏʀᴍ}}
┃
┃ ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 🦁

╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯

👑⚔️ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ⚔️👑

ᴘᴏᴡᴇʀ • ᴄᴏɴᴛʀᴏʟ • ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ

╭━━〔 ♛ 𝐌𝐄𝐃𝐈𝐀 🧳〕━━╮
┃ ♛ .sticker
┃ ♛ .stickervid
┃ ♛ .toimage
┃ ♛ .tovideo
┃ ♛ .toaudio
┃ ♛ .tovoice
┃ ♛ .tourl
┃ ♛ .togif
┃ ♛ .todoc
┃ ♛ .toview
┃ ♛ .toviewonce
┃ ♛ .vv  (alias .ok)
┃ ♛ .vv2
┃ ♛ .take
┃ ♛ .mediatag
┃ ♛ .removebg
┃ ♛ .imgtext
┃ ♛ .ocr
┃ ♛ .wm
┃ ♛ .sub
┃ ♛ .subtitle
┃ ♛ .mtovideo
┃ ♛ .couplepp
┃ ♛ .steal
┃ ♛ .del
┃ ♛ .delete
┃ ♛ .forward
┃ ♛ .volaudio
┃ ♛ .volvideo
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐒𝐓𝐈𝐂𝐊𝐄𝐑 𝐓𝐎𝐎𝐋𝐒 🛸〕━━╮
┃ ♛ .stickerinfo
┃ ♛ .txtsticker
┃ ♛ .tgsticker
┃ ♛ .album
╰━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐎𝐖𝐍𝐄𝐑 🪦〕━━╮
┃ ♛ .owner
┃ ♛ .ping
┃ ♛ .runtime
┃ ♛ .profile
┃ ♛ .support
┃ ♛ .feedback
┃ ♛ .alive
┃ ♛ .setalive
┃ ♛ .setsudo
┃ ♛ .delsudo
┃ ♛ .listsudo
┃ ♛ .block
┃ ♛ .unblock
┃ ♛ .listblocked
┃ ♛ .setpp
┃ ♛ .delpp
┃ ♛ .setppname
┃ ♛ .setbio
┃ ♛ .getpp
┃ ♛ .getname
┃ ♛ .pinchat
┃ ♛ .unpinchat
┃ ♛ .join
┃ ♛ .joinch
┃ ♛ .leave
┃ ♛ .broadcast
┃ ♛ .broadcast2
┃ ♛ .save
┃ ♛ .sendgclink
┃ ♛ .reactch
┃ ♛ .idch
┃ ♛ .checkidch
┃ ♛ .autotyping
┃ ♛ .autorecording
┃ ♛ .autoread
┃ ♛ .autoviewstatus
┃ ♛ .alwaysonline
┃ ♛ .autoreact
┃ ♛ .anticall
┃ ♛ .listgc
┃ ♛ .totalcmd
┃ ♛ .totalmembers
┃ ♛ .membercount
┃ ♛ .mblock
┃ ♛ .mbsearch
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒 🧑‍🔧〕━━╮
┃ ♛ .setprefix
┃ ♛ .public
┃ ♛ .private
┃ ♛ .setname
┃ ♛ .setowner
┃ ♛ .setmenuimage
┃ ♛ .setwelcome
┃ ♛ .setgoodbye
┃ ♛ .modstatus
┃ ♛ .modsettings
╰━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐒𝐓𝐀𝐓𝐔𝐒 🌚〕━━╮
┃ ♛ .togcstatus
┃ ♛ .totgstatus2
┃ ♛ .poststatus
┃ ♛ .mstatus
┃ ♛ .groupstatus
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐆𝐑𝐎𝐔𝐏 🧑‍🧑‍🧒‍🧒〕━━╮
┃ ♛ .kick
┃ ♛ .add
┃ ♛ .promote
┃ ♛ .demote
┃ ♛ .promoteall
┃ ♛ .demoteall
┃ ♛ .demotealladmins
┃ ♛ .kickall
┃ ♛ .findfriends
┃ ♛ .ban
┃ ♛ .unban
┃ ♛ .listban
┃ ♛ .warn
┃ ♛ .unwarn
┃ ♛ .listwarn
┃ ♛ .resetwarns
┃ ♛ .autolink
┃ ♛ .mtag
┃ ♛ .tagall
┃ ♛ .hidetag
┃ ♛ .tagadmins
┃ ♛ .announce
┃ ♛ .open
┃ ♛ .close
┃ ♛ .opentime
┃ ♛ .closetime
┃ ♛ .setgcname
┃ ♛ .setgcdesc
┃ ♛ .setgcpp
┃ ♛ .delgcpp
┃ ♛ .getlink
┃ ♛ .revoke
┃ ♛ .acceptall
┃ ♛ .rejectall
┃ ♛ .gcinfo
┃ ♛ .mention
┃ ♛ .grouptag
┃ ♛ .groupid
┃ ♛ .listmembers
┃ ♛ .admins
┃ ♛ .pin
┃ ♛ .unpin
┃ ♛ .poll
┃ ♛ .creategc
┃ ♛ .left
┃ ♛ .find
┃ ♛ .listactive
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐆𝐑𝐎𝐔𝐏 𝐌𝐀𝐍𝐀𝐆𝐄𝐌𝐄𝐍𝐓 🧣 〕━━╮
┃ ♛ .mute-gc
┃ ♛ .unmute-gc
┃ ♛ .announcement
┃ ♛ .report
┃ ♛ .event
┃ ♛ .eventinfo
┃ ♛ .online
┃ ♛ .contact
╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐏𝐑𝐎𝐓𝐄𝐂𝐓𝐈𝐎𝐍 ⚓ 〕━━╮
┃ ♛ .antilink
┃ ♛ .antifwd
┃ ♛ .antibot
┃ ♛ .antigroupmention
┃ ♛ .antispam
┃ ♛ .antitag
┃ ♛ .antibadword
┃ ♛ .antibadwords
┃ ♛ .antipromote
┃ ♛ .antidemote
┃ ♛ .flood
┃ ♛ .antidelete
┃ ♛ .antigroupstatus
┃ ♛ .onlyadminpost
╰━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐈𝐍𝐓𝐄𝐑𝐀𝐂𝐓𝐈𝐕𝐄 🌸😫〕━━╮
┃ ♛ .button
┃ ♛ .list
┃ ♛ .edit
┃ ♛ .keep
┃ ♛ .fwdviewonce
┃ ♛ .reactto
┃ ♛ .pollresults
╰━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐈𝐌𝐀𝐆𝐄 𝐏𝐑𝐎𝐂𝐄𝐒𝐒𝐈𝐍𝐆 📸 〕━━╮
┃ ♛ .mich-meme
┃ ♛ .quoteimg
┃ ♛ .crop
┃ ♛ .resize
┃ ♛ .filter
┃ ♛ .wanted
┃ ♛ .wasted
┃ ♛ .jail
┃ ♛ .invert
┃ ♛ .rainbow
┃ ♛ .hd
┃ ♛ .enhance
┃ ♛ .carbon
┃ ♛ .brat
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐔𝐓𝐈𝐋𝐈𝐓𝐘 💡〕━━╮
┃ ♛ .say
┃ ♛ .translate
┃ ♛ .tr
┃ ♛ .style
┃ ♛ .fancy
┃ ♛ .readmore
┃ ♛ .calc
┃ ♛ .timezone
┃ ♛ .botinfo
┃ ♛ .sessioninfo
┃ ♛ .status
┃ ♛ .calculator
┃ ♛ .morse
┃ ♛ .morsecode
┃ ♛ .ssweb
┃ ♛ .screenshot
┃ ♛ .imgur
┃ ♛ .get
┃ ♛ .checkweb
┃ ♛ .urlinfo
┃ ♛ .linkinfo
┃ ♛ .passcheck
┃ ♛ .passwordcheck
┃ ♛ .getdevice
┃ ♛ .archive
┃ ♛ .unarchive
┃ ♛ .setcmd
┃ ♛ .delcmd
┃ ♛ .listcmd
┃ ♛ .tts
┃ ♛ .speak
┃ ♛ .whois
┃ ♛ .app
┃ ♛ .dl
┃ ♛ .flip
┃ ♛ .reset
┃ ♛ .top
┃ ♛ .scores
┃ ♛ .pay
┃ ♛ .bet
┃ ♛ .rch
┃ ♛ .img
┃ ♛ .describe
┃ ♛ .qrcode
┃ ♛ .readqr
┃ ♛ .shorturl
┃ ♛ .pdftotext
┃ ♛ .advice
┃ ♛ .colorinfo
┃ ♛ .genderpredict
┃ ♛ .zipcode
┃ ♛ .aidetect
┃ ♛ .forecast
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐒𝐄𝐀𝐑𝐂𝐇 🔍 〕━━╮
┃ ♛ .google
┃ ♛ .gsearch
┃ ♛ .wiki
┃ ♛ .wikipedia
┃ ♛ .npmsearch
┃ ♛ .npmstalk
┃ ♛ .pinterest
┃ ♛ .pixabay
┃ ♛ .gimage
┃ ♛ .dictionary
┃ ♛ .define
┃ ♛ .moviesearch
┃ ♛ .movieinfo
┃ ♛ .imdb
┃ ♛ .moviedb
┃ ♛ .recipe
┃ ♛ .weather
┃ ♛ .wth
┃ ♛ .wx
┃ ♛ .ipinfo
┃ ♛ .track-ip
┃ ♛ .myip
┃ ♛ .bible
┃ ♛ .quran
┃ ♛ .element
┃ ♛ .shazam
┃ ♛ .horoscope
┃ ♛ .tiktokstalk
┃ ♛ .igstalk
┃ ♛ .ytstalk
┃ ♛ .fbstalk
┃ ♛ .twstalk
┃ ♛ .wastalk
┃ ♛ .inspiration
┃ ♛ .nasaphoto
┃ ♛ .apod
┃ ♛ .news
┃ ♛ .randomfact
┃ ♛ .rfact
┃ ♛ .mfact
┃ ♛ .numberfact
┃ ♛ .asteroid
┃ ♛ .waifu
┃ ♛ .ero
┃ ♛ .artwork
┃ ♛ .musicinfo
┃ ♛ .michsearch
┃ ♛ .wallpaper
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐅𝐔𝐍 & 𝐒𝐎𝐂𝐈𝐀𝐋 🥹〕━━╮
┃ ♛ .truth
┃ ♛ .dare
┃ ♛ .wyr
┃ ♛ .wouldyou
┃ ♛ .ship
┃ ♛ .riddle
┃ ♛ .pickupline
┃ ♛ .rizz
┃ ♛ .insult
┃ ♛ .simi
┃ ♛ .catfact
┃ ♛ .catpic
┃ ♛ .dogpic
┃ ♛ .emojimix
┃ ♛ .emix
┃ ♛ .meme
┃ ♛ .joke
┃ ♛ .jokeplus
┃ ♛ .dadjoke
┃ ♛ .chucknorris
┃ ♛ .breakingbad
┃ ♛ .fact
┃ ♛ .quote
┃ ♛ .numbergame
┃ ♛ .8ball
┃ ♛ .fortune
┃ ♛ .tarot
┃ ♛ .battle
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐄𝐂𝐎𝐍𝐎𝐌𝐘 🏦〕━━╮
┃ ♛ .economy
┃ ♛ .bal
┃ ♛ .balance
┃ ♛ .wallet
┃ ♛ .daily
┃ ♛ .work
┃ ♛ .deposit
┃ ♛ .withdraw
┃ ♛ .give
┃ ♛ .rob
┃ ♛ .gamble
┃ ♛ .lb
┃ ♛ .leaderboard
┃ ♛ .shop
┃ ♛ .buy
┃ ♛ .inv
┃ ♛ .inventory
┃ ♛ .crime
┃ ♛ .hunt
┃ ♛ .fish
┃ ♛ .mine
┃ ♛ .level
┃ ♛ .ecoinfo
┃ ♛ .bail
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐀𝐍𝐈𝐌𝐄 & 𝐆𝐈𝐅 👹〕━━╮
┃ ♛ .animenews
┃ ♛ .animewlp
┃ ♛ .animewallpaper
┃ ♛ .animechar
┃ ♛ .animerec
┃ ♛ .animesearch
┃ ♛ .animequote
┃ ♛ .digimon
┃ ♛ .hug
┃ ♛ .kiss
┃ ♛ .kill
┃ ♛ .slap
┃ ♛ .pat
┃ ♛ .lick
┃ ♛ .bite
┃ ♛ .yeet
┃ ♛ .bully
┃ ♛ .bonk
┃ ♛ .wink
┃ ♛ .poke
┃ ♛ .nom
┃ ♛ .smile
┃ ♛ .wave
┃ ♛ .blush
┃ ♛ .dance
┃ ♛ .cry
┃ ♛ .happy
┃ ♛ .laugh
┃ ♛ .angry
┃ ♛ .cuddle
┃ ♛ .highfive
┃ ♛ .shoot
┃ ♛ .sleep
┃ ♛ .awoo
┃ ♛ .smug
┃ ♛ .glomp
┃ ♛ .cringe
┃ ♛ .handhold
┃ ♛ .shinobu
┃ ♛ .fox
┃ ♛ .koala
┃ ♛ .bird
┃ ♛ .panda
┃ ♛ .dog
┃ ♛ .cat
╰━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐄𝐏𝐇𝐎𝐓𝐎 𝐄𝐅𝐅𝐄𝐂𝐓𝐒 📸 〕━━╮
┃ ♛ .ephotolist
┃ ♛ .ephotostyles
┃ ♛ .glitchtext
┃ ♛ .cyberpunk
┃ ♛ .neonmetal
┃ ♛ .gaminglogo
┃ ♛ .graffiti
┃ ♛ .sandwriting
┃ ♛ .galaxy
┃ ♛ .rainbow
┃ ♛ .matrix
┃ ♛ .watercolor
┃ ♛ .neonlight
┃ ♛ .glitch2
┃ ♛ .chalkboard
┃ ♛ .3dstone
┃ ♛ .3dgold
┃ ♛ .goldflag
┃ ♛ .smoke
┃ ♛ .ice
┃ ♛ .underwater
┃ ♛ .vaporwave
┃ ♛ .color
┃ ♛ .currency
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐀𝐈 🥹〕━━╮
┃ ♛ .ask
┃ ♛ .ai
┃ ♛ .gpt
┃ ♛ .codeai
┃ ♛ .codegen
┃ ♛ .imagine
┃ ♛ .imagine-ai
┃ ♛ .imagine2
┃ ♛ .sdimage
┃ ♛ .aiimage
┃ ♛ .aiimage2
┃ ♛ .aigenimage
┃ ♛ .flux
┃ ♛ .fluxxmd
┃ ♛ .pollinations
┃ ♛ .genimage
┃ ♛ .nanobananapro
┃ ♛ .gen
┃ ♛ .generate
┃ ♛ .gemini-vision
┃ ♛ .chatbot
┃ ♛ .summarize
┃ ♛ .summary
┃ ♛ .tldr
┃ ♛ .rewrite
┃ ♛ .explain
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐀𝐔𝐃𝐈𝐎 𝐄𝐅𝐅𝐄𝐂𝐓𝐒 🎹🎶〕━━╮
┃ ♛ .bass
┃ ♛ .blown
┃ ♛ .deep
┃ ♛ .robot
┃ ♛ .tiny
┃ ♛ .chipmunk
┃ ♛ .slowed
┃ ♛ .reverb
┃ ♛ .nightcore
┃ ♛ .earrape
┃ ♛ .echo
┃ ♛ .underwater
┃ ♛ .telephone
┃ ♛ .reverse
┃ ♛ .vaporwave
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 🫅〕━━╮
┃ ♛ .play
┃ ♛ .song
┃ ♛ .sing
┃ ♛ .music
┃ ♛ .sonu
┃ ♛ .scdlsearch
┃ ♛ .gitclone
┃ ♛ .pinterestdl
┃ ♛ .ytmp3
┃ ♛ .ytmp4
┃ ♛ .ytaudio
┃ ♛ .ytvideo
┃ ♛ .ytsearch
┃ ♛ .tiktok
┃ ♛ .tt
┃ ♛ .tiktokmp3
┃ ♛ .tiktokimg
┃ ♛ .ttsearch
┃ ♛ .ig
┃ ♛ .igdl
┃ ♛ .fbdl
┃ ♛ .scdl
┃ ♛ .soundcloud
┃ ♛ .tw
┃ ♛ .dlall
┃ ♛ .downloadall
┃ ♛ .apk
┃ ♛ .apkdl
┃ ♛ .apkdownload
┃ ♛ .mediafire
┃ ♛ .mfdl
┃ ♛ .pintdl
┃ ♛ .gdrive
┃ ♛ .spotifysearch
┃ ♛ .spsearch
┃ ♛ .spotifydl
┃ ♛ .lyrics
┃ ♛ .lyric
┃ ♛ .lyric2
┃ ♛ .film
┃ ♛ .movie
┃ ♛ .movie2
┃ ♛ .movie2detail
┃ ♛ .moviebox
┃ ♛ .moviedetail
┃ ♛ .movie-dl
┃ ♛ .cinesubz
┃ ♛ .video
┃ ♛ .moviedl
┃ ♛ .seriesdl
┃ ♛ .michsearch
┃ ♛ .trending
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐒𝐏𝐎𝐑𝐓𝐒 ⚽〕━━╮
┃ ♛ .livescore
┃ ♛ .scores
┃ ♛ .fixtures
┃ ♛ .schedule
┃ ♛ .sportnews
┃ ♛ .standings
┃ ♛ .table
┃ ♛ .team
┃ ♛ .player
┃ ♛ .league
┃ ♛ .h2h
┃ ♛ .sporttrivia
┃ ♛ .sportanswer
┃ ♛ .transfers
┃ ♛ .transfernews
┃ ♛ .sportstats
┃ ♛ .f1
┃ ♛ .nhl
╰━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐅𝐔𝐍 𝐅𝐀𝐂𝐓𝐒 & 𝐈𝐍𝐅𝐎 😊 〕━━╮
┃ ♛ .cocktail
┃ ♛ .makeup
┃ ♛ .disney
┃ ♛ .remotejobs
┃ ♛ .chucknorris
┃ ♛ .asteroid
┃ ♛ .artwork
┃ ♛ .nasaphoto
╰━━━━━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ♛ 𝐆𝐀𝐌𝐄𝐒 〕━━╮
┃ ♛ .games
┃ ♛ .gamelist
┃ ♛ .tictactoe
┃ ♛ .ttt
┃ ♛ .tttmove
┃ ♛ .numguess
┃ ♛ .numbergame
┃ ♛ .guess
┃ ♛ .rps
┃ ♛ .trivia
┃ ♛ .answer
┃ ♛ .scramble
┃ ♛ .unscramble
┃ ♛ .hangman
┃ ♛ .hmguess
┃ ♛ .mathquiz
┃ ♛ .mathans
┃ ♛ .dice
┃ ♛ .coinflip
┃ ♛ .wouldyou
┃ ♛ .wyr
┃ ♛ .wordchain
┃ ♛ .wcg
┃ ♛ .emojiquiz
┃ ♛ .eqanswer
┃ ♛ .sporttrivia
┃ ♛ .sportanswer
┃ ♛ .endgame
┃ ♛ .tetris
┃ ♛ .2048
┃ ♛ .flappy
┃ ♛ .xo
┃ ♛ .simon
┃ ♛ .snake
┃ ♛ .breakout
┃ ♛ .pong
┃ ♛ .whack
┃ ♛ .invaders
┃ ♛ .memory
┃ ♛ .minesweeper
┃ ♛ .hangmangame
┃ ♛ .connect4
┃ ♛ .reaction
┃ ♛ .bubblepop
┃ ♛ .wordle
┃ ♛ .wordsearch
┃ ♛ .rpsgame
┃ ♛ .checkers
┃ ♛ .stacktower
┃ ♛ .sudoku
┃ ♛ .fruitslicer
┃ ♛ .archery
┃ ♛ .airhockey
┃ ♛ .chess
┃ ♛ .ludo
╰━━━━━━━━━━━━━━━━━━╯

━━━━━━━━━━━━━━━━━━━━━━━━━━
♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘
ᴋɪɴɢ ʙᴏᴛ • 𝐑𝐎𝐘𝐀𝐋 🦁
━━━━━━━━━━━━━━━━━━━━━━━━━━

▶ ᴛʏᴘᴇ {{ᴘʀᴇꜰɪx}}ᴍᴇɴᴜ2 ғᴏʀ ᴀ ꜱʜᴏʀᴛᴇʀ ᴍᴇɴᴜ
> “ᴀ ᴋɪɴɢ'ꜱ ꜱᴛʀᴇɴɢᴛʜ ɪꜱ ᴍᴇᴀꜱᴜʀᴇᴅ ʙʏ ʜɪꜱ ʜᴏɴᴏʀ.” ⚔️🦁`;

function styleCommandList(text) {
  const styled = value => Array.from(String(value)).map(char => {
    const code = char.codePointAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D468 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D482 + code - 97);
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1D7CE + code - 48);
    return char;
  }).join("");
  return text.replace(/(┃\s*♛\s*)(\.[\w-]+)/g, (_, prefix, command) => prefix + styled(command));
}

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
  const commands = getCommands();
  const categories = new Map();
  const alternatives = [];

  for (const command of commands) {
    const category = String(command.category || "general").toUpperCase();
    if (!categories.has(category)) categories.set(category, []);
    categories.get(category).push(command);
    if (Array.isArray(command.aliases) && command.aliases.length) {
      alternatives.push({ name: command.name, aliases: command.aliases });
    }
  }

  const lines = [
    "𓉳",
    `𝐓𝐇𝐄 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 ${settings.botName || config.BOT_NAME || "KING BOT"} 🦁⚔️`,
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "",
    "╭━━━〔 ♛ 𝐁𝐎𝐓 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍 ☠️〕━━━╮",
    "┃",
    `┃ ♛ 𝐕𝐄𝐑𝐒𝐈𝐎𝐍   » ${config.VERSION || "3.0.0"}`,
    "┃ ♛ 𝐑𝐎𝐘𝐀𝐋 𝐎𝐖𝐍𝐄𝐑 » 𝐌𝐘 𝐋𝐎𝐑𝐃 👑",
    `┃ ♛ 𝐔𝐒𝐄𝐑      » ${settings.botName || config.BOT_NAME || "KING BOT"}`,
    `┃ ♛ 𝐁𝐎𝐓       » ${botNumber}`,
    `┃ ♛ 𝐑𝐔𝐍𝐓𝐈𝐌𝐄   » ${runtime()}`,
    `┃ ♛ 𝐌𝐎𝐃𝐄      » ${String(settings.mode || config.MODE || "public").toUpperCase()}`,
    `┃ ♛ 𝐏𝐑𝐄𝐅𝐈𝐗    » ${prefix}`,
    `┃ ♛ 𝐒𝐓𝐀𝐓𝐔𝐒    » ${jid.endsWith("@g.us") ? "Group Chat" : "Private Chat"}`,
    `┃ ♛ 𝐇𝐎𝐒𝐓      » ${host}`,
    `┃ ♛ 𝐏𝐋𝐀𝐓𝐅𝐎𝐑𝐌  » ${process.platform === "linux" ? "Linux" : process.platform}`,
    "┃",
    "┃ ♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄 🦁",
    "",
    "╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯",
    "",
    "👑⚔️ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 • 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐀𝐑𝐂𝐇𝐈𝐕𝐄 ⚔️👑",
    "",
    "ᴘᴏᴡᴇʀ • ᴄᴏɴᴛʀᴏʟ • ɪɴᴛᴇʟʟɪɢᴇɴᴄᴇ",
    ""
  ];

  for (const [category, entries] of [...categories.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`╭━━〔 ♛ 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 • ${category} ⚜️〕━━╮`);
    for (const command of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      lines.push(`┃ ♛ ${prefix}${command.name}`);
    }
    lines.push("╰━━━━━━━━━━━━━━━━━━━━━━╯", "");
  }

  if (alternatives.length) {
    lines.push("╭━━〔 ♛ 𝐃𝐔𝐏𝐋𝐈𝐂𝐀𝐓𝐄 / 𝐀𝐋𝐓𝐄𝐑𝐍𝐀𝐓𝐄 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 ⚜️〕━━╮");
    for (const item of alternatives.sort((a, b) => a.name.localeCompare(b.name))) {
      lines.push(`┃ ♛ ${prefix}${item.name} / ${item.aliases.map(alias => prefix + alias).join(" / ")}`);
    }
    lines.push("╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯", "");
  }

  lines.push(
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘",
    "ᴋɪɴɢ ʙᴏᴛ • 𝐑𝐎𝐘𝐀𝐋 🦁",
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "",
    `▶ ᴛʏᴘᴇ ${prefix}menu2 ғᴏʀ ᴀ ꜱʜᴏʀᴛᴇʀ ᴍᴇɴᴜ`,
    "❝ ᴀ ᴋɪɴɢ'ꜱ ꜱᴛʀᴇɴɢᴛʜ ɪꜱ ᴍᴇᴀꜱᴜʀᴇᴅ ʙʏ ʜɪꜱ ʜᴏɴᴏʀ. ❞ ⚔️🦁"
  );

  const compactMenu = lines.join("\n")
    .replace(/[╭╮╰╯┃┏┓┗┛━─]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/𝐓𝐇𝐄 𝐑𝐎𝐘𝐀𝐋 𝐄𝐌𝐏𝐈𝐑𝐄/g, "ᴛʜᴇ ʀᴏʏᴀʟ ᴇᴍᴘɪʀᴇ")
    .replace(/𝐁𝐎𝐓 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍/g, "ʙᴏᴛ ɪɴғᴏ")
    .replace(/𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐀𝐑𝐂𝐇𝐈𝐕𝐄/g, "ᴄᴏᴍᴍᴀɴᴅ ᴀʀᴄʜɪᴠᴇ")
    .replace(/𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒/g, "ᴄᴏᴍᴍᴀɴᴅs")
    .trim();
  return compactMenu + "\n\n❝ ᴀ ᴋɪɴɢ's ʜᴏɴᴏʀ ɪs ʜɪs ᴛʀᴜᴇ ʟᴇɢᴀᴄʏ. ❞";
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
  const shortMenu = `♛ 🦁 𝑲𝑰𝑵𝑮 𝑩𝑶𝑻 — 𝑹𝑶𝒀𝑨𝑳 𝑸𝑼𝑰𝑪𝑲 𝑴𝑬𝑵𝑼

♛ 𝐁𝐎𝐓
┃ ${prefix}menu
┃ ${prefix}alive
┃ ${prefix}ping
┃ ${prefix}runtime
┃ ${prefix}owner
┃ ${prefix}botinfo

♛ 𝐌𝐄𝐃𝐈𝐀
┃ ${prefix}sticker
┃ ${prefix}toimage
┃ ${prefix}toaudio
┃ ${prefix}tourl

♛ 𝐆𝐑𝐎𝐔𝐏
┃ ${prefix}kick
┃ ${prefix}add
┃ ${prefix}promote
┃ ${prefix}demote
┃ ${prefix}tagall
┃ ${prefix}hidetag

♛ 𝐒𝐄𝐓𝐓𝐈𝐍𝐆𝐒
┃ ${prefix}public
┃ ${prefix}private
┃ ${prefix}setprefix
┃ ${prefix}setmenuimage
┃ ${prefix}setaliveimage

♛ 𝐑𝐎𝐘𝐀𝐋 𝐌𝐈𝐍𝐃
┃ ${prefix}royalmind on
┃ ${prefix}royalmind off
┃ ${prefix}royalmind status

♛ 𝐒𝐄𝐀𝐑𝐂𝐇 & 𝐀𝐈
┃ ${prefix}google
┃ ${prefix}wiki
┃ ${prefix}weather
┃ ${prefix}ask
┃ ${prefix}imagine

━━━━━━━━━━━━━━━━━━━━━━━━━━
⚔️ 𝑹𝒐𝒚𝒂𝒍 𝑶𝒘𝒏𝒆𝒓: 𝑴𝒚 𝑳𝒐𝒓𝒅 👑`;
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
