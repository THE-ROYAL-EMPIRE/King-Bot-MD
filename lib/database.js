import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync
} from "fs";

import {
  join
} from "path";

import {
  config
} from "../config.js";


const SETTINGS_FILE =
  join(
    config.DATA_PATH,
    "settings.json"
  );


const defaults = {

  mode:
    config.MODE,

  modeInitialized:
    true,

  prefix:
    config.PREFIX,

  botName:
    config.BOT_NAME,

  menuImage:
    process.env.MENU_IMAGE_URL ||
    "https://raw.githubusercontent.com/THE-ROYAL-EMPIRE/Black-Beast-MD-Bot/main/assets/menu.jpg",

  aliveImage:
    process.env.ALIVE_IMAGE_URL ||
    "",

  commandNames: {},

  statusModeration:
    true,

  autoViewStatus:
    true,

  autoReactStatus:
    true,

  statusEmoji:
    "random",

  autoRead:
    false,

  autoTyping:
    false,

  autoRecording:
    false,

  autoReactMsg:
    false

};


function ensureStorage() {

  if (
    !existsSync(
      config.DATA_PATH
    )
  ) {

    mkdirSync(
      config.DATA_PATH,
      {
        recursive: true
      }
    );

  }

}


export function loadSettings() {

  ensureStorage();


  if (
    !existsSync(
      SETTINGS_FILE
    )
  ) {

    saveSettings(
      defaults
    );


    return {
      ...defaults
    };
  }


  try {

    const stored =
      JSON.parse(
        readFileSync(
          SETTINGS_FILE,
          "utf8"
        )
      );


    const loaded = { ...defaults, ...stored };
    if (!stored.modeInitialized) {
      loaded.mode = config.MODE;
      loaded.modeInitialized = true;
      saveSettings(loaded);
    }
    return loaded;

  } catch {

    return {
      ...defaults
    };
  }

}


export function saveSettings(
  settings
) {

  ensureStorage();


  writeFileSync(

    SETTINGS_FILE,

    JSON.stringify(
      settings,
      null,
      2
    )

  );

}


export const settings =
  loadSettings();
