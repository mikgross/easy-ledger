import { Command } from "commander";
import { configCommand } from "./config/index.js";
import { configLedgerFileCommand } from "./config-ledger-file/index.js";
import { configTransactionCommand } from "./transaction/index.js";

export function configureCommands(program: Command) {
  configCommand(program);
  configLedgerFileCommand(program);
  configTransactionCommand(program);
  return program;
}
