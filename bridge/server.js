import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '..');
const backendDirectory = path.join(root, 'backend');
const taskFilePath = path.join(backendDirectory, 'tasks.txt');
const executablePath = path.join(
  backendDirectory,
  process.platform === 'win32' ? 'todo.exe' : 'todo'
);
const port = Number(process.env.PORT || 8080);
const maxBodyBytes = 16 * 1024;
const promptTimeoutMs = 10_000;

const build = spawnSync(process.execPath, [path.join(directory, 'build.js')], {
  encoding: 'utf8',
});

if (build.error || build.status !== 0 || !fs.existsSync(executablePath)) {
  console.error(build.stderr || build.stdout || build.error?.message || 'C++ build failed.');
  process.exit(1);
}
console.log(build.stdout.trim());

const cppProcess = spawn(executablePath, [], {
  cwd: backendDirectory,
  stdio: ['pipe', 'pipe', 'pipe'],
});
cppProcess.stdout.setEncoding('utf8');
cppProcess.stderr.setEncoding('utf8');

let outputBuffer = '';
let processFailure = null;
const waiters = [];

cppProcess.stdout.on('data', (chunk) => {
  outputBuffer += chunk;
  processWaiters();
});

cppProcess.stderr.on('data', (chunk) => {
  console.error(`[todo.cpp] ${chunk.trimEnd()}`);
});

cppProcess.on('error', (error) => {
  processFailure = error;
  rejectWaiters(error);
});

cppProcess.on('exit', (code, signal) => {
  const error = new Error(
    `todo.cpp exited unexpectedly (code ${code ?? 'none'}, signal ${signal ?? 'none'}).`
  );
  processFailure = error;
  rejectWaiters(error);
});

function rejectWaiters(error) {
  while (waiters.length) {
    const waiter = waiters.shift();
    clearTimeout(waiter.timer);
    waiter.reject(error);
  }
}

function processWaiters() {
  while (waiters.length) {
    const waiter = waiters[0];
    let matchIndex = -1;
    let matchMarker = null;

    for (const marker of waiter.markers) {
      const index = outputBuffer.indexOf(marker);
      if (index !== -1 && (matchIndex === -1 || index < matchIndex)) {
        matchIndex = index;
        matchMarker = marker;
      }
    }

    if (matchIndex === -1) return;

    waiters.shift();
    clearTimeout(waiter.timer);
    const end = matchIndex + matchMarker.length;
    const text = outputBuffer.slice(0, end);
    outputBuffer = outputBuffer.slice(end);
    waiter.resolve({ text, marker: matchMarker });
  }
}

function waitForPrompt(...markers) {
  if (processFailure) return Promise.reject(processFailure);

  return new Promise((resolve, reject) => {
    const waiter = {
      markers,
      resolve,
      reject,
      timer: setTimeout(() => {
        const index = waiters.indexOf(waiter);
        if (index !== -1) waiters.splice(index, 1);
        const error = new Error(`todo.cpp did not respond to prompt: ${markers.join(' or ')}`);
        processFailure = error;
        reject(error);
        rejectWaiters(error);
      }, promptTimeoutMs),
    };
    waiters.push(waiter);
    processWaiters();
  });
}

const ready = waitForPrompt('Enter choice: ');
let commandQueue = Promise.resolve();

function logTaskFileState() {
  try {
    const contents = fs.readFileSync(taskFilePath, 'utf8');
    const taskCount = contents.split(/\r?\n/).filter((line) => line.length > 0).length;
    console.log(`[bridge] Saved ${taskFilePath} (${taskCount} tasks).`);
  } catch (error) {
    console.error(`[bridge] Could not read ${taskFilePath}: ${error.message}`);
  }
}

function runCppCommand(command, mutatesTasks = false) {
  const next = commandQueue.then(async () => {
    await ready;
    if (processFailure) throw processFailure;
    const result = await command();
    if (mutatesTasks) logTaskFileState();
    return result;
  });
  commandQueue = next.catch(() => {});
  return next;
}

function writeInput(value) {
  if (processFailure || !cppProcess.stdin.writable) {
    throw processFailure || new Error('todo.cpp input stream is unavailable.');
  }
  cppProcess.stdin.write(`${value}\n`);
}

function writeMenuChoice(choice) {
  const labels = {
    0: 'exit',
    1: 'add task',
    2: 'view all tasks',
    3: 'view pending tasks',
    4: 'view completed tasks',
    5: 'mark task complete',
    6: 'mark task incomplete',
    7: 'edit task',
    8: 'remove task',
    9: 'clear completed tasks',
  };
  console.log(`[bridge] C++ menu choice ${choice}: ${labels[choice] || 'unknown'}`);
  writeInput(choice);
}

function parseTasks(output) {
  const menuStart = output.indexOf('--- TO-DO LIST ---');
  const body = menuStart === -1 ? output : output.slice(0, menuStart);
  const tasks = [];
  const taskPattern = /^(\d+)\. \[(DONE|    )\] (.*)$/gm;
  let match;

  while ((match = taskPattern.exec(body)) !== null) {
    tasks.push({
      id: Number(match[1]),
      done: match[2] === 'DONE',
      title: match[3],
    });
  }

  return tasks;
}

async function listTasks(filter = 'all') {
  const choices = { all: '2', pending: '3', completed: '4' };
  writeMenuChoice(choices[filter]);
  const { text } = await waitForPrompt('Enter choice: ');
  return parseTasks(text);
}

async function getAllTasks() {
  return listTasks('all');
}

async function addTask(title) {
  writeMenuChoice('1');
  await waitForPrompt('Enter task: ');
  writeInput(title);
  const { text } = await waitForPrompt('Enter choice: ');
  if (text.includes('List is full.')) throw new HttpError(409, 'List is full (100 tasks).');
  return getAllTasks();
}

async function setTaskCompletion(id, done) {
  writeMenuChoice(done ? '5' : '6');
  await waitForPrompt(
    done ? 'Enter task number to mark complete: ' : 'Enter task number to mark incomplete: '
  );
  writeInput(id);
  const { text } = await waitForPrompt('Enter choice: ');
  if (text.includes('Invalid task number.')) throw new HttpError(404, 'Task not found.');
  return getAllTasks();
}

async function editTask(id, title) {
  writeMenuChoice('7');
  await waitForPrompt('Enter task number to edit: ');
  writeInput(id);
  const result = await waitForPrompt('Enter new task title: ', 'Enter choice: ');
  if (result.marker === 'Enter choice: ') throw new HttpError(404, 'Task not found.');
  writeInput(title);
  await waitForPrompt('Enter choice: ');
  return getAllTasks();
}

async function removeTask(id) {
  writeMenuChoice('8');
  await waitForPrompt('Enter task number to remove: ');
  writeInput(id);
  const { text } = await waitForPrompt('Enter choice: ');
  if (text.includes('Invalid task number.')) throw new HttpError(404, 'Task not found.');
  return getAllTasks();
}

async function clearCompletedTasks() {
  writeMenuChoice('9');
  await waitForPrompt('Enter choice: ');
  return getAllTasks();
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJsonBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBodyBytes) {
      throw new HttpError(413, 'Request body is too large.');
    }
  }

  if (!body) return {};
  try {
    return JSON.parse(body);
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.');
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function parseTaskId(value) {
  if (!/^[1-9]\d*$/.test(value)) throw new HttpError(400, 'Task id must be a positive integer.');
  const id = Number(value);
  if (!Number.isSafeInteger(id)) throw new HttpError(400, 'Task id is out of range.');
  return id;
}

async function handleRequest(req, res) {
  console.log(`[bridge] HTTP ${req.method} ${req.url || '/'}`);
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});

  const url = new URL(req.url || '/', 'http://localhost');
  const { pathname } = url;

  try {
    if (req.method === 'GET' && pathname === '/api/tasks') {
      const filter = url.searchParams.get('filter') || 'all';
      if (!['all', 'pending', 'completed'].includes(filter)) {
        throw new HttpError(400, 'Filter must be all, pending, or completed.');
      }
      return sendJson(res, 200, await runCppCommand(() => listTasks(filter)));
    }

    if (req.method === 'POST' && pathname === '/api/tasks') {
      const body = await readJsonBody(req);
      if (typeof body.title !== 'string') throw new HttpError(400, 'Title is required.');
      const title = body.title.replace(/[\r\n]+/g, ' ').trim();
      if (!title) throw new HttpError(400, 'Title is required.');
      return sendJson(res, 201, await runCppCommand(() => addTask(title), true));
    }

    if (req.method === 'PUT' && pathname.startsWith('/api/tasks/')) {
      const segments = pathname.slice('/api/tasks/'.length).split('/');
      const id = parseTaskId(segments[0]);

      if (segments.length === 2 && ['complete', 'incomplete'].includes(segments[1])) {
        const done = segments[1] === 'complete';
        return sendJson(res, 200, await runCppCommand(() => setTaskCompletion(id, done), true));
      }

      if (segments.length !== 1) throw new HttpError(404, 'Endpoint not found.');
      const body = await readJsonBody(req);
      if (typeof body.title !== 'string') throw new HttpError(400, 'New title is required.');
      const title = body.title.replace(/[\r\n]+/g, ' ').trim();
      if (!title) throw new HttpError(400, 'New title is required.');
      return sendJson(res, 200, await runCppCommand(() => editTask(id, title), true));
    }

    if (req.method === 'DELETE' && pathname === '/api/tasks/completed') {
      return sendJson(res, 200, await runCppCommand(clearCompletedTasks, true));
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
      const id = parseTaskId(pathname.slice('/api/tasks/'.length));
      return sendJson(res, 200, await runCppCommand(() => removeTask(id), true));
    }

    return sendJson(res, 404, { error: 'Endpoint not found.' });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : processFailure ? 503 : 502;
    console.error(`[bridge] ${error.message}`);
    return sendJson(res, status, { error: error.message || 'todo.cpp request failed.' });
  }
}

const server = http.createServer((req, res) => {
  void handleRequest(req, res);
});

server.listen(port, () => {
  console.log(`Bridge running at http://localhost:${port}`);
  console.log(`Driving C++ executable: ${executablePath}`);
});

function shutdown() {
  server.close(() => {
    if (!processFailure && cppProcess.stdin.writable) writeMenuChoice('0');
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
