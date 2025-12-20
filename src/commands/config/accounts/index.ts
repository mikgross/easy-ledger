import { Command } from "commander";
import { ensureAccountsFileExists, readConfigFile } from "../../../modules/config/config.js";
import {
  parseAccounts,
  serializeAccounts,
  addAccountToStructure,
  removeAccountFromStructure,
  renameAccountInStructure,
  getAccountsFromStructure,
} from "../../../modules/accounts.js";
import * as fs from "fs";
import { style } from "../../../modules/helpers.js";

export const configAccountsCommand = () => {
  const accounts = new Command("accounts")
    .description(style.description("Manage accounts for the active ledger."));

  accounts
    .command("add")
    .description(style.description("Adds a new account."))
    .argument("<account>", style.description("The full account string (e.g., 'Assets:Banks:CDM')."))
    .action((account) => {
        let config = readConfigFile();
        if (!config.activeLedger) {
            console.error("No active ledger set.");
            return;
        }
        ensureAccountsFileExists(config.activeLedger);
        config = readConfigFile(); // Re-read config
        const ledger = config.ledgers?.find(l => l.name === config.activeLedger);
        if (!ledger || !ledger.accountsFile) {
            console.error("Accounts file not found for the active ledger.");
            return;
        }

        const fileContent = fs.readFileSync(ledger.accountsFile, "utf-8");
        const structure = parseAccounts(fileContent);
        addAccountToStructure(structure, account);
        const newFileContent = serializeAccounts(structure);
        fs.writeFileSync(ledger.accountsFile, newFileContent);
        console.log(`Added account "${account}".`);
    });

  accounts
    .command("del")
    .description(style.description("Deletes an account."))
    .argument("<account>", style.description("The full account string to delete."))
    .action((account) => {
        let config = readConfigFile();
        if (!config.activeLedger) {
            console.error("No active ledger set.");
            return;
        }
        ensureAccountsFileExists(config.activeLedger);
        config = readConfigFile(); // Re-read config
        const ledger = config.ledgers?.find(l => l.name === config.activeLedger);
        if (!ledger || !ledger.accountsFile) {
            console.error("Accounts file not found for the active ledger.");
            return;
        }

        const fileContent = fs.readFileSync(ledger.accountsFile, "utf-8");
        const structure = parseAccounts(fileContent);
        removeAccountFromStructure(structure, account);
        const newFileContent = serializeAccounts(structure);
        fs.writeFileSync(ledger.accountsFile, newFileContent);
        console.log(`Deleted account "${account}".`);
    });

  accounts
    .command("rename")
    .description(style.description("Renames an account."))
    .argument("<oldAccount>", style.description("The full account string to rename."))
    .argument("<newAccount>", style.description("The new full account string."))
    .action((oldAccount, newAccount) => {
        let config = readConfigFile();
        if (!config.activeLedger) {
            console.error("No active ledger set.");
            return;
        }
        ensureAccountsFileExists(config.activeLedger);
        config = readConfigFile(); // Re-read config
        const ledger = config.ledgers?.find(l => l.name === config.activeLedger);
        if (!ledger || !ledger.accountsFile) {
            console.error("Accounts file not found for the active ledger.");
            return;
        }

        const fileContent = fs.readFileSync(ledger.accountsFile, "utf-8");
        const structure = parseAccounts(fileContent);
        renameAccountInStructure(structure, oldAccount, newAccount);
        const newFileContent = serializeAccounts(structure);
        fs.writeFileSync(ledger.accountsFile, newFileContent);
        console.log(`Renamed account "${oldAccount}" to "${newAccount}".`);
    });

  accounts
    .command("list")
    .description(style.description("Lists all accounts for the active ledger."))
    .action(() => {
        let config = readConfigFile();
        if (!config.activeLedger) {
            console.error("No active ledger set.");
            return;
        }
        ensureAccountsFileExists(config.activeLedger);
        config = readConfigFile(); // Re-read config

        const ledger = config.ledgers?.find(l => l.name === config.activeLedger);
        if (!ledger || !ledger.accountsFile || !fs.existsSync(ledger.accountsFile)) {
            console.log("No accounts found for the active ledger.");
            return;
        }

        const fileContent = fs.readFileSync(ledger.accountsFile, "utf-8");
        const structure = parseAccounts(fileContent);
        const accountsList = getAccountsFromStructure(structure);
        
        if (accountsList.length === 0) {
            console.log("No accounts found for the active ledger.");
            return;
        }

        console.log("Accounts for the active ledger:");
        accountsList.forEach(account => console.log(`  - ${account}`));
    });

  return accounts;
};
