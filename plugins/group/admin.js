import {
  registerCommand
} from "../../lib/command.js";

import {
  normalizeNumber,
  reply,
  unwrapMessage
} from "../../lib/message.js";


function getContext(
  message
) {

  const msg =
    unwrapMessage(
      message.message
    );


  for (
    const value of Object.values(msg)
  ) {

    if (
      value &&
      typeof value === "object" &&
      value.contextInfo
    ) {

      return value.contextInfo;
    }

  }


  return null;
}


async function resolveTarget(
  sock,
  message,
  args = []
) {

  const context =
    getContext(message);


  const mention =
    context
      ?.mentionedJid
      ?.[0];


  if (mention) {

    return mention;
  }


  if (
    context?.participant
  ) {

    return context.participant;
  }


  const number =
    (args[0] || "")
      .replace(
        /[^0-9]/g,
        ""
      );


  if (
    number.length < 7
  ) {

    return null;
  }


  try {

    const result =
      await sock.onWhatsApp(
        number
      );


    return (
      result?.[0]?.jid ||
      `${number}@s.whatsapp.net`
    );

  } catch {

    return `${number}@s.whatsapp.net`;
  }
}


function participants(
  metadata
) {

  return (
    metadata?.participants ||
    []
  );
}


registerCommand(
  {
    name: "groupinfo",
    category: "group",
    groupOnly: true,
    description: "Show group information"
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {

    const meta =
      groupMetadata ||
      await sock.groupMetadata(
        message.key.remoteJid
      );


    const admins =
      participants(meta)
        .filter(
          p => p.admin
        );


    await reply(
      sock,
      message,

`👥 *GROUP INFO*

📛 Name:
${meta.subject}

👤 Members:
${meta.participants.length}

👑 Admins:
${admins.length}

🆔 JID:
${meta.id}

📝 Description:
${meta.desc || "None"}`
    );
  }
);


registerCommand(
  {
    name: "group",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true,
    description: "Open or close group"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const option =
      (
        args[0] || ""
      ).toLowerCase();


    if (
      option === "open"
    ) {

      await sock.groupSettingUpdate(
        message.key.remoteJid,
        "not_announcement"
      );


      return reply(
        sock,
        message,
        "🔓 Group opened."
      );
    }


    if (
      option === "close"
    ) {

      await sock.groupSettingUpdate(
        message.key.remoteJid,
        "announcement"
      );


      return reply(
        sock,
        message,
        "🔒 Group closed."
      );
    }


    await reply(
      sock,
      message,

`.group open
.group close`
    );
  }
);


registerCommand(
  {
    name: "link",
    aliases: ["grouplink"],
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true,
    description: "Get group invite link"
  },

  async ({
    sock,
    message
  }) => {

    const code =
      await sock.groupInviteCode(
        message.key.remoteJid
      );


    await reply(
      sock,
      message,

      `🔗 https://chat.whatsapp.com/${code}`
    );
  }
);


registerCommand(
  {
    name: "revoke",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true,
    description: "Reset group invite link"
  },

  async ({
    sock,
    message
  }) => {

    await sock.groupRevokeInvite(
      message.key.remoteJid
    );


    await reply(
      sock,
      message,
      "✅ Group invite link revoked."
    );
  }
);


registerCommand(
  {
    name: "invite",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true,
    description: "Send group invite to user"
  },

  async ({
    sock,
    message,
    args
  }) => {

    const target =
      await resolveTarget(
        sock,
        message,
        args
      );


    if (!target) {

      return reply(
        sock,
        message,
        "❌ Reply, mention, or provide a number."
      );
    }


    const code =
      await sock.groupInviteCode(
        message.key.remoteJid
      );


    await sock.sendMessage(
      target,

      {
        text:
          `You have been invited to a WhatsApp group:\n\nhttps://chat.whatsapp.com/${code}`
      }
    );


    await reply(
      sock,
      message,
      "✅ Invitation sent."
    );
  }
);


registerCommand(
  {
    name: "members",
    category: "group",
    groupOnly: true,
    description: "Show group members"
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {

    const meta =
      groupMetadata ||
      await sock.groupMetadata(
        message.key.remoteJid
      );


    const people =
      participants(meta);


    const lines =
      people
        .slice(0, 150)
        .map(
          (
            participant,
            index
          ) =>
            `${index + 1}. @${normalizeNumber(participant.id)}`
        );


    await sock.sendMessage(
      message.key.remoteJid,

      {
        text:
`👥 *GROUP MEMBERS (${people.length})*

${lines.join("\n")}`,

        mentions:
          people
            .slice(0, 150)
            .map(
              p => p.id
            )
      },

      {
        quoted: message
      }
    );
  }
);


registerCommand(
  {
    name: "admins",
    category: "group",
    groupOnly: true,
    description: "Show group admins"
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {

    const meta =
      groupMetadata ||
      await sock.groupMetadata(
        message.key.remoteJid
      );


    const admins =
      participants(meta)
        .filter(
          p => p.admin
        );


    const text =
      admins
        .map(
          (
            admin,
            index
          ) =>
            `${index + 1}. @${normalizeNumber(admin.id)}`
        )
        .join("\n");


    await sock.sendMessage(
      message.key.remoteJid,

      {
        text:
`👑 *GROUP ADMINS*

${text}`,

        mentions:
          admins.map(
            admin => admin.id
          )
      },

      {
        quoted: message
      }
    );
  }
);


async function participantAction(
  action,
  success,
  context
) {

  const {
    sock,
    message,
    args
  } =
    context;


  const target =
    await resolveTarget(
      sock,
      message,
      args
    );


  if (!target) {

    return reply(
      sock,
      message,

      "❌ Reply, mention, or provide a WhatsApp number."
    );
  }


  await sock.groupParticipantsUpdate(
    message.key.remoteJid,
    [target],
    action
  );


  await reply(
    sock,
    message,
    success
  );
}


registerCommand(
  {
    name: "add",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  context =>
    participantAction(
      "add",
      "✅ Add request sent.",
      context
    )
);


registerCommand(
  {
    name: "kick",
    aliases: ["remove"],
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  context =>
    participantAction(
      "remove",
      "✅ Member removed.",
      context
    )
);

registerCommand(
  {
    name: "kickprefix",
    aliases: ["kickcode", "kickcountry"],
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true,
    description: "Remove non-admin members whose phone numbers start with a country code"
  },
  async ({ sock, message, args, groupMetadata }) => {
    const jid = message.key.remoteJid;
    const prefixes = [...new Set(args.join(" ").split(/[ ,]+/).map(value => {
      const digits = value.replace(/[^0-9]/g, "");
      return digits.startsWith("00") ? digits.slice(2) : digits;
    }).filter(value => value.length >= 1 && value.length <= 4))];
    if (!prefixes.length) return reply(sock, message, "Usage: .kickprefix 234 OR .kickprefix 234,96,99");

    const meta = groupMetadata || await sock.groupMetadata(jid);
    const people = participants(meta);
    const botIds = [sock.user?.id, sock.user?.jid, sock.user?.phoneNumber, sock.user?.lid].filter(Boolean).map(String);
    const protectedMember = person => {
      const ids = [person.id, person.jid, person.phoneNumber, person.lid].filter(Boolean).map(String);
      return Boolean(person.admin) || ids.some(id => botIds.includes(id));
    };
    const phoneOf = person => {
      const candidates = [person.phoneNumber, person.id, person.jid].filter(Boolean).map(String);
      const phoneJid = candidates.find(value => value.endsWith("@s.whatsapp.net"));
      const bare = phoneJid || candidates.find(value => /^\+?\d{7,15}$/.test(value)) || "";
      return bare.split("@")[0].replace(/:\d+(?::\d+)?$/, "").replace(/\D/g, "");
    };
    const targets = people.filter(person => {
      if (protectedMember(person)) return false;
      const number = phoneOf(person);
      return number && prefixes.some(code => number.startsWith(code));
    });
    if (!targets.length) return reply(sock, message, "No removable non-admin members matched: +" + prefixes.join(", +") + ".");

    const removed = [], failed = [];
    for (let i = 0; i < targets.length; i += 10) {
      const batch = targets.slice(i, i + 10);
      try {
        const result = await sock.groupParticipantsUpdate(jid, batch.map(person => person.id), "remove");
        for (let j = 0; j < batch.length; j++) {
          const status = result?.[j]?.status;
          if (status === 200 || status === "200") removed.push(batch[j].id);
          else failed.push(batch[j].id);
        }
      } catch { failed.push(...batch.map(person => person.id)); }
    }
    await sock.sendMessage(jid, { text: [
      "🛡️ Country-code moderation",
      "Matched: +" + prefixes.join(", +"),
      "Removed: " + removed.length,
      "Failed: " + failed.length,
      "Admins and King Bot were protected."
    ].join("\n") }, { quoted: message });
  }
);

registerCommand(
  {
    name: "promote",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  context =>
    participantAction(
      "promote",
      "👑 Member promoted.",
      context
    )
);


registerCommand(
  {
    name: "demote",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  context =>
    participantAction(
      "demote",
      "✅ Admin demoted.",
      context
    )
);


const TAG_EMOJIS = [
  "🌺",
  "🌸",
  "🌹",
  "🌷",
  "🌻",
  "🌼",
  "🪷",
  "💐",
  "🥀"
];

async function tagUsers(
  sock,
  message,
  people
) {
  const mentionJids = [
    ...new Set(
      people
        .map(person => person.id)
        .filter(jid => typeof jid === "string" && jid.includes("@"))
    )
  ];

  if (!mentionJids.length) return;

  const flower = TAG_EMOJIS[
    Math.floor(Math.random() * TAG_EMOJIS.length)
  ];

  await sock.sendMessage(
    message.key.remoteJid,
    {
      text: flower + "...",
      mentions: mentionJids
    }
  );
}

async function tagEachUser(
  sock,
  message,
  people
) {
  const mentionJids = [
    ...new Set(
      people
        .map(person => person.id)
        .filter(jid => typeof jid === "string" && jid.includes("@"))
    )
  ];

  if (!mentionJids.length) return;

  // One separate message per member makes WhatsApp render only that
  // recipient's own contact name as the mention.
  for (const jid of mentionJids) {
    const flower = TAG_EMOJIS[
      Math.floor(Math.random() * TAG_EMOJIS.length)
    ];
    const mentionId = normalizeNumber(jid) || jid.split("@")[0];
    const send = sock.sendMessageUnformatted || sock.sendMessage;

    await send(
      message.key.remoteJid,
      {
        text: `${flower}... @${mentionId}`,
        mentions: [jid]
      }
    );
  }
}


registerCommand(
  {
    name: "tagall",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    description: "Mention all group members silently with one flower emoji"
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {
    const unformattedSock = {
      sendMessage: (sock.sendMessageUnformatted || sock.sendMessage).bind(sock)
    };
    await tagUsers(
      unformattedSock,
      message,
      participants(groupMetadata)
    );
  }
);


registerCommand(
  {
    name: "hidetag",
    category: "group",
    groupOnly: true,
    adminOnly: true
  },

  async ({
    sock,
    message,
    args,
    groupMetadata
  }) => {

    const people =
      participants(
        groupMetadata
      );


    const text =
      args.join(" ").trim() ||
      "📢 Attention everyone";


    await tagUsers(
      sock,
      message,
      people,
      text
    );
  }
);


registerCommand(
  {
    name: "tag",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    description: "Mention all group members with one random emoji"
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {
    await tagEachUser(
      sock,
      message,
      participants(groupMetadata)
    );
  }
);


registerCommand(
  {
    name: "ptag",
    aliases: ["personaltag"],
    category: "group",
    groupOnly: true,
    adminOnly: true,
    description: "Send a personalised message mentioning each group member separately"
  },

  async ({
    sock,
    message,
    args,
    groupMetadata
  }) => {
    const body = args.join(" ").trim();
    if (!body) {
      return reply(
        sock,
        message,
        "Usage: .ptag Your message here"
      );
    }

    const people = participants(groupMetadata);
    const mentionJids = [
      ...new Set(
        people
          .map(person => person.id)
          .filter(jid => typeof jid === "string" && jid.includes("@"))
      )
    ];

    if (!mentionJids.length) {
      return reply(sock, message, "No group members were found to mention.");
    }

    const send = sock.sendMessageUnformatted || sock.sendMessage;
    let sent = 0;
    let failed = 0;

    // Send one message per participant, with only that participant in
    // the mentions array. This avoids exposing a visible list of all IDs.
    for (const jid of mentionJids) {
      const mentionId = normalizeNumber(jid) || jid.split("@")[0];
      try {
        await send.call(sock, message.key.remoteJid, {
          text: body + "\\n\\n@"+mentionId,
          mentions: [jid]
        });
        sent++;
      } catch {
        failed++;
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }

    await reply(
      sock,
      message,
      "✅ Personal tag finished.\\nMembers targeted: " + mentionJids.length +
      "\\nMessages sent: " + sent +
      (failed ? "\\nFailed: " + failed : "")
    );
  }
);


registerCommand(
  {
    name: "tagadmins",
    category: "group",
    groupOnly: true
  },

  async ({
    sock,
    message,
    groupMetadata
  }) => {

    const admins =
      participants(
        groupMetadata
      ).filter(
        p => p.admin
      );


    const text =
      admins
        .map(
          p =>
            `@${normalizeNumber(p.id)}`
        )
        .join(" ");


    await tagUsers(
      sock,
      message,
      admins,

      `👑 *ADMINS*\n\n${text}`
    );
  }
);


registerCommand(
  {
    name: "setdesc",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  async ({
    sock,
    message,
    args
  }) => {

    const description =
      args.join(" ").trim();


    if (!description) {

      return reply(
        sock,
        message,
        "Usage: .setdesc new group description"
      );
    }


    await sock.groupUpdateDescription(
      message.key.remoteJid,
      description
    );


    await reply(
      sock,
      message,
      "✅ Group description updated."
    );
  }
);


registerCommand(
  {
    name: "disappearing",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  async ({
    sock,
    message,
    args
  }) => {

    const option =
      (
        args[0] ||
        ""
      ).toLowerCase();


    const durations = {

      off: 0,

      "24h": 86400,

      "7d": 604800,

      "90d": 7776000

    };


    if (
      durations[option] ===
      undefined
    ) {

      return reply(
        sock,
        message,

`.disappearing off
.disappearing 24h
.disappearing 7d
.disappearing 90d`
      );
    }


    await sock.groupToggleEphemeral(
      message.key.remoteJid,
      durations[option]
    );


    await reply(
      sock,
      message,
      `⏳ Disappearing messages: ${option}`
    );
  }
);


registerCommand(
  {
    name: "mute",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  async ({
    sock,
    message
  }) => {

    await sock.groupSettingUpdate(
      message.key.remoteJid,
      "announcement"
    );


    await reply(
      sock,
      message,
      "🔒 Group muted."
    );
  }
);


registerCommand(
  {
    name: "unmute",
    category: "group",
    groupOnly: true,
    adminOnly: true,
    botAdminOnly: true
  },

  async ({
    sock,
    message
  }) => {

    await sock.groupSettingUpdate(
      message.key.remoteJid,
      "not_announcement"
    );


    await reply(
      sock,
      message,
      "🔓 Group unmuted."
    );
  }
);
