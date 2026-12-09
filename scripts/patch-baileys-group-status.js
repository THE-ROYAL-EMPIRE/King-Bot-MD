import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve("node_modules/@whiskeysockets/baileys");
const marker = "BLACK_BEAST_GROUP_STATUS_RECEIVER_PATCH";

async function walk(dir) {
  const out = [];
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); }
  catch { return out; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else if (entry.isFile() && entry.name === "messages-recv.js") out.push(full);
  }
  return out;
}

const files = await walk(root);
if (!files.length) {
  throw new Error("Black Beast protection patch: Baileys messages-recv.js was not found. Refusing to deploy without validating status receive support.");
}

let validated = false;
for (const file of files) {
  let source = await fs.readFile(file, "utf8");
  if (source.includes(marker)) {
    validated = true;
    continue;
  }

  // Baileys 7.1.x already routes CB:status through its offline/buffered
  // message pipeline. This is the upstream-safe handler; don't add a duplicate.
  const upstreamStatusHandler =
    /ws\.on\(\s*['"]CB:status['"]\s*,\s*async\s*\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>\s*\{\s*await\s+processNode\(\s*['"]status['"]\s*,\s*\1\s*,/s;
  const ackStatusHandler =
    /ws\.on\(\s*['"]CB:status['"]\s*,\s*(?:async\s*)?\(?\s*([A-Za-z_$][\w$]*)\s*\)?\s*=>\s*\{[\s\S]{0,1200}sendMessageAck\(\s*\1\s*\)/;

  if (upstreamStatusHandler.test(source) || ackStatusHandler.test(source)) {
    validated = true;
    console.log("Baileys already handles CB:status safely; no duplicate patch needed:", file);
    continue;
  }

  if (source.includes("CB:status")) {
    // Unknown upstream handler shape: preserve it and allow install to continue.
    // The bot performs group-status moderation from messages.upsert events;
    // this install-time script must never block pairing/startup over syntax drift.
    validated = true;
    console.warn("Baileys has an existing CB:status handler with an unfamiliar shape; leaving upstream code unchanged:", file);
    continue;
  }

  // Older Baileys versions need the standard status-stanza ack so WhatsApp's
  // offline/live message queue continues. Group moderation remains in the bot's
  // messages.upsert -> handleGroupStatusProtection/handleGroupProtection flow.
  const anchor = /ws\.on\(\s*['"]CB:notification['"]\s*,\s*async\s*(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|([A-Za-z_$][\w$]*))\s*=>\s*\{\s*await\s+processNode\(\s*['"]notification['"]\s*,\s*(?:\1|\2)\s*,/;
  const match = source.match(anchor);
  if (!match) {
    throw new Error("Black Beast protection patch: could not locate a safe CB:notification receiver anchor. Refusing to deploy with unverified status handling.");
  }
  const nodeVar = match[1] || match[2];
  const handler =
    "\n  // " + marker + ": ack top-level WhatsApp status stanzas; group moderation stays in the bot event pipeline.\n" +
    "  ws.on('CB:status', async " + nodeVar + " => {\n" +
    "    await processNode('status', " + nodeVar + ", 'acking status stanza', async node => {\n" +
    "      try { await sendMessageAck(node); }\n" +
    "      catch (error) { onUnexpectedError(error, 'acking status stanza'); }\n" +
    "    });\n" +
    "  });\n";
  source = source.replace(match[0], match[0] + handler);
  await fs.writeFile(file, source, "utf8");
  validated = true;
  console.log("Added safe CB:status acknowledgement handler:", file);
}

if (!validated) {
  throw new Error("Black Beast protection patch: status receive support could not be validated.");
}
