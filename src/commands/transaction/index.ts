import type { Command } from "commander";
import * as fs from "fs";
import { input, select, confirm } from "@inquirer/prompts";
import {
  readConfigFile,
  getActiveLedgerConfig,
  addAcceptedCurrency,
  getAccounts,
  addAccount,
  ensureAccountsFileExists,
} from "../../modules/config/config.js";
import { style, formatAmount } from "../../modules/helpers.js";

interface Posting {
  account: string;
  amount?: string;
}

interface TransactionAnswers {
  payee?: string;
  desc?: string;
  date?: string;
  currency?: string;
  type?: string;
  postings: Posting[];
  selectedCurrencyOption?: string;
  specifyDesc?: boolean;
  specifyDate?: boolean;
}

export function configTransactionCommand(program: Command) {
  program
    .command("ts")
    .description(
      style.description("Add a new transaction to the active ledger file."),
    )
    .argument(
      "[payee]",
      style.description("The payee or description of the transaction."),
    )
    .argument(
      "[type]",
      style.description(
        "The type of the transaction. Can be cleared (*) or pending (!).",
      ),
    )
    .option(
      "--desc <description>",
      style.description("An optional description for the transaction."),
    )
    .option(
      "-d, --date <date>",
      style.description("The transaction date in YYYY/MM/DD format."),
      new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
    )
    .option(
      "-u, --currency <symbol>",
      style.description(
        "The currency symbol for the transaction amount (e.g., '$', '€', '£').",
      ),
    )
    .addHelpText(
      "after",
      `
${style.title("Examples:")}
  ${style.example("$ el ts")}
  ${style.example('$ el ts "Groceries"')}
    `,
    )
    .action(async (payee, type, options) => {
      let config = readConfigFile();
      if (!config.activeLedger) {
        console.error(
          "No active ledger set. Use 'el config ledger use <name>' to set one.",
        );
        process.exit(1);
      }
      ensureAccountsFileExists(config.activeLedger);
      config = readConfigFile(); // Re-read config

      const activeLedger = config.ledgers?.find(
        (l) => l.name === config.activeLedger,
      );
      if (!activeLedger) {
        console.error(
          `Active ledger "${config.activeLedger}" not found in configuration.`,
        );
        process.exit(1);
      }

      let answers: Partial<TransactionAnswers> = {
        payee,
        type,
        date: options.date,
        desc: options.desc,
        currency: options.currency,
        postings: [],
      };

      const ledgerConfig = getActiveLedgerConfig();
      const acceptedCurrencies = ledgerConfig?.acceptedCurrencies || [];
      const currencyChoices = [...acceptedCurrencies, "Add new currency"];

      const accounts = getAccounts(config.activeLedger!);
      const accountChoices = [
        ...accounts.map(a => ({ name: a, value: a })),
        { name: "Enter a new account", value: "new_account" },
      ];

      if (!answers.payee) {
        answers.payee = await input({ message: "✨ Payee:" });
      }

      if (!answers.type) {
        answers.type = await select({
          message: "👀 Type:",
          choices: [
            { value: "*", name: "Cleared (*)" },
            { value: "!", name: "Pending (!)" },
          ],
        });
      }

      // Postings loop
      let addMorePostings = true;
      while (addMorePostings) {
          let account = await select({
              message: "📦 Account:",
              choices: accountChoices,
          });
          if (account === "new_account") {
              account = await input({ message: "Enter new account:" });
          }

          const amount = await input({
              message: "💰 Amount (leave blank to auto-balance):",
              validate: (value: string) => value === '' || /^-?\d+(\.\d+)?$/.test(value) || "Please enter a valid amount.",
          });

          answers.postings!.push({ account: account as string, amount });

          if(answers.postings!.length >= 2) {
            addMorePostings = await confirm({ message: "Add another posting?", default: false });
          }
      }
      
      // Balancing logic
      let blankAmountIndex = -1;
      let balance = 0;
      
      for (let i = 0; i < answers.postings!.length; i++) {
          const p = answers.postings![i];
          if(p) {
            if (p.amount === '' || p.amount === undefined) {
                if (blankAmountIndex !== -1) {
                    console.error("Error: More than one posting has a blank amount.");
                    process.exit(1);
                }
                blankAmountIndex = i;
            } else {
                balance += parseFloat(p.amount);
            }
          }
      }

      if (blankAmountIndex !== -1) {
          const p = answers.postings![blankAmountIndex];
          if (p) {
            p.amount = String(-balance);
          }
      } else if (Math.abs(balance) > 1e-9) { // Use a tolerance for floating point comparison
          console.error("Error: Transaction does not balance to zero.");
          process.exit(1);
      }

      if (!options.currency) {
        const selectedCurrency: string = await select({
          message: "💱 Select Currency:",
          choices: currencyChoices.map((c) => ({ value: c, name: c })),
        });
        answers.selectedCurrencyOption = selectedCurrency;

        if (selectedCurrency === "Add new currency") {
          answers.currency = await input({
            message: "➕ Enter new currency symbol (e.g., $, €, £):",
          });
        } else {
          answers.currency = selectedCurrency;
        }
      }

      answers.specifyDesc = await confirm({
        message: "Do you want to add a description?",
        default: false,
      });

      if (answers.specifyDesc) {
        answers.desc = await input({
          message: "📝 Description:",
          default: answers.desc || "",
        });
      }

      const defaultDate = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "/");
      if (options.date === defaultDate) {
        answers.specifyDate = await confirm({
          message: "Do you want to specify a date (defaults to today)?",
          default: false,
        });
      } else {
        answers.specifyDate = true; // Date provided via option
      }

      if (answers.specifyDate) {
        answers.date = await input({
          message: "📅 Date (YYYY/MM/DD):",
          default: answers.date || defaultDate,
        });
      }

      // Resolve currency: command option > selected from list > newly added > default
      if (options.currency) {
        answers.currency = options.currency;
      } else if (
        answers.selectedCurrencyOption &&
        answers.selectedCurrencyOption !== "Add new currency"
      ) {
        answers.currency = answers.selectedCurrencyOption;
      } else if (answers.currency) {
        // This handles the newly added currency
        addAcceptedCurrency(answers.currency); // Add to accepted list if new
      } else {
        answers.currency = "$"; // Fallback default
      }

      answers.postings!.forEach(p => addAccount(config.activeLedger!, p.account));

      let transaction = `\n${answers.date} ${answers.type} ${answers.payee} ${answers.desc ? "; " + answers.desc : ""}\n`;
      for (const p of answers.postings!) {
        const formattedAmount = `${answers.currency}${formatAmount(p.amount || "0")}`;
        transaction += `    ${p.account}  ${formattedAmount}\n`;
      }

      // get ledger file from config file
      const ledgerFile = activeLedger.path;

      // append transaction to ledger file
      fs.appendFile(ledgerFile, transaction, (err) => {
        if (err) {
          console.error("Error writing to the ledger file:", err);
          process.exit(1);
        }
        console.log("Transaction successfully added to", ledgerFile);
        console.log(transaction);
      });
    });
}
