import chalk from 'chalk';

export const style = {
  title: (text: string) => chalk.bold.yellow(text),
  command: (text: string) => chalk.green(text),
  option: (text: string) => chalk.cyan(text),
  argument: (text: string) => chalk.blue(text),
  description: (text: string) => chalk.white(text),
  example: (text: string) => chalk.gray(text),
};
