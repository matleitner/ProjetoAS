import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { ANIMAL_ID, API_URL, WEB_URL, makeToken } from './fixtures.js';

const PID_FILE = '/tmp/opencode/miau-e2e-pids.json';
const LOG_DIR = '/tmp/opencode';

function tailLog(file) {
  try {
    if (!existsSync(file)) return '';
    const text = readFileSync(file, 'utf8');
    return text.split('\n').slice(-40).join('\n');
  } catch {
    return '';
  }
}

async function waitFor(url, options = {}, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return;
      lastError = new Error(`HTTP ${response.status} em ${url}`);
    } catch (error) {
      lastError = error;
    }

    await delay(250);
  }

  const apiLog = tailLog(`${LOG_DIR}/miau-e2e-api.log`);
  const webLog = tailLog(`${LOG_DIR}/miau-e2e-web.log`);
  const extra = [apiLog ? `\n--- api log ---\n${apiLog}` : '', webLog ? `\n--- web log ---\n${webLog}` : ''].join('');
  throw new Error(`Serviço não ficou pronto: ${url}. ${lastError?.message ?? ''}${extra}`);
}

function stopProcessGroups(pids) {
  for (const pid of pids) {
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      // O processo já terminou.
    }
  }
}

export default async function globalSetup() {
  const reset = spawnSync('npm', ['run', 'db:reset'], { stdio: 'inherit' });
  if (reset.status !== 0) {
    throw new Error('Falha ao aplicar o seed determinístico antes dos testes E2E.');
  }

  mkdirSync(LOG_DIR, { recursive: true });
  const apiOut = createWriteStream(`${LOG_DIR}/miau-e2e-api.log`);
  const webOut = createWriteStream(`${LOG_DIR}/miau-e2e-web.log`);
  const api = spawn('npm', ['run', 'dev:api'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const web = spawn('npm', ['run', 'dev:web'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  api.stdout?.pipe(apiOut); api.stderr?.pipe(apiOut);
  web.stdout?.pipe(webOut); web.stderr?.pipe(webOut);
  const pids = [api.pid, web.pid];

  mkdirSync(dirname(PID_FILE), { recursive: true });
  writeFileSync(PID_FILE, JSON.stringify(pids));

  try {
    const token = makeToken();
    await waitFor(`${API_URL}/api/v1/animais/${ANIMAL_ID}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    await waitFor(WEB_URL);
  } catch (error) {
    stopProcessGroups(pids);
    throw error;
  }
}
