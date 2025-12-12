import type { Command } from "commander";
import * as fs from "fs";
import { getConfigPath } from "../../modules/config/config.js";

export function configTransactionCommand(program: Command) {
  program
    .command("ts")
    .description("Add a new transaction")
    .argument("<payee>", "The payee or description of the transaction")
    .argument("<debit_account>", "The debit account (e.g., Expenses:Groceries)")
    .argument("<amount>", "The transaction amount (e.g., $10.00)")
    .option(
      "-c, --credit <account>",
      "The credit account (default: Assets:Checking)",
      "Assets:Checking",
    )
    .option("--desc <description>", "Transaction description")
    .option(
      "-d, --date <date>",
      "Transaction date (YYYY/MM/DD, default: today)",
      new Date().toISOString().slice(0, 10).replace(/-/g, "/"),
    )
    .action((payee, debitAccount, amount, options) => {
      const transaction = `\n${options.date} * ${payee} ${options.desc ? "; " + options.desc : ""}\n    ${debitAccount}  ${amount}\n    ${options.credit}\n`;

      // get ledger file from config file
      const configPath = getConfigPath();
      const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      const ledgerFile = config.ledgerFilePath;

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
