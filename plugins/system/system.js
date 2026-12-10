import {
  registerCommand
} from "../../lib/command.js";

import {
  reply
} from "../../lib/message.js";

import * as os from "node:os";


const errors = [];


function rememberError(
  type,
  error
) {

  errors.push({

    type,

    message:
      error?.message ||
      String(error),

    time:
      new Date()
        .toISOString()

  });


  while (
    errors.length > 10
  ) {

    errors.shift();
  }
}


process.on(
  "uncaughtException",
  error =>
    rememberError(
      "Exception",
      error
    )
);


process.on(
  "unhandledRejection",
  error =>
    rememberError(
      "Rejection",
      error
    )
);


function formatBytes(
  bytes
) {

  return (
    bytes /
    1024 /
    1024
  ).toFixed(1) + " MB";
}


function uptime() {

  const seconds =
    Math.floor(
      process.uptime()
    );


  const days =
    Math.floor(
      seconds / 86400
    );


  const hours =
    Math.floor(
      (
        seconds % 86400
      ) / 3600
    );


  const minutes =
    Math.floor(
      (
        seconds % 3600
      ) / 60
    );


  return (
    `${days}d ${hours}h ${minutes}m`
  );
}


registerCommand(
  {
    name: "platform",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,

`💻 *PLATFORM*

OS: ${process.platform}
Architecture: ${process.arch}
Hostname: ${os.hostname()}`
    );
  }
);


registerCommand(
  {
    name: "node",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,
      `🟩 Node.js ${process.version}`
    );
  }
);


registerCommand(
  {
    name: "memory",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    const data =
      process.memoryUsage();


    await reply(
      sock,
      message,

`🧠 *MEMORY*

RSS: ${formatBytes(data.rss)}
Heap Used: ${formatBytes(data.heapUsed)}
Heap Total: ${formatBytes(data.heapTotal)}
System Free: ${formatBytes(os.freemem())}`
    );
  }
);


registerCommand(
  {
    name: "cpu",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    const cpus =
      os.cpus();


    const load =
      os.loadavg();


    await reply(
      sock,
      message,

`🖥️ *CPU*

Cores: ${cpus.length}
Model: ${cpus[0]?.model || "Unknown"}
Load: ${load.map(v => v.toFixed(2)).join(" / ")}`
    );
  }
);


registerCommand(
  {
    name: "health",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,

`💚 *KING BOT HEALTH*

WhatsApp: ${sock.user ? "CONNECTED ✅" : "DISCONNECTED ❌"}
Runtime: ${uptime()}
Node: ${process.version}
Memory: ${formatBytes(process.memoryUsage().rss)}
Errors Stored: ${errors.length}`
    );
  }
);


registerCommand(
  {
    name: "session",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,

`🔐 *SESSION*

Status:
${sock.user ? "CONNECTED ✅" : "NOT CONNECTED ❌"}

Session credentials are never displayed in chat.`
    );
  }
);


registerCommand(
  {
    name: "connection",
    category: "system"
  },

  async ({
    sock,
    message
  }) => {

    await reply(
      sock,
      message,

`📡 Connection:
${sock.user ? "ONLINE ✅" : "OFFLINE ❌"}`
    );
  }
);


registerCommand(
  {
    name: "errors",
    aliases: ["logs"],
    category: "system",
    ownerOnly: true
  },

  async ({
    sock,
    message
  }) => {

    if (!errors.length) {

      return reply(
        sock,
        message,
        "✅ No stored runtime errors."
      );
    }


    const text =
      errors
        .map(
          (
            error,
            index
          ) =>
`${index + 1}. ${error.type}
${error.time}
${error.message}`
        )
        .join("\n\n");


    await reply(
      sock,
      message,

`⚠️ *RECENT ERRORS*

${text}`
    );
  }
);
