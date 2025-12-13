import { Command } from "commander";
import { configCommand } from "./config/index.js";
import { configTransactionCommand } from "./transaction/index.js";

export function configureCommands(program: Command) {
  configCommand(program);
  configTransactionCommand(program);
  return program;
}
