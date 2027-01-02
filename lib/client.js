import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";

import pino from "pino";

import fs from "fs";
import path from "path";

import {
  config
} from "../config.js";
import { formatKingBotText } from "./message.js";


/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   KING BOT WHATSAPP CLIENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

export async function createClient() {

  /*
    Railway:
    Set SESSION_PATH=/data/auth_info
    when using a Railway Volume.

    Local fallback:
    ./auth_info
  */

  const sessionPath =
    process.env.SESSION_PATH ||
    config.SESSION_PATH ||
    "./auth_info";


  /*
    Make sure the authentication
    directory exists.
  */

  // One-time clean authentication reset requested for Render recovery.
  // Persistent marker prevents deleting fresh credentials on every restart.
  if (String(process.env.RESET_AUTH_ON_START || "").toLowerCase() === "true") {
    const resetMarker = path.join(path.dirname(path.resolve(sessionPath)), ".kingbot-auth-reset-done");
    if (!fs.existsSync(resetMarker)) {
      console.log("🧹 One-time reset: clearing old WhatsApp auth files before fresh pairing.");
      fs.rmSync(path.resolve(sessionPath), { recursive: true, force: true });
      fs.mkdirSync(path.resolve(sessionPath), { recursive: true });
      fs.writeFileSync(resetMarker, new Date().toISOString(), "utf8");
    } else {
      console.log("🔐 One-time auth reset already completed; preserving current session.");
    }
  }

  if (!fs.existsSync(sessionPath)) {

    fs.mkdirSync(
      sessionPath,
      {
        recursive: true
      }
    );

  }


  console.log("");
  console.log(
    "🔐 WhatsApp authentication path:"
  );

  console.log(
    path.resolve(sessionPath)
  );

  console.log("");


  /*
    Load / create WhatsApp credentials.
  */

  const {
    state,
    saveCreds
  } =
    await useMultiFileAuthState(
      sessionPath
    );


  /*
    Get the latest compatible
    WhatsApp Web version.
  */

  let version;

  try {

    const latest =
      await fetchLatestBaileysVersion();

    version =
      latest.version;

    console.log(
      `📦 Baileys version: ${version.join(".")}`
    );

  } catch (error) {

    console.log(
      "⚠️ Could not fetch latest Baileys version."
    );

    console.log(
      "⚠️ Using Baileys default version."
    );

  }


  /*
    Socket configuration.
  */

  const socketOptions = {

    auth: state,

    logger:
      pino({
        level: "silent"
      }),

    browser:
      Browsers.macOS(
        "Chrome"
      ),

    markOnlineOnConnect:
      false,

    syncFullHistory:
      true,

    generateHighQualityLinkPreview:
      false

  };


  /*
    Only add version when it was
    successfully retrieved.
  */

  if (version) {

    socketOptions.version =
      version;

  }


  const sock =
    makeWASocket(
      socketOptions
    );

  // Format every outgoing bot text and caption consistently.
  const originalSendMessage = sock.sendMessage.bind(sock);
  sock.sendMessage = (jid, content, options) => {
    if (!content || typeof content !== "object") {
      return originalSendMessage(jid, content, options);
    }
    const outgoing = { ...content };
    if (typeof outgoing.text === "string") outgoing.text = formatKingBotText(outgoing.text);
    if (typeof outgoing.caption === "string") outgoing.caption = formatKingBotText(outgoing.caption);
    return originalSendMessage(jid, outgoing, options);
  };


  /*
    SAVE AUTHENTICATION CREDENTIALS
    EVERY TIME THEY CHANGE.
  */

  sock.ev.on(
    "creds.update",
    async () => {

      try {

        await saveCreds();

        console.log(
          "💾 WhatsApp session saved."
        );

      } catch (error) {

        console.log(
          "❌ Failed to save WhatsApp session:",
          error?.message ||
          error
        );

      }

    }
  );


  /*
    CONNECTION MONITOR
  */

  sock.ev.on(
    "connection.update",

    ({
      connection,
      lastDisconnect
    }) => {

      if (
        connection ===
        "connecting"
      ) {

        console.log(
          "🔄 WhatsApp connecting..."
        );

      }


      if (
        connection ===
        "open"
      ) {

        console.log("");
        console.log(
          "━━━━━━━━━━━━━━━━━━━━━━━━━━"
        );
        console.log(
          "✅ WHATSAPP CONNECTED"
        );
        console.log(
          "🪼 KING BOT MD IS ONLINE"
        );
        console.log(
          "━━━━━━━━━━━━━━━━━━━━━━━━━━"
        );
        console.log("");

      }


      if (
        connection ===
        "close"
      ) {

        const statusCode =
          lastDisconnect
            ?.error
            ?.output
            ?.statusCode;


        console.log("");
        console.log(
          `⚠️ WhatsApp connection closed: ${
            statusCode ||
            "unknown"
          }`
        );


        if (
          statusCode ===
          DisconnectReason.loggedOut
        ) {

          console.log(
            "❌ WhatsApp session is logged out."
          );

          console.log(
            "🔐 A new pairing is required."
          );

        }

      }

    }
  );


  /*
    RETURN CLIENT
  */

  return {

    sock,

    state

  };

        }
