import { Command } from "commander";
import * as fs from "fs";
import * as path from "path";

import { configureCommands } from "./commands/index.js";

const program = new Command();

// get info from package.json
const packageJsonPath = path.resolve(__dirname, "../package.json");
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));

// initialize cli program
program
  .name(packageJson.name)
  .description(packageJson.description)
  .version(packageJson.version);

// configure all commands
configureCommands(program);

program.parse();
