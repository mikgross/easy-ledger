import * as os from "os";
import * as path from "path";
import * as fs from "fs";
import {
  CONFIG_FILE_NAME,
  CONFIG_DIR_NAME,
  LEDGER_SUBDIR_NAME,
  LEDGER_CONFIGS_DIR_NAME,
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

interface LedgerConfig {
  acceptedCurrencies?: string[];
}

/**
 * Gets the full path to the main configuration file in the user's home directory (~/.ledger/config.json).
 * @returns The absolute path to the main config file.
 */
export function getConfigPath(): string {
  const homeDir = os.homedir();
  const configDir = path.join(homeDir, CONFIG_DIR_NAME);

  // Ensure the ~/.ledger directory exists
  if (!fs.existsSync(configDir)) {
    console.log(
      `Configuration directory not found at ${configDir}. Creating...`,
    );
    fs.mkdirSync(configDir, { recursive: true });
    console.log(`Created configuration directory at ${configDir}`);
  }

  // Ensure the config.json file exists
  const configFilePath = path.join(configDir, CONFIG_FILE_NAME);
  if (!fs.existsSync(configFilePath)) {
    console.log(
      `Configuration file not found at ${configFilePath}. Creating...`,
    );
    fs.writeFileSync(configFilePath, JSON.stringify({ ledgers: [] }));
    console.log(`Created configuration file at ${configFilePath}`);
  }

  return configFilePath;
}

/**
 * Gets the full path to the ledger-specific configuration file (~/.ledger/configs/<ledgerName>.json).
 * @param ledgerName The name of the ledger.
 * @returns The absolute path to the ledger-specific config file.
 */
export function getLedgerConfigPath(ledgerName: string): string {
  const homeDir = os.homedir();
  const ledgerConfigsDir = path.join(homeDir, CONFIG_DIR_NAME, LEDGER_CONFIGS_DIR_NAME);

  // Ensure the ~/.ledger/configs directory exists
  if (!fs.existsSync(ledgerConfigsDir)) {
    fs.mkdirSync(ledgerConfigsDir, { recursive: true });
  }

  return path.join(ledgerConfigsDir, `${ledgerName}.json`);
}

/**
 * Reads a ledger-specific configuration file.
 * @param ledgerName The name of the ledger.
 * @returns The ledger-specific configuration object.
 */
export function readLedgerConfig(ledgerName: string): LedgerConfig {
  const ledgerConfigPath = getLedgerConfigPath(ledgerName);
  if (!fs.existsSync(ledgerConfigPath)) {
    // If file doesn't exist, return a default empty config
    return { acceptedCurrencies: [] };
  }
  const ledgerConfigFile = fs.readFileSync(ledgerConfigPath, "utf-8");
  return JSON.parse(ledgerConfigFile);
}

/**
 * Writes to a ledger-specific configuration file.
 * @param ledgerName The name of the ledger.
 * @param config The ledger-specific configuration object to write.
 */
export function writeLedgerConfig(ledgerName: string, config: LedgerConfig): void {
  const ledgerConfigPath = getLedgerConfigPath(ledgerName);
  fs.writeFileSync(ledgerConfigPath, JSON.stringify(config, null, 2));
}

/**
 * Reads the main configuration file.
 * @returns The configuration object.
 */
export function readConfigFile(): Config {
  const configPath = getConfigPath();
  const configFile = fs.readFileSync(configPath, "utf-8");
  return JSON.parse(configFile);
}

/**
 * Writes to the main configuration file.
 * @param config The configuration object to write.
 */
export function writeConfigFile(config: Config): void {
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

/**
 * Sets a configuration value in the main config.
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
 * Gets a configuration value from the main config.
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
 * Lists all configuration values from the main config.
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

  // Optionally, delete the ledger-specific config file too
  const ledgerConfigPath = getLedgerConfigPath(name);
  if (fs.existsSync(ledgerConfigPath)) {
    fs.unlinkSync(ledgerConfigPath);
    console.log(`Removed ledger-specific config for "${name}".`);
  }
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

  // Rename the ledger-specific config file too
  const oldLedgerConfigPath = getLedgerConfigPath(oldName);
  const newLedgerConfigPath = getLedgerConfigPath(newName);
  if (fs.existsSync(oldLedgerConfigPath)) {
    fs.renameSync(oldLedgerConfigPath, newLedgerConfigPath);
    console.log(`Renamed ledger-specific config for "${oldName}" to "${newName}".`);
  }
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



/**

 * Gets the LedgerConfig object for the active ledger.

 * @returns The LedgerConfig object, or null if no active ledger is set.

 */

export function getActiveLedgerConfig(): LedgerConfig | null {

  const mainConfig = readConfigFile();

  if (!mainConfig.activeLedger) {

    return null;

  }

  return readLedgerConfig(mainConfig.activeLedger);

}



/**

 * Adds an accepted currency to the active ledger's configuration.

 * @param currency The currency symbol to add.

 */

export function addAcceptedCurrency(currency: string): void {

  const activeLedgerConfig = getActiveLedgerConfig();

  if (!activeLedgerConfig) {

    console.error("No active ledger set. Cannot add accepted currency.");

    return;

  }

  const mainConfig = readConfigFile(); // To get active ledger name for logging



  if (!activeLedgerConfig.acceptedCurrencies) {

    activeLedgerConfig.acceptedCurrencies = [];

  }

  if (activeLedgerConfig.acceptedCurrencies.includes(currency)) {

    console.log(`Currency "${currency}" is already accepted for ledger "${mainConfig.activeLedger}".`);

    return;

  }

  activeLedgerConfig.acceptedCurrencies.push(currency);

  writeLedgerConfig(mainConfig.activeLedger as string, activeLedgerConfig);

  console.log(`Added accepted currency "${currency}" to ledger "${mainConfig.activeLedger}".`);

}



/**

 * Removes an accepted currency from the active ledger's configuration.

 * @param currency The currency symbol to remove.

 */

export function removeAcceptedCurrency(currency: string): void {

  const activeLedgerConfig = getActiveLedgerConfig();

  if (!activeLedgerConfig) {

    console.error("No active ledger set. Cannot remove accepted currency.");

    return;

  }

  const mainConfig = readConfigFile(); // To get active ledger name for logging



  if (!activeLedgerConfig.acceptedCurrencies) {

    console.log(`No accepted currencies found for ledger "${mainConfig.activeLedger}".`);

    return;

  }

  const initialLength = activeLedgerConfig.acceptedCurrencies.length;

  activeLedgerConfig.acceptedCurrencies = activeLedgerConfig.acceptedCurrencies.filter(c => c !== currency);

  if (activeLedgerConfig.acceptedCurrencies.length === initialLength) {

    console.log(`Currency "${currency}" not found in accepted currencies for ledger "${mainConfig.activeLedger}".`);

    return;

  }

  writeLedgerConfig(mainConfig.activeLedger as string, activeLedgerConfig);

  console.log(`Removed accepted currency "${currency}" from ledger "${mainConfig.activeLedger}".`);

}



/**

 * Lists all accepted currencies for the active ledger.

 */

export function listAcceptedCurrencies(): void {

  const activeLedgerConfig = getActiveLedgerConfig();

  if (!activeLedgerConfig) {

    console.error("No active ledger set. Cannot list accepted currencies.");

    return;

  }

  const mainConfig = readConfigFile(); // To get active ledger name for logging



  if (!activeLedgerConfig.acceptedCurrencies || activeLedgerConfig.acceptedCurrencies.length === 0) {

    console.log(`No accepted currencies configured for ledger "${mainConfig.activeLedger}".`);

    return;

  }

  console.log(`Accepted currencies for ledger "${mainConfig.activeLedger}":`);

  activeLedgerConfig.acceptedCurrencies.forEach(c => console.log(`  - ${c}`));

}