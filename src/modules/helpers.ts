import chalk from 'chalk';

export const style = {
  title: (text: string) => chalk.bold.yellow(text),
  command: (text: string) => chalk.green(text),
  option: (text: string) => chalk.cyan(text),
  argument: (text: string) => chalk.blue(text),
  description: (text: string) => chalk.white(text),
  example: (text: string) => chalk.gray(text),
};

/**
 * Formats a number string to always have two decimal places.
 * If the input is not a valid number, it returns "0.00".
 * @param amount The amount as a string or number.
 * @returns The formatted amount string (e.g., "10.00", "5.25").
 */
export function formatAmount(amount: string | number): string {
  const num = parseFloat(amount.toString());
  if (isNaN(num)) {
    return "0.00";
  }
  return num.toFixed(2);
}
