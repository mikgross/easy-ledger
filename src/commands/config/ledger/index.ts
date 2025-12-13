import { Command } from "commander";
import inquirer from "inquirer";
import {
  addLedger,
  removeLedger,
  renameLedger,
  listLedgers,
  useLedger,
} from "../../../modules/config/config.js";
import { style } from "../../../modules/helpers.js";

export const configLedgerCommand = () => {
  const ledger = new Command("ledger")
    .description(style.description("Manage ledger file configurations."));

  ledger
    .command("add")
    .description(style.description("Adds a new ledger file. If no path is provided, a default one is created."))
    .argument("[name]", style.description("The name of the ledger."))
    .argument("[path]", style.description("The path to the ledger file."))
    .action(async (name, path) => {
      let answers = { name, path };

      const questions = [
        {
          type: 'input',
          name: 'name',
          message: '📝 Ledger Name:',
          when: !name,
        },
        {
          type: 'confirm',
          name: 'specifyPath',
          message: 'Do you want to specify a custom path for the ledger file? (No will use a default path)',
          default: false,
          when: !path, // Only ask if path is not already provided
        },
        {
          type: 'input',
          name: 'path',
          message: '📁 Ledger File Path:',
          when: (currentAnswers: { specifyPath?: boolean }) => currentAnswers.specifyPath,
        }
      ];

      const promptedAnswers = await inquirer.prompt(questions);
      answers = { ...answers, ...promptedAnswers };

      if (!answers.name) {
        console.error("Ledger name is required.");
        process.exit(1);
      }

      addLedger(answers.name, answers.path);
    });

  ledger
    .command("del")
    .description(style.description("Deletes an existing ledger file configuration."))
    .argument("<name>", style.description("The name of the ledger to delete."))
    .action(removeLedger);

  ledger
    .command("rename")
    .description(style.description("Renames an existing ledger file configuration."))
    .argument("<name>", style.description("The current name of the ledger."))
    .option("-n, --new-name <newName>", style.description("The new name for the ledger."))
    .action((name, options) => {
      if (!options.newName) {
        console.log("Please provide a new name with the -n option.");
        return;
      }
      renameLedger(name, options.newName);
    });

  ledger
    .command("list")
    .description(style.description("Lists all existing ledger file configurations."))
    .action(listLedgers);
  
  ledger
    .command("use")
    .description(style.description("Sets the active ledger file."))
    .argument("<name>", style.description("The name of the ledger to use."))
    .action(useLedger);

  return ledger;
};
