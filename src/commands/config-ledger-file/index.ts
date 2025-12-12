import type { Command } from "commander";
import { getConfigPath } from "../../modules/config/config.js";
import * as path from "path";
import * as fs from "fs";

export function configLedgerFileCommand(program: Command) {
  program
    .command("config-ledger-file")
    .argument("<path>", "Path to the ledger file")
    .description("Sets up the path to the ledger file.")
    .action((pathInput: string) => {
      const configPath = getConfigPath();

      // get absolute path
      pathInput = path.resolve(pathInput);

      // write path to config file without overriding other config settings
      const existingConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      const updatedConfig = { ...existingConfig, ledgerFilePath: pathInput };
      fs.writeFileSync(configPath, JSON.stringify(updatedConfig, null, 2));
      console.error(`Ledger file path set to: ${pathInput}`);
    });

  return program;
}
