import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '..');
const sourcePath = path.join(root, 'backend', 'todo.cpp');
const executablePath = path.join(
  root,
  'backend',
  process.platform === 'win32' ? 'todo.exe' : 'todo'
);

let source = fs.readFileSync(sourcePath, 'utf8').replace(/\r\n/g, '\n');
const malformedLiteral = 'cout << "Invalid task number.\n";';
const occurrences = source.split(malformedLiteral).length - 1;

if (occurrences !== 1) {
  throw new Error(
    `Expected exactly one malformed newline literal in ${sourcePath}; found ${occurrences}.`
  );
}

source = source.replace(
  malformedLiteral,
  'cout << "Invalid task number.\\n";'
);

const result = spawnSync(
  'g++',
  ['-std=c++17', '-O2', '-x', 'c++', '-o', executablePath, '-'],
  { input: source, encoding: 'utf8' }
);

if (result.error) {
  throw new Error(`Could not run g++: ${result.error.message}`);
}

if (result.status !== 0) {
  throw new Error(
    `C++ compilation failed (exit ${result.status}).\n${result.stderr || result.stdout}`
  );
}

console.log(`Built C++ todo executable: ${executablePath}`);
