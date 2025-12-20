import type { Command } from "commander";
import {
  getConfigValue,
  listConfigValues,
  setConfigValue,
} from "../../modules/config/config.js";
import { configLedgerCommand } from "./ledger/index.js";
import { configCurrencyCommand } from "./currency/index.js";
import { configAccountsCommand } from "./accounts/index.js";
import { style } from "../../modules/helpers.js";

export function configCommand(program: Command) {
  const config = program
    .command("config")
    .description(style.description("Manages the CLI configuration."));

  config
    .command("get")
    .description(style.description("Gets a configuration value."))
    .argument("<key>", style.description("The key of the configuration value to get."))
    .action(getConfigValue);

  config
    .command("set")
    .description(style.description("Sets a configuration value."))
    .argument("<key>", style.description("The key of the configuration value to set."))
    .argument("<value>", style.description("The value to set."))
    .action(setConfigValue);

  config
    .command("list")
    .description(style.description("Lists all configuration values."))
    .action(listConfigValues);

  config.addCommand(configLedgerCommand());
  config.addCommand(configCurrencyCommand());
  config.addCommand(configAccountsCommand());

  return program;
}
