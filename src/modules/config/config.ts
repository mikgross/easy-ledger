import * as os from "os";
import * as path from "path";
import * as fs from "fs";
import {
  CONFIG_DIR_NAME,
  CONFIG_FILE_NAME,
  CONFIG_DIR_NAME,
  LEDGER_SUBDIR_NAME,
} from "./constants.js";

interface Ledger {
  name: string;
  path: string;
}

interface Config {
  ledgers?: Ledger[];
  activeLedger?: string;
  [key: string]: any;
}

/**
 * Gets the full path to the configuration file in the user's home directory.
 * @returns The absolute path to the config file.
 */
export function getConfigPath(): string {
  const homeDir = os.homedir();
  const configDir = path.join(homeDir, CONFIG_DIR_NAME);

  // Ensure the ~/.ledger-cli directory exists
  if (!fs.existsSync(configDir)) {
    console.log(
      `Configuration directory not found at ${configDir}. Creating...`,
    );
    fs.mkdirSync(configDir, { recursive: true });
    console.log(`Created configuration directory at ${configDir}`);
  }

  // ensure the config.json file exists
  const configFilePath = path.join(configDir, CONFIG_FILE_NAME);
  if (!fs.existsSync(configFilePath)) {
    console.log(
      `Configuration file not found at ${configFilePath}. Creating...`,
    );
    fs.writeFileSync(configFilePath, JSON.stringify({ ledgers: [] }));
    console.log(`Created configuration file at ${configFilePath}`);
  }

  return path.join(configDir, CONFIG_FILE_NAME);
}

/**
 * Reads the configuration file.
 * @returns The configuration object.
 */
export function readConfigFile(): Config {
  const configPath = getConfigPath();
  const configFile = fs.readFileSync(configPath, "utf-8");
  return JSON.parse(configFile);
}

/**
 * Writes to the configuration file.
 * @param config The configuration object to write.
 */
export function writeConfigFile(config: Config): void {
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

/**
 * Sets a configuration value.
 * @param key The key to set.
 * @param value The value to set.
 */
export function setConfigValue(key: string, value: any): void {
  const config = readConfigFile();
  config[key] = value;
  writeConfigFile(config);
  console.log(`Set ${key} to ${value}`);
}

/**
 * Gets a configuration value.
 * @param key The key to get.
 */
export function getConfigValue(key: string): void {
  const config = readConfigFile();
  if (config[key]) {
    console.log(`${key}: ${config[key]}`);
  } else {
    console.log(`Key ${key} not found.`);
  }
}

/**
 * Lists all configuration values.
 */
export function listConfigValues(): void {
  const config = readConfigFile();
  console.log("Configuration values:");
  for (const key in config) {
    // We will list ledgers separately
    if (key === "ledgers" || key === "activeLedger") continue;
    console.log(`  ${key}: ${config[key]}`);
  }
  listLedgers();
}

/**
 * Adds a new ledger to the configuration.
 * @param name Name of the ledger.
 * @param ledgerPath Optional path to the ledger file.
 */
export function addLedger(name: string, ledgerPath?: string): void {
  const config = readConfigFile();
  if (!config.ledgers) {
    config.ledgers = [];
  }
  if (config.ledgers.find((l) => l.name === name)) {
    console.log(`Ledger with name "${name}" already exists.`);
    return;
  }

  let finalPath = ledgerPath;
  if (!finalPath) {
    const homeDir = os.homedir();
    const ledgerDir = path.join(homeDir, CONFIG_DIR_NAME, LEDGER_SUBDIR_NAME);
    if (!fs.existsSync(ledgerDir)) {
      fs.mkdirSync(ledgerDir, { recursive: true });
    }
    finalPath = path.join(ledgerDir, `${name}.dat`);
  }

  config.ledgers.push({ name, path: finalPath });
  if (config.ledgers.length === 1) {
    config.activeLedger = name;
  }
  writeConfigFile(config);
  console.log(`Added ledger "${name}" with path "${finalPath}".`);
}

/**
 * Removes a ledger from the configuration.
 * @param name Name of the ledger to remove.
 */
export function removeLedger(name: string): void {
  const config = readConfigFile();
  if (!config.ledgers) {
    console.log("No ledgers found in configuration.");
    return;
  }
  const newLedgers = config.ledgers.filter((l) => l.name !== name);
  if (newLedgers.length === config.ledgers.length) {
    console.log(`Ledger with name "${name}" not found.`);
    return;
  }
  config.ledgers = newLedgers;
  if (config.activeLedger === name) {
    if (config.ledgers.length > 0 && config.ledgers[0]) {
      config.activeLedger = config.ledgers[0].name;
    } else {
      delete config.activeLedger;
    }
  }
  writeConfigFile(config);
  console.log(`Removed ledger "${name}".`);
}

/**
 * Renames a ledger in the configuration.
 * @param oldName The current name of the ledger.
 * @param newName The new name for the ledger.
 */
export function renameLedger(oldName: string, newName: string): void {
  const config = readConfigFile();
  if (!config.ledgers) {
    console.log("No ledgers found in configuration.");
    return;
  }
  const ledger = config.ledgers.find((l) => l.name === oldName);
  if (!ledger) {
    console.log(`Ledger with name "${oldName}" not found.`);
    return;
  }
  if (config.ledgers.find((l) => l.name === newName)) {
    console.log(`Ledger with name "${newName}" already exists.`);
    return;
  }
  ledger.name = newName;
  if (config.activeLedger === oldName) {
    config.activeLedger = newName;
  }
  writeConfigFile(config);
  console.log(`Renamed ledger "${oldName}" to "${newName}".`);
}

/**
 * Lists all ledgers in the configuration.
 */
export function listLedgers(): void {
  const config = readConfigFile();
  if (!config.ledgers || config.ledgers.length === 0) {
    console.log("No ledgers configured.");
    return;
  }
  console.log("Configured ledgers:");
  config.ledgers.forEach((l) => {
    const isActive = l.name === config.activeLedger ? " (active)" : "";
    console.log(`  - ${l.name}: ${l.path}${isActive}`);
  });
}

/**
 * Sets the active ledger.
 * @param name The name of the ledger to set as active.
 */
export function useLedger(name: string): void {
  const config = readConfigFile();
  if (!config.ledgers || !config.ledgers.find((l) => l.name === name)) {
    console.log(`Ledger with name "${name}" not found.`);
    return;
  }
  config.activeLedger = name;
  writeConfigFile(config);
  console.log(`Active ledger set to "${name}".`);
}
