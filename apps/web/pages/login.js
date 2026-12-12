import { useState } from 'react';
import { API_BASE_URL } from '../lib/animais';

const PROFILES = [
  { label: 'Tutor Ana', sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', role: 'TUTOR', note: 'Dona da Luna (área de animais, consultas, internamento).' },
  { label: 'Tutor Bruno', sub: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', role: 'TUTOR', note: 'Dono do Milo.' },
  { label: 'Veterinário Dra. Marta', sub: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: 'VETERINARIO', note: 'Associada à Luna (monitorização, passaporte clínico, boletim/limites).' },
  { label: 'Veterinário Dr. Pedro', sub: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', role: 'VETERINARIO', note: 'Veterinário (seed).' },
  { label: 'Administrador', sub: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', role: 'ADMIN', note: 'Gestão de contas de veterinários (backoffice).' },
  { label: 'Seguradora (demonstração)', sub: '99999999-eeee-4eee-8eee-eeeeeeeeeeee', role: 'SEGURADORA', note: 'Perfil de demonstração: o backend atual não modela este papel/permissões.' },
];

function base64url(bytes) {
  let str = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (const b of arr) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64urlJson(obj) {
  return base64url(new TextEncoder().encode(JSON.stringify(obj)));
}

async function signJwt({ sub, role, secret }) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub, role, iat: now, exp: now + 3600 };
  const data = `${base64urlJson(header)}.${base64urlJson(payload)}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${base64url(sig)}`;
}

function readCookie(name) {
  const entry = document.cookie
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}

function setTokenCookie(token) {
  document.cookie = `miau_token=${encodeURIComponent(token)}; path=/`;
}

export default function LoginPage() {
  const [secret, setSecret] = useState('miau-local-dev-secret');
  const [status, setStatus] = useState(null);
  const [current, setCurrent] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleLogin(profile) {
    try {
      const token = await signJwt({ sub: profile.sub, role: profile.role, secret });
      setTokenCookie(token);
      setCurrent(readCookie('miau_token'));
      setStatus({ ok: true, text: `Sessão definida: ${profile.label} (${profile.role}).` });
    } catch (e) {
      setStatus({ ok: false, text: `Erro ao gerar token: ${e.message}` });
    }
  }

  async function handleCredentialLogin(event) {
    event.preventDefault();
    setStatus(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({ ok: false, text: payload.message || 'Credenciais inválidas.' });
        return;
      }
      setTokenCookie(payload.token);
      setCurrent(readCookie('miau_token'));
      setStatus({ ok: true, text: `Sessão iniciada: ${payload.user?.name} (${payload.user?.role}).` });
      setPassword('');
    } catch (e) {
      setStatus({ ok: false, text: `Erro no login: ${e.message}` });
    }
  }

  function handleLogout() {
    document.cookie = 'miau_token=; path=/; max-age=0';
    setCurrent('');
    setStatus({ ok: true, text: 'Cookie miau_token removido.' });
  }

  return (
    <main>
      <div className="page-intro">
        <h1>Login</h1>
        <p>Inicia sessão com email e password (contas geridas) ou usa um perfil de desenvolvimento.</p>
      </div>

      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : undefined} data-testid="login-status">
          {status.text}
        </p>
      )}

      <section className="card">
        <h2>Login com credenciais</h2>
        <form onSubmit={handleCredentialLogin} className="stack">
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="actions">
            <button type="submit">Entrar</button>
          </div>
        </form>
        <p className="meta">Admin seed: <code>admin@miau.pt</code> / <code>Admin123!</code>. Veterinários seed: <code>marta.vet@miau.pt</code> ou <code>pedro.vet@miau.pt</code> / <code>Vet123!</code>.</p>
      </section>

      <section className="card">
        <h2>Perfis de desenvolvimento</h2>
        <p className="meta">Atalho local (gera JWT no browser). Útil para perfis seed sem fluxo de credenciais.</p>
        <div className="field">
          <label htmlFor="jwt-secret">JWT_SECRET (deve coincidir com o da API)</label>
          <input id="jwt-secret" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </div>
        <ul className="clean">
          {PROFILES.map((p) => (
            <li key={p.sub + p.role}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div>
                  <strong>{p.label}</strong> <span className="badge">{p.role}</span>
                  <div className="meta">{p.note}</div>
                  <div className="meta"><code>{p.sub}</code></div>
                </div>
                <button type="button" onClick={() => handleLogin(p)}>Entrar</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="actions">
          <button type="button" className="secondary" onClick={handleLogout}>Terminar sessão (remover cookie)</button>
        </div>
      </section>

      <section className="card">
        <h2>Cookie atual</h2>
        <p className="meta">Valor atual de <code>miau_token</code> (neste browser):</p>
        <textarea readOnly rows={4} value={current} onFocus={() => setCurrent(readCookie('miau_token'))} placeholder="(sem cookie)" />
      </section>
    </main>
  );
}
