import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { API_BASE_URL } from '../lib/animais.js';

const DEV_PROFILES = [
  { label: 'Tutor Ana', sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', role: 'TUTOR', note: 'Dona da Luna (área de animais, consultas, internamento).' },
  { label: 'Tutor Bruno', sub: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', role: 'TUTOR', note: 'Dono do Milo.' },
  { label: 'Veterinário Dra. Marta', sub: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: 'VETERINARIO', note: 'Associada à Luna (monitorização, passaporte clínico, boletim/limites).' },
  { label: 'Veterinário Dr. Pedro', sub: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', role: 'VETERINARIO', note: 'Veterinário (seed).' },
  { label: 'Seguradora PetSeguro', sub: '11111111-aaaa-4bbb-8ccc-111111111111', role: 'SEGURADORA', note: 'Seguradora parceira ativa — dona do pedido da Luna (PetSeguro).' },
  { label: 'Seguradora AnimalCare', sub: '22222222-aaaa-4bbb-8ccc-222222222222', role: 'SEGURADORA', note: 'Seguradora parceira ativa — não tem pedidos da PetSeguro (teste de isolamento).' },
  { label: 'Administrador', sub: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', role: 'ADMIN', note: 'Gestão de contas de veterinários (backoffice).' },
  { label: 'Seguradora (demonstração)', sub: '99999999-eeee-4eee-8eee-eeeeeeeeeeee', role: 'SEGURADORA', note: 'Perfil de demonstração: o backend atual não modela este papel/permissões.' },
];

function base64url(bytes) {
  let str = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (const b of arr) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64urlJson(obj) { return base64url(new TextEncoder().encode(JSON.stringify(obj))); }
async function signJwt({ sub, role, secret }) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub, role, iat: now, exp: now + 3600 };
  const data = `${base64urlJson(header)}.${base64urlJson(payload)}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return `${data}.${base64url(sig)}`;
}
function readCookie(name) {
  const entry = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : '';
}

export default function LoginPage() {
  const router = useRouter();
  const devLoginEnabled = process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [secret, setSecret] = useState('miau-local-dev-secret');
  const [current, setCurrent] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ ok: false, text: body.message || 'Credenciais inválidas.' });
        return;
      }
      document.cookie = `miau_token=${encodeURIComponent(body.token)}; path=/`;
      setStatus({ ok: true, text: `Sessão iniciada: ${body.user?.nome || body.user?.email || 'utilizador'}.` });
      router.push('/');
    } catch (err) {
      setStatus({ ok: false, text: err.message || 'Erro de rede.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleDevLogin(profile) {
    try {
      const token = await signJwt({ sub: profile.sub, role: profile.role, secret });
      document.cookie = `miau_token=${encodeURIComponent(token)}; path=/`;
      setCurrent(readCookie('miau_token'));
      setStatus({ ok: true, text: `Sessão definida: ${profile.label} (${profile.role}).` });
      router.push('/');
    } catch (e) {
      setStatus({ ok: false, text: `Erro ao gerar token: ${e.message}` });
    }
  }

  function handleLogout() {
    document.cookie = 'miau_token=; path=/; max-age=0';
    setCurrent('');
    setStatus({ ok: true, text: 'Sessão terminada.' });
  }

  return (
    <main>
      <div className="page-intro">
        <h1>Iniciar sessão</h1>
        <p>Entra com a tua conta MIAU ou cria uma nova conta de tutor.</p>
      </div>

      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : undefined}>
          {status.text}
        </p>
      )}

      <section className="card">
        <h2>Login</h2>
        <form onSubmit={handleLogin}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div className="actions">
            <button type="submit" disabled={loading}>{loading ? 'A entrar...' : 'Entrar'}</button>
            <Link href="/registo" className="secondary">Criar conta</Link>
          </div>
        </form>
        <p className="meta">Admin seed: <code>admin@miau.pt</code> / <code>Admin123!</code></p>
      </section>

      {devLoginEnabled && (
        <section className="card">
          <h2>Login de desenvolvimento (perfis seed)</h2>
          <p className="meta">Disponível apenas quando <code>NEXT_PUBLIC_ENABLE_DEV_LOGIN=true</code>. Não altera a lógica do backend.</p>
          <div className="field">
            <label htmlFor="jwt-secret">JWT_SECRET (deve coincidir com o da API)</label>
            <input id="jwt-secret" value={secret} onChange={(e) => setSecret(e.target.value)} />
          </div>
          <ul className="clean">
            {DEV_PROFILES.map((p) => (
              <li key={p.sub + p.role}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{p.label}</strong> <span className="badge">{p.role}</span>
                    <div className="meta">{p.note}</div>
                  </div>
                  <button type="button" className="secondary" onClick={() => handleDevLogin(p)}>Entrar (dev)</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="secondary" onClick={handleLogout}>Terminar sessão (remover cookie)</button>
          </div>
          <p className="meta">Cookie atual:</p>
          <textarea readOnly rows={2} value={current} onFocus={() => setCurrent(readCookie('miau_token'))} placeholder="(sem cookie)" />
        </section>
      )}
    </main>
  );
}
