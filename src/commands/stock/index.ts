import type { Command } from "commander";
import * as fs from "fs";
import inquirer from "inquirer";
import { readConfigFile, getActiveLedgerConfig, addAcceptedCurrency } from "../../modules/config/config.js";
import { style, formatAmount } from "../../modules/helpers.js";

interface StockAnswers {
  date?: string;
  description?: string;
  quantity?: string;
  symbol?: string;
  price?: string;
  assetAccount?: string;
  equityAccount?: string;
  currency?: string; // New field for currency
  specifyDate?: boolean;
  specifyAssetAccount?: boolean;
  specifyEquityAccount?: boolean;
  specifyCurrency?: boolean;
  selectedCurrencyOption?: string; // To store choice from list
}

export function configStockCommand(program: Command) {
  program
    .command("st")
    .description(
      style.description(
        "Add a new stock transaction to the active ledger file.",
      ),
    )
    .argument(
      "[description]",
      style.description("A description for the stock transaction."),
    )
    .argument(
      "[quantity]",
      style.description("The number of shares (e.g., '100')."),
    )
    .argument(
      "[symbol]",
      style.description("The stock ticker symbol (e.g., 'AAPL')."),
    )
    .argument(
      "[price]",
      style.description("The purchase price per share (e.g., '150.00')."),
    )
    .option(
      "-d, --date <date>",
      style.description("The transaction date in YYYY/MM/DD format."),
      new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
    )
    .option(
      "-a, --asset <account>",
      style.description("The asset account for the stock."),
      "Assets:Brokerage",
    )
    .option(
      "-e, --equity <account>",
      style.description("The equity account for the stock."),
      "Equity:Investments",
    )
    .option(
      "-c, --currency <symbol>",
      style.description(
        "The currency symbol for the stock price (e.g., ', '€', '£').",
      ),
    )
    .addHelpText(
      "after",
      `
${style.title("Examples:")}
  ${style.example('$ el st "Apple Stock Purchase" "10" "AAPL" "170.00"')}
  ${style.example("$ el st")}
  ${style.example('$ el st "Google Buy" "5" "GOOG" "1000.00" -a "Assets:MyBrokerage" -e "Equity:MyInvestments" -d "2023/11/15" -c "€"')}
    `,
    )
    .action(async (description, quantity, symbol, price, options) => {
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
      
      let answers: StockAnswers = {
        description,
        quantity,
        symbol,
        price,
        date: options.date,
        assetAccount: options.asset,
        equityAccount: options.equity,
        currency: options.currency,
      };

      const ledgerConfig = getActiveLedgerConfig();
      const acceptedCurrencies = ledgerConfig?.acceptedCurrencies || [];
      const currencyChoices = [...acceptedCurrencies, 'Add new currency'];

      const questions = [
        {
          type: "input",
          name: "description",
          message: "📝 Description:",
          when: !description,
        },
        {
          type: "input",
          name: "quantity",
          message: "📈 Quantity:",
          when: !quantity,
          validate: (input: string) =>
            /^\d+(\.\d+)?$/.test(input) ||
            "Please enter a valid number for quantity.",
        },
        {
          type: "input",
          name: "symbol",
          message: "📊 Stock Symbol (e.g., AAPL):",
          when: !symbol,
        },
        {
          type: "input",
          name: "price",
          message: "💲 Price per share (e.g., 150.00):",
          when: !price,
          validate: (input: string) => /^\d+(\.\d+)?$/.test(input) || 'Please enter a valid price (e.g., 150 or 150.50).',
        },
        {
          type: 'list',
          name: 'selectedCurrencyOption',
          message: '💱 Select Currency:',
          choices: currencyChoices,
          when: () => !options.currency, // Only ask if currency not provided via option
        },
        {
          type: 'input',
          name: 'currency',
          message: '➕ Enter new currency symbol (e.g., $, €, £):',
          when: (currentAnswers: StockAnswers) => currentAnswers.selectedCurrencyOption === 'Add new currency',
        },
        {
          type: "confirm",
          name: "specifyDate",
          message: "Do you want to specify a date (defaults to today)?",
          default: false,
          when: () =>
            options.date ===
            new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
        },
        {
          type: "input",
          name: "date",
          message: "📅 Date (YYYY/MM/DD):",
          when: (currentAnswers: StockAnswers) => currentAnswers.specifyDate,
        },
        {
          type: "confirm",
          name: "specifyAssetAccount",
          message:
            "Do you want to specify a custom asset account? (No will use Assets:Brokerage)",
          default: false,
          when: () => options.asset === "Assets:Brokerage",
        },
        {
          type: "input",
          name: "assetAccount",
          message: "💰 Asset Account:",
          when: (currentAnswers: StockAnswers) =>
            currentAnswers.specifyAssetAccount,
          default: "Assets:Brokerage",
        },
        {
          type: "confirm",
          name: "specifyEquityAccount",
          message:
            "Do you want to specify a custom equity account? (No will use Equity:Investments)",
          default: false,
          when: () => options.equity === "Equity:Investments",
        },
        {
          type: "input",
          name: "equityAccount",
          message: "📈 Equity Account:",
          when: (currentAnswers: StockAnswers) =>
            currentAnswers.specifyEquityAccount,
          default: "Equity:Investments",
        },
      ];

      const promptedAnswers = await inquirer.prompt(questions);
      answers = { ...answers, ...promptedAnswers };

      // Resolve currency: command option > selected from list > newly added > default
      if (options.currency) {
        answers.currency = options.currency;
      } else if (answers.selectedCurrencyOption && answers.selectedCurrencyOption !== 'Add new currency') {
        answers.currency = answers.selectedCurrencyOption;
      } else if (answers.currency) { // This handles the newly added currency
        addAcceptedCurrency(answers.currency); // Add to accepted list if new
      } else {
        answers.currency = '$'; // Fallback default
      }

      // Ensure that if specifyX is false, we keep the default value from options
      if (!answers.specifyDate && options.date) answers.date = options.date;
      if (!answers.specifyAssetAccount && options.asset)
        answers.assetAccount = options.asset;
      if (!answers.specifyEquityAccount && options.equity)
        answers.equityAccount = options.equity;

      // Handle currency formatting and calculate credit amount
      const formattedPrice = `${answers.currency}${formatAmount(answers.price || '0')}`;
      const totalAmount =
        parseFloat(answers.quantity || "0") * parseFloat(answers.price || "0");
      const creditAmount =
        totalAmount > 0
          ? `${answers.currency}-${formatAmount(totalAmount)}`
          : `${answers.currency}${formatAmount(0)}`;

      const stockTransaction = `
${answers.date} * ${answers.description}
    ${answers.assetAccount}  ${answers.quantity} ${answers.symbol} @ ${formattedPrice}
    ${answers.equityAccount}  ${creditAmount}
`;

      // get ledger file from config file
      const ledgerFile = activeLedger.path;

      // append transaction to ledger file
      fs.appendFile(ledgerFile, stockTransaction, (err) => {
        if (err) {
          console.error("Error writing to the ledger file:", err);
          process.exit(1);
        }
        console.log("Stock transaction successfully added to", ledgerFile);
        console.log(stockTransaction);
      });
    });
}