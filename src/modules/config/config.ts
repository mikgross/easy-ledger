import * as os from "os";
import * as path from "path";
import * as fs from "fs";
import { CONFIG_DIR_NAME, CONFIG_FILE_NAME } from "./constants.js";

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
    fs.writeFileSync(configFilePath, JSON.stringify({}));
    console.log(`Created configuration file at ${configFilePath}`);
  }

  return path.join(configDir, CONFIG_FILE_NAME);
}
