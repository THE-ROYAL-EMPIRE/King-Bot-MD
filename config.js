import { dirname } from "path";

const SESSION_PATH =
  process.env.SESSION_PATH ||
  "./session";

const PHONE_NUMBER =
  (process.env.PHONE_NUMBER || "")
    .replace(/[^0-9]/g, "");

const OWNER_NUMBER =
  (
    process.env.OWNER_NUMBER ||
    "2347053098253"
  ).replace(/[^0-9]/g, "");

export const config = {

  BOT_NAME:
    process.env.BOT_NAME ||
    "♛ 𝐊𝐈𝐍𝐆 𝐁𝐎𝐓 🦁",

  PREFIX:
    process.env.PREFIX ||
    ".",

  PHONE_NUMBER,

  OWNER_NUMBER,

  SESSION_PATH,

  DATA_PATH:
    process.env.DATA_PATH ||
    dirname(SESSION_PATH),

  MODE:
    "private",

  VERSION:
    "3.0.0"
};
