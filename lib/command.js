import {
  readdir
} from "fs/promises";

import {
  join
} from "path";

import {
  pathToFileURL
} from "url";

import {
  settings,
  saveSettings
} from "./database.js";


const commands = [];


export function registerCommand(
  options,
  handler
) {

  if (!options?.name) {

    throw new Error(
      "Command must have a name."
    );
  }

  if (
    typeof handler !==
    "function"
  ) {

    throw new Error(
      `Handler missing for ${options.name}`
    );
  }


  const command = {

    name:
      options.name
        .toLowerCase(),

    aliases:
      (
        options.aliases ||
        []
      ).map(
        alias =>
          alias.toLowerCase()
      ),

    category:
      options.category ||
      "general",

    description:
      options.description ||
      "No description",

    ownerOnly:
      Boolean(
        options.ownerOnly
      ),

    groupOnly:
      Boolean(
        options.groupOnly
      ),

    adminOnly:
      Boolean(
        options.adminOnly
      ),

    botAdminOnly:
      Boolean(
        options.botAdminOnly
      ),

    handler
  };


  const existing =
    commands.find(
      cmd =>
        cmd.name ===
        command.name
    );


  if (existing) {

    throw new Error(
      `Duplicate command: ${command.name}`
    );
  }


  commands.push(command);

}


export function getEffectiveCommandName(command) {
  return String(settings.commandNames?.[command.name] || command.name).toLowerCase();
}


export function renameCommand(oldName, newName) {
  const clean = value => String(value || "").trim().replace(/^\\./u, "");
  const oldKey = clean(oldName).toLowerCase();
  const nextName = clean(newName);

  if (!oldKey) throw new Error("Enter the command's current name.");
  if (!nextName || /\\s/u.test(nextName) || [...nextName].length > 24 ||
      /[\\u0000-\\u001f\\u007f]/u.test(nextName)) {
    throw new Error("New command name must be one word or emoji (up to 24 characters).");
  }

  let target = commands.find(command => getEffectiveCommandName(command) === oldKey);
  if (!target) target = commands.find(command => command.name === oldKey);
  if (!target) target = commands.find(command => command.aliases.includes(oldKey));
  if (!target) throw new Error("I couldn't find that command. Check the menu for its current name.");
  if (target.name === "command") throw new Error("The command-renaming command itself cannot be renamed.");

  const normalizedNext = nextName.toLowerCase();
  const collision = commands.find(command =>
    command !== target &&
    (getEffectiveCommandName(command) === normalizedNext ||
     command.name === normalizedNext ||
     command.aliases.includes(normalizedNext))
  );
  if (collision || target.aliases.includes(normalizedNext)) {
    throw new Error("That name is already used by a command or one of its aliases.");
  }

  settings.commandNames = settings.commandNames || {};
  if (normalizedNext === target.name) delete settings.commandNames[target.name];
  else settings.commandNames[target.name] = normalizedNext;
  saveSettings(settings);
  return { oldName: oldKey, newName: getEffectiveCommandName(target), commandName: target.name };
}


export function findCommand(name) {
  const search = String(name || "").toLowerCase();
  return commands.find(command => {
    const effectiveName = getEffectiveCommandName(command);
    if (effectiveName === search) return true;
    // Once renamed, the former primary name is deliberately disabled.
    if (effectiveName !== command.name && command.name === search) return false;
    return command.aliases.includes(search);
  });
}


export function getCommands() {
  return commands.map(command => ({
    ...command,
    name: getEffectiveCommandName(command),
    aliases: command.aliases.filter(alias =>
      !(getEffectiveCommandName(command) !== command.name && alias === command.name)
    )
  }));
}


async function loadDirectory(
  directory
) {

  let entries;

  try {

    entries =
      await readdir(
        directory,
        {
          withFileTypes: true
        }
      );

  } catch {

    return;
  }


  for (
    const entry of entries
  ) {

    const fullPath =
      join(
        directory,
        entry.name
      );


    if (
      entry.isDirectory()
    ) {

      await loadDirectory(
        fullPath
      );

      continue;
    }


    if (
      !entry.name
        .endsWith(".js")
    ) {

      continue;
    }


    try {

      await import(
        pathToFileURL(
          fullPath
        ).href
      );

      console.log(
        `✅ Plugin loaded: ${entry.name}`
      );

    } catch (error) {

      console.log(
        `❌ Plugin failed: ${entry.name}`
      );

      console.log(
        error?.message ||
        error
      );

    }

  }

}


export async function loadPlugins() {

  const pluginPath =
    join(
      process.cwd(),
      "plugins"
    );


  await loadDirectory(
    pluginPath
  );


  console.log(
    `🧩 ${commands.length} commands loaded`
  );

}
