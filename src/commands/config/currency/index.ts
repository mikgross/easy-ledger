import { Command } from "commander";
import inquirer from "inquirer";
import {
  addAcceptedCurrency,
  removeAcceptedCurrency,
  listAcceptedCurrencies,
} from "../../../modules/config/config.js";
import { style } from "../../../modules/helpers.js";

export const configCurrencyCommand = () => {
  const currency = new Command("currency")
    .description(style.description("Manage accepted currencies for the active ledger."));

  currency
    .command("add")
    .description(style.description("Adds a new accepted currency to the active ledger."))
    .argument("[symbol]", style.description("The currency symbol to add (e.g., '$', '€', '£')."))
    .action(async (symbol) => {
      let answers = { symbol };

      const questions = [
        {
          type: 'input',
          name: 'symbol',
          message: '💱 Currency Symbol:',
          when: !symbol,
        }
      ];

      const promptedAnswers = await inquirer.prompt(questions);
      answers = { ...answers, ...promptedAnswers };

      if (!answers.symbol) {
        console.error("Currency symbol is required.");
        process.exit(1);
      }

      addAcceptedCurrency(answers.symbol);
    });

  currency
    .command("del")
    .description(style.description("Removes an accepted currency from the active ledger."))
    .argument("[symbol]", style.description("The currency symbol to remove."))
    .action(async (symbol) => {
      let answers = { symbol };

      const questions = [
        {
          type: 'input',
          name: 'symbol',
          message: '💱 Currency Symbol to remove:',
          when: !symbol,
        }
      ];

      const promptedAnswers = await inquirer.prompt(questions);
      answers = { ...answers, ...promptedAnswers };

      if (!answers.symbol) {
        console.error("Currency symbol is required.");
        process.exit(1);
      }

      removeAcceptedCurrency(answers.symbol);
    });

  currency
    .command("list")
    .description(style.description("Lists all accepted currencies for the active ledger."))
    .action(listAcceptedCurrencies);

  return currency;
};
