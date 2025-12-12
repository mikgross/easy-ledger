import type { Command } from "commander";
import { getConfigPath } from "../../modules/config/config.js";

export function configCommand(program: Command) {
  program
    .command("config")
    .description("Sets up the configuration file for ledger-cli")
    .action(() => {
      getConfigPath();
    });
  return program;
}
