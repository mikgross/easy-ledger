import type { Command } from "commander";
import * as fs from "fs";
import inquirer from "inquirer";
import { readConfigFile } from "../../modules/config/config.js";
import { style, formatAmount } from "../../modules/helpers.js";

interface TransactionAnswers {
  payee?: string;
  debitAccount?: string;
  amount?: string;
  credit?: string;
  desc?: string;
  date?: string;
  currency?: string; // New field for currency
  specifyCredit?: boolean;
  specifyDesc?: boolean;
  specifyDate?: boolean;
  specifyCurrency?: boolean;
}

export function configTransactionCommand(program: Command) {
  program
    .command("ts")
    .description(style.description("Add a new transaction to the active ledger file."))
    .argument("[payee]", style.description("The payee or description of the transaction."))
    .argument("[debit_account]", style.description("The account to debit (e.g., Expenses:Groceries)."))
    .argument("[amount]", style.description("The transaction amount (e.g., 10.00)."))
    .option(
      "-c, --credit <account>",
      style.description("The account to credit."),
      "Assets:Checking",
    )
    .option("--desc <description>", style.description("An optional description for the transaction."))
    .option(
      "-d, --date <date>",
      style.description("The transaction date in YYYY/MM/DD format."),
      new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
    )
    .option(
      "-u, --currency <symbol>",
      style.description("The currency symbol for the transaction amount (e.g., ', '€', '£')."),
      "$",
    )
    .addHelpText('after', `
${style.title('Examples:')}
  ${style.example('$ el ts "Groceries" "Expenses:Food" "54.25"')}
  ${style.example('$ el ts')}
  ${style.example('$ el ts "Salary" "Income:Salary" "-2500.00" -c "Assets:Bank" -u "€"')}
  ${style.example('$ el ts "Gas" "Expenses:Car" "45.00" --desc "Filled up the tank" -d "2023/10/27"')}
    `)
    .action(async (payee, debitAccount, amount, options) => {

      let answers: TransactionAnswers = {
        payee,
        debitAccount,
        amount,
        date: options.date,
        credit: options.credit,
        desc: options.desc,
        currency: options.currency
      };

      const questions = [
        {
          type: 'input',
          name: 'payee',
          message: '✨ Payee:',
          when: !payee,
        },
        {
          type: 'input',
          name: 'debitAccount',
          message: '💳 Debit Account:',
          when: !debitAccount,
        },
        {
          type: 'input',
          name: 'amount',
          message: '💰 Amount:',
          when: !amount,
          validate: (input: string) => /^-?\d+(\.\d+)?$/.test(input) || 'Please enter a valid amount (e.g., 10 or -5.50).',
        },
        {
          type: 'confirm',
          name: 'specifyCurrency',
          message:
            "Do you want to specify a currency symbol (defaults to $)?",
          default: false,
          when: () => options.currency === "$", // Only ask if the default is used
        },
        {
          type: 'input',
          name: 'currency',
          message: '💱 Currency Symbol (e.g., $, €, £):',
          when: (currentAnswers: TransactionAnswers) => currentAnswers.specifyCurrency,
          default: "$",
        },
        {
            type: 'confirm',
            name: 'specifyCredit',
            message: 'Do you want to specify a credit account?',
            default: false,
            when: () => options.credit === 'Assets:Checking' // Only ask if the default is used
        },
        {
            type: 'input',
            name: 'credit',
            message: '🏦 Credit Account:',
            when: (currentAnswers: TransactionAnswers) => currentAnswers.specifyCredit,
            default: 'Assets:Checking',
        },
        {
            type: 'confirm',
            name: 'specifyDesc',
            message: 'Do you want to add a description?',
            default: false,
        },
        {
            type: 'input',
            name: 'desc',
            message: '📝 Description:',
            when: (currentAnswers: TransactionAnswers) => currentAnswers.specifyDesc,
        },
        {
            type: 'confirm',
            name: 'specifyDate',
            message: 'Do you want to specify a date (defaults to today)?',
            default: false,
            when: () => options.date === new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
        },
        {
            type: 'input',
            name: 'date',
            message: '📅 Date (YYYY/MM/DD):',
            when: (currentAnswers: TransactionAnswers) => currentAnswers.specifyDate,
        }
      ];

      const promptedAnswers = await inquirer.prompt(questions);
      answers = { ...answers, ...promptedAnswers };

      // Ensure default values are used if specifyX was false
      if (!answers.specifyCurrency && options.currency) answers.currency = options.currency;
      if (!answers.specifyCredit && options.credit) answers.credit = options.credit;
      if (!answers.specifyDesc && options.desc) answers.desc = options.desc;
      if (!answers.specifyDate && options.date) answers.date = options.date;

      const formattedAmount = `${answers.currency}${formatAmount(answers.amount || '0')}`;

      const transaction = `\n${answers.date} * ${answers.payee} ${answers.desc ? "; " + answers.desc : ""}\n    ${answers.debitAccount}  ${formattedAmount}\n    ${answers.credit}\n`;

      // get ledger file from config file
      const config = readConfigFile();
      if (!config.activeLedger) {
        console.error("No active ledger set. Use 'el config ledger use <name>' to set one.");
        process.exit(1);
      }
      
      const activeLedger = config.ledgers?.find(l => l.name === config.activeLedger);

      if (!activeLedger) {
        console.error(`Active ledger "${config.activeLedger}" not found in configuration.`);
        process.exit(1);
      }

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