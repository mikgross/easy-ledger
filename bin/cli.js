#!/usr/bin/env node
import { Command } from 'commander';
import { configureCommands } from '../src/commands/index.js';
const program = new Command();
program
    .name('el')
    .description('Easyledger is a simple ledger cli wrapper that allows you to manage your ledgers more easily.')
    .version('0.0.1');
configureCommands(program);
program.parse(process.argv);
//# sourceMappingURL=cli.js.map