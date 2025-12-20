export function parseAccounts(fileContent: string): any {
  const lines = fileContent.split('\n').filter(line => line.trim() !== '');
  const root = {};
  const stack: { level: number, obj: any }[] = [{ level: -1, obj: root }];

  for (const line of lines) {
    const level = (line.match(/^\t*/) || [''])[0].length; // count leading tabs
    const name = line.trim();

    while (stack.length > 0 && stack[stack.length - 1]!.level >= level) {
      stack.pop();
    }

    const parent = stack[stack.length - 1]!.obj;
    parent[name] = {};
    stack.push({ level, obj: parent[name] });
  }

  return root;
}

export function serializeAccounts(accountsObject: any): string {
  let result = '';
  function recurse(obj: any, depth: number) {
    for (const key in obj) {
      result += '\t'.repeat(depth) + key + '\n';
      recurse(obj[key], depth + 1);
    }
  }
  recurse(accountsObject, 0);
  return result;
}

function getAccountParts(account: string): string[] {
  return account.split(':');
}

export function addAccountToStructure(structure: any, account: string) {
  const parts = getAccountParts(account);
  let current = structure;
  for (const part of parts) {
    if (!part) continue;
    if (!current[part]) {
      current[part] = {};
    }
    current = current[part];
  }
}

export function removeAccountFromStructure(structure: any, account: string) {
  const parts = getAccountParts(account);
  let current = structure;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!part) continue;
    if (!current[part]) {
      return; // Account doesn't exist
    }
    current = current[part];
  }
  const lastPart = parts[parts.length - 1];
  if (lastPart) {
    delete current[lastPart];
  }
}

export function renameAccountInStructure(structure: any, oldAccount: string, newAccount: string) {
  removeAccountFromStructure(structure, oldAccount);
  addAccountToStructure(structure, newAccount);
}

export function getAccountsFromStructure(structure: any): string[] {
    const accounts: string[] = [];
    function recurse(obj: any, prefix: string) {
        if (Object.keys(obj).length === 0) {
            if (prefix) {
                accounts.push(prefix);
            }
            return;
        }
        for (const key in obj) {
            const newPrefix = prefix ? `${prefix}:${key}` : key;
            recurse(obj[key], newPrefix);
        }
    }
    recurse(structure, '');
    return accounts;
}
