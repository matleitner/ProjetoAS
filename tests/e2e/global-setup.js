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

async function isUp(url, options = {}) {
  try { const r = await fetch(url, options); return r.ok; } catch { return false; }
}

export default async function globalSetup() {
  const reset = spawnSync('npm', ['run', 'db:reset'], { stdio: 'inherit' });
  if (reset.status !== 0) {
    throw new Error('Falha ao aplicar o seed determinístico antes dos testes E2E.');
  }

  mkdirSync(LOG_DIR, { recursive: true });
  const token = makeToken();
  const apiUp = await isUp(`${API_URL}/api/v1/animais/${ANIMAL_ID}`, { headers: { Authorization: `Bearer ${token}` } });
  const webUp = await isUp(WEB_URL);

  if (apiUp && webUp) {
    // Serviços já estão a correr (reutilizar).
    writeFileSync(PID_FILE, JSON.stringify([]));
    return;
  }

  const apiOut = createWriteStream(`${LOG_DIR}/miau-e2e-api.log`);
  const webOut = createWriteStream(`${LOG_DIR}/miau-e2e-web.log`);
  const webPort = process.env.WEB_PORT ?? '3000';
  const api = apiUp ? null : spawn('npm', ['run', 'dev:api'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: process.env });
  const web = webUp ? null : spawn('npx', ['next', 'dev', 'apps/web', '-p', String(webPort)], { stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: process.env });
  api?.stdout?.pipe(apiOut); api?.stderr?.pipe(apiOut);
  web?.stdout?.pipe(webOut); web?.stderr?.pipe(webOut);
  const pids = [api?.pid, web?.pid].filter(Boolean);

  mkdirSync(dirname(PID_FILE), { recursive: true });
  writeFileSync(PID_FILE, JSON.stringify(pids));

  try {
    await waitFor(`${API_URL}/api/v1/animais/${ANIMAL_ID}`, { headers: { Authorization: `Bearer ${token}` } });
    await waitFor(WEB_URL);
  } catch (error) {
    stopProcessGroups(pids);
    throw error;
  }
}
