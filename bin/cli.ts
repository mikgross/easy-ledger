#!/usr/bin/env node

import { Command } from "commander";
import { configureCommands } from "../src/commands/index.js";
import { style } from "../src/modules/helpers.js";

const program = new Command();

program
  .name("eledger")
  .description(
    style.description(
      "Easyledger is a simple ledger cli wrapper that allows you to manage your ledgers more easily.",
    ),
  )
  .version("0.0.1");

configureCommands(program);

program.parse(process.argv);
