import { registerCommand } from "../lib/command.js";
import { mkdir, readFile, writeFile } from "fs/promises";
import { join } from "path";

const DATA_DIR = process.env.DATA_PATH || "./data";
const STORE = join(DATA_DIR, "king-games.json");
const active = new Map();
const sessions = new Map();

async function loadScores() {
  try { return JSON.parse(await readFile(STORE, "utf8")); }
  catch { return {}; }
}
async function saveScores(data) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE, JSON.stringify(data, null, 2));
}
const playerId = message => String(message.key?.participant || message.key?.remoteJid || "").split("@")[0];
const chatId = message => message.key?.remoteJid || "unknown";
const nick = message => message.pushName || playerId(message) || "Player";
const frame = (title, body, footer = "ᴋɪɴɢ ʙᴏᴛ • ʀᴏʏᴀʟ ɢᴀᴍᴇ ᴄᴏᴜʀᴛ 🦁") =>
  `╭━━〔 ♛ ${title} ♛ 〕━━╮\n${body}\n╰━━━━━━━━━━━━━━━━━━╯\n\n⚔️ ${footer}`;
const send = (sock, message, text) => sock.sendMessage(chatId(message), { text }, { quoted: message });
const register = (name, aliases, description, handler) =>
  registerCommand({ name, aliases, category: "games", description }, handler);

function boardText(board) {
  const cells = board.map((v, i) => v || String(i + 1));
  return `┏━━━┳━━━┳━━━┓\n┃ ${cells[0]} ┃ ${cells[1]} ┃ ${cells[2]} ┃\n┣━━━╋━━━╋━━━┫\n┃ ${cells[3]} ┃ ${cells[4]} ┃ ${cells[5]} ┃\n┣━━━╋━━━╋━━━┫\n┃ ${cells[6]} ┃ ${cells[7]} ┃ ${cells[8]} ┃\n┗━━━┻━━━┻━━━┛`;
}
function winner(board) {
  for (const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]) {
    if (board[line[0]] && board[line[0]] === board[line[1]] && board[line[1]] === board[line[2]]) return board[line[0]];
  }
  return board.every(Boolean) ? "draw" : null;
}
const trivia = [
  ["Which planet is known as the Red Planet?", ["mars","planet mars"]],
  ["How many sides does a hexagon have?", ["6","six"]],
  ["What is the largest ocean on Earth?", ["pacific","pacific ocean"]],
  ["What is 12 × 8?", ["96"]],
  ["Which animal is called the king of the jungle?", ["lion"]]
];
const words = ["ROYAL","EMPIRE","CROWN","KINGDOM","HONOUR","CASTLE","SWORD","THRONE"];
const riddles = [
  ["What has keys but cannot open locks?", "keyboard"],
  ["What gets wetter the more it dries?", "towel"],
  ["What has a face and two hands but no arms or legs?", "clock"]
];
const normalize = s => String(s || "").toLowerCase().trim().replace(/[^a-z0-9 ]/g, "");
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const gamesHelp = frame("𝐑𝐎𝐘𝐀𝐋 𝐆𝐀𝐌𝐄 𝐂𝐎𝐔𝐑𝐓 🎮",
`┃ The games happen right here in WhatsApp. No links.\n┃\n┃ ♛ .tictactoe — start a board game\n┃ ♛ .tttmove 1-9 — play your square\n┃ ♛ .numguess — guess the secret number\n┃ ♛ .guess 1-100 — submit a guess\n┃ ♛ .trivia — start a quiz\n┃ ♛ .answer your answer — reply to quiz\n┃ ♛ .scramble — decode a word\n┃ ♛ .unscramble your word — answer\n┃ ♛ .hangman — guess the hidden word\n┃ ♛ .hmguess letter — guess a letter\n┃ ♛ .mathquiz — solve a sum\n┃ ♛ .mathans number — submit answer\n┃ ♛ .rps rock/paper/scissors — play\n┃ ♛ .dice — roll the dice\n┃ ♛ .coinflip heads/tails — flip\n┃ ♛ .wyr — would you rather\n┃ ♛ .wordchain word — continue chain\n┃ ♛ .endgame — stop your active game\n┃\n┃ 🎯 Games are chat-based, turn-by-turn and easy to play.`);

register("games", ["gamelist"], "Show the WhatsApp games menu", async ({ sock, message }) => send(sock, message, gamesHelp));

register("tictactoe", ["ttt","xo"], "Start tic-tac-toe directly in this WhatsApp chat", async ({ sock, message }) => {
  const jid = chatId(message);
  if (active.has(jid)) return send(sock, message, frame("𝐆𝐀𝐌𝐄 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐎𝐍 🎮", "┃ Finish or end the current game first.\n┃ ♛ .endgame"));
  const game = { type:"ttt", board:Array(9).fill(""), players:[playerId(message)], names:[nick(message)], turn:0, created:Date.now() };
  active.set(jid, game);
  send(sock, message, frame("𝐓𝐈𝐂-𝐓𝐀𝐂-𝐓𝐎𝐄 🧩", `┃ ${nick(message)} starts as ❌\n┃ Another player: make a move to join as ⭕\n┃\n${boardText(game.board)}\n\n┃ ♛ .tttmove 1-9\n┃ First valid move joins the match.`));
});

register("tttmove", [], "Make a tic-tac-toe move using a square number", async ({ sock, message, args }) => {
  const game = active.get(chatId(message));
  if (!game || game.type !== "ttt") return send(sock, message, frame("𝐍𝐎 𝐓𝐈𝐂-𝐓𝐀𝐂-𝐓𝐎𝐄 🎮", "┃ Start one with .tictactoe"));
  const id = playerId(message);
  if (!game.players.includes(id)) {
    if (game.players.length >= 2) return send(sock, message, frame("𝐌𝐀𝐓𝐂𝐇 𝐅𝐔𝐋𝐋 ⚔️", "┃ This board already has two players."));
    game.players.push(id); game.names.push(nick(message));
  }
  if (game.players[game.turn] !== id) return send(sock, message, frame("𝐎𝐏𝐏𝐎𝐍𝐄𝐍𝐓'𝐒 𝐓𝐔𝐑𝐍 ⏳", "┃ Wait for your turn."));
  const pos = Number(args[0]) - 1;
  if (!Number.isInteger(pos) || pos < 0 || pos > 8 || game.board[pos]) return send(sock, message, frame("𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐌𝐎𝐕𝐄 ⚠️", "┃ Choose an empty square from 1 to 9."));
  game.board[pos] = game.turn === 0 ? "❌" : "⭕";
  const result = winner(game.board);
  if (result) {
    active.delete(chatId(message));
    return send(sock, message, frame(result === "draw" ? "𝐃𝐑𝐀𝐖 🤝" : "𝐕𝐈𝐂𝐓𝐎𝐑𝐘 👑", `${boardText(game.board)}\n\n┃ ${result === "draw" ? "A fair draw!" : game.names[game.board.indexOf(result)] + " wins the match!"}\n┃ ♛ .tictactoe — rematch`));
  }
  game.turn = 1 - game.turn;
  send(sock, message, frame("𝐓𝐈𝐂-𝐓𝐀𝐂-𝐓𝐎𝐄 🧩", `${boardText(game.board)}\n\n┃ Next: ${game.names[game.turn] || "Player 2"} (${game.turn ? "⭕" : "❌"})\n┃ ♛ .tttmove 1-9`));
});

register("numguess", ["numbergame"], "Start a number guessing round", async ({ sock, message }) => {
  sessions.set(chatId(message), { type:"number", secret:Math.floor(Math.random()*100)+1, tries:0, player:playerId(message) });
  send(sock, message, frame("𝐍𝐔𝐌𝐁𝐄𝐑 𝐇𝐔𝐍𝐓 🎯", "┃ A secret number from 1 to 100 is locked.\n┃ Guess it in chat!\n┃ ♛ .guess 1-100"));
});
register("guess", [], "Submit your number guess", async ({ sock, message, args }) => {
  const g=sessions.get(chatId(message)); const n=Number(args[0]);
  if(!g||g.type!=="number") return send(sock,message,frame("𝐍𝐎 𝐆𝐀𝐌𝐄 🎮","┃ Start with .numguess"));
  if(!Number.isInteger(n)||n<1||n>100) return send(sock,message,frame("𝐓𝐑𝐘 𝐀𝐆𝐀𝐈𝐍 ⚠️","┃ Enter a number from 1 to 100."));
  g.tries++;
  if(n===g.secret){sessions.delete(chatId(message));return send(sock,message,frame("𝐘𝐎𝐔 𝐖𝐎𝐍 👑",`┃ Correct! The number was ${n}.\n┃ Guesses used: ${g.tries}`));}
  send(sock,message,frame("𝐖𝐀𝐑𝐌 / 𝐂𝐎𝐋𝐃 🔎",`┃ ${n<g.secret?"Higher ⬆️":"Lower ⬇️"}\n┃ Guesses: ${g.tries}\n┃ ♛ .guess number`));
});

register("trivia", [], "Send a WhatsApp trivia question", async ({ sock, message }) => {
  const q=pick(trivia); sessions.set(chatId(message),{type:"answer",answer:q[1][0],question:q[0],player:playerId(message)});
  send(sock,message,frame("𝐑𝐎𝐘𝐀𝐋 𝐓𝐑𝐈𝐕𝐈𝐀 🧠",`┃ ${q[0]}\n┃\n┃ ♛ .answer your answer\n┃ One answer. One crown. 👑`));
});
register("answer", [], "Answer the current trivia question", async ({ sock, message, args }) => {
  const g=sessions.get(chatId(message)); if(!g||g.type!=="answer") return send(sock,message,frame("𝐍𝐎 𝐐𝐔𝐈𝐙 🎮","┃ Start with .trivia"));
  if(g.answer.split("|").some(a=>normalize(args.join(" "))===normalize(a))){sessions.delete(chatId(message));send(sock,message,frame("𝐂𝐎𝐑𝐑𝐄𝐂𝐓 👑",`┃ ${g.question}\n┃ Well played, ${nick(message)}!`));}
  else send(sock,message,frame("𝐍𝐎𝐓 𝐐𝐔𝐈𝐓𝐄 🤔","┃ Try another answer with .answer"));
});

register("scramble", [], "Send a scrambled word challenge", async ({ sock, message }) => {
  const word=pick(words); const mixed=word.split("").sort(()=>Math.random()-.5).join("");
  sessions.set(chatId(message),{type:"scramble",answer:word});
  send(sock,message,frame("𝐖𝐎𝐑𝐃 𝐒𝐂𝐑𝐀𝐌𝐁𝐋𝐄 🔠",`┃ Unscramble: 𝐃𝐄𝐂𝐎𝐃𝐄 ${mixed}\n┃ Hint: Royal / kingdom theme\n┃ ♛ .unscramble your answer`));
});
register("unscramble", [], "Answer a scrambled word", async ({ sock, message, args }) => {
  const g=sessions.get(chatId(message)); if(!g||g.type!=="scramble") return send(sock,message,frame("𝐍𝐎 𝐖𝐎𝐑𝐃 🎮","┃ Start with .scramble"));
  if(normalize(args.join(" "))===normalize(g.answer)){sessions.delete(chatId(message));send(sock,message,frame("𝐖𝐎𝐑𝐃 𝐌𝐀𝐒𝐓𝐄𝐑 👑",`┃ Correct! ${g.answer}`));}
  else send(sock,message,frame("𝐊𝐄𝐄𝐏 𝐓𝐑𝐘𝐈𝐍𝐆 🔠","┃ Not quite. Use .unscramble answer"));
});

register("hangman", ["hangmangame"], "Start a hangman word game", async ({ sock, message }) => {
  const word=pick(words).toLowerCase(); sessions.set(chatId(message),{type:"hangman",word,letters:[],wrong:0});
  send(sock,message,frame("𝐇𝐀𝐍𝐆𝐌𝐀𝐍 ⚔️",`┃ Word: ${word.replace(/[a-z]/g,"＿")}\n┃ Misses: 0/6\n┃ ♛ .hmguess letter`));
});
register("hmguess", [], "Guess a letter in hangman", async ({ sock, message, args }) => {
  const g=sessions.get(chatId(message)); if(!g||g.type!=="hangman") return send(sock,message,frame("𝐍𝐎 𝐇𝐀𝐍𝐆𝐌𝐀𝐍 🎮","┃ Start with .hangman"));
  const letter=normalize(args[0]).slice(0,1); if(!letter) return send(sock,message,frame("𝐋𝐄𝐓𝐓𝐄𝐑 𝐍𝐄𝐄𝐃𝐄𝐃 ⚠️","┃ Use .hmguess a"));
  if(g.letters.includes(letter)) return send(sock,message,frame("𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐓𝐑𝐈𝐄𝐃 🔁","┃ Pick a different letter."));
  g.letters.push(letter); if(!g.word.includes(letter))g.wrong++;
  const masked=g.word.split("").map(c=>g.letters.includes(c)?c:"＿").join(" ");
  if(!masked.includes("＿")||g.wrong>=6){sessions.delete(chatId(message));return send(sock,message,frame(!masked.includes("＿")?"𝐖𝐎𝐑𝐃 𝐒𝐀𝐕𝐄𝐃 👑":"𝐆𝐀𝐌𝐄 𝐎𝐕𝐄𝐑 ☠️",`┃ ${masked}\n┃ Answer: ${g.word}\n┃ Misses: ${g.wrong}/6`));}
  send(sock,message,frame("𝐇𝐀𝐍𝐆𝐌𝐀𝐍 ⚔️",`┃ ${masked}\n┃ Misses: ${g.wrong}/6\n┃ Tried: ${g.letters.join(", ")}\n┃ ♛ .hmguess letter`));
});

register("mathquiz", [], "Start a quick arithmetic challenge", async ({ sock, message }) => {
  const a=Math.floor(Math.random()*30)+5,b=Math.floor(Math.random()*20)+2; sessions.set(chatId(message),{type:"math",answer:a*b});
  send(sock,message,frame("𝐌𝐀𝐓𝐇 𝐀𝐑𝐄𝐍𝐀 ➗",`┃ Solve: ${a} × ${b} = ?\n┃ ♛ .mathans number`));
});
register("mathans", [], "Submit your math answer", async ({ sock, message, args }) => {
  const g=sessions.get(chatId(message)); if(!g||g.type!=="math")return send(sock,message,frame("𝐍𝐎 𝐌𝐀𝐓𝐇 𝐆𝐀𝐌𝐄 🎮","┃ Start with .mathquiz"));
  if(Number(args[0])===g.answer){sessions.delete(chatId(message));send(sock,message,frame("𝐌𝐀𝐓𝐇 𝐌𝐀𝐒𝐓𝐄𝐑 👑","┃ Correct answer!"));}else send(sock,message,frame("𝐖𝐑𝐎𝐍𝐆 𝐀𝐍𝐒𝐖𝐄𝐑 🤔","┃ Try again with .mathans"));
});

register("rps", ["rpsgame"], "Play rock paper scissors against King Bot", async ({ sock, message, args }) => {
  const user=normalize(args[0]); const choices=["rock","paper","scissors"]; const emoji={rock:"🪨",paper:"📄",scissors:"✂️"};
  if(!choices.includes(user))return send(sock,message,frame("𝐑𝐎𝐂𝐊 • 𝐏𝐀𝐏𝐄𝐑 • 𝐒𝐂𝐈𝐒𝐒𝐎𝐑𝐒 🎮","┃ ♛ .rps rock\n┃ ♛ .rps paper\n┃ ♛ .rps scissors"));
  const bot=pick(choices); const result=user===bot?"Draw 🤝":(user==="rock"&&bot==="scissors"||user==="paper"&&bot==="rock"||user==="scissors"&&bot==="paper")?"You win 👑":"King Bot wins ♛";
  send(sock,message,frame("𝐑𝐏𝐒 𝐀𝐑𝐄𝐍𝐀 ⚔️",`┃ You: ${emoji[user]} ${user}\n┃ King Bot: ${emoji[bot]} ${bot}\n┃\n┃ ${result}\n┃ ♛ .rps rock/paper/scissors`));
});
register("dice", [], "Roll a six-sided dice", async ({ sock, message }) => send(sock,message,frame("𝐑𝐎𝐘𝐀𝐋 𝐃𝐈𝐂𝐄 🎲",`┃ You rolled: ${["⚀","⚁","⚂","⚃","⚄","⚅"][Math.floor(Math.random()*6)]}\n┃ Try again: .dice`)));
register("coinflip", [], "Flip a coin", async ({ sock, message, args }) => {
  const result=Math.random()<.5?"heads":"tails"; const guess=normalize(args[0]);
  send(sock,message,frame("𝐂𝐎𝐈𝐍 𝐅𝐋𝐈𝐏 🪙",`┃ Result: ${result==="heads"?"👑 HEADS":"🌑 TAILS"}\n┃ ${guess?(guess===result?"You called it! 👑":"Not this time 🤭"):"Call it with .coinflip heads/tails"}`));
});
register("wyr", ["wouldyou"], "Drop a would-you-rather game prompt", async ({ sock, message }) => send(sock,message,frame("𝐖𝐎𝐔𝐋𝐃 𝐘𝐎𝐔 𝐑𝐀𝐓𝐇𝐄𝐑 🤔",`┃ ${pick(["Be able to fly 🪽 or become invisible 👻?","Have unlimited money 💰 or unlimited time ⏳?","Live in a castle 🏰 or on a private island 🏝️?","Always tell the truth 🗣️ or always know when someone lies 🕵️?"])}\n┃ Vote in the chat and tag a friend!`)));
register("wordchain", ["wcg"], "Start or continue a word chain", async ({ sock, message, args }) => {
  const word=normalize(args.join(" ")); const old=sessions.get(chatId(message));
  if(!word)return send(sock,message,frame("𝐖𝐎𝐑𝐃 𝐂𝐇𝐀𝐈𝐍 🔗",`┃ Start with any word.\n┃ Next player uses the last letter.\n┃ ♛ .wordchain royal`));
  if(old?.type==="chain"&&old.last!==word[0])return send(sock,message,frame("𝐂𝐇𝐀𝐈𝐍 𝐁𝐑𝐎𝐊𝐄𝐍 ⚠️",`┃ Your word must begin with “${old.last}”.`));
  sessions.set(chatId(message),{type:"chain",last:word[word.length-1]});
  send(sock,message,frame("𝐖𝐎𝐑𝐃 𝐂𝐇𝐀𝐈𝐍 🔗",`┃ ${nick(message)} played: ${word}\n┃ Next word starts with: ${word[word.length-1].toUpperCase()}\n┃ ♛ .wordchain word`));
});
register("endgame", [], "End the active WhatsApp game in this chat", async ({ sock, message }) => {
  active.delete(chatId(message)); sessions.delete(chatId(message));
  send(sock,message,frame("𝐆𝐀𝐌𝐄 𝐂𝐋𝐎𝐒𝐄𝐃 🏁","┃ The current game has been cleared.\n┃ ♛ .games to choose another."));
});
