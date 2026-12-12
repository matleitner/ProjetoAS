import { useState } from 'react';

const PROFILES = [
  { label: 'Tutor Ana', sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', role: 'TUTOR', note: 'Dona da Luna (área de animais, consultas, internamento).' },
  { label: 'Tutor Bruno', sub: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', role: 'TUTOR', note: 'Dono do Milo.' },
  { label: 'Veterinário Dra. Marta', sub: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', role: 'VETERINARIO', note: 'Associada à Luna (monitorização, passaporte clínico, boletim/limites).' },
  { label: 'Veterinário Dr. Pedro', sub: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', role: 'VETERINARIO', note: 'Veterinário (seed).' },
  { label: 'Seguradora PetSeguro', sub: '11111111-aaaa-4bbb-8ccc-111111111111', role: 'SEGURADORA', note: 'Seguradora parceira ativa — dona do pedido da Luna (PetSeguro).' },
  { label: 'Seguradora AnimalCare', sub: '22222222-aaaa-4bbb-8ccc-222222222222', role: 'SEGURADORA', note: 'Seguradora parceira ativa — não tem pedidos da PetSeguro (teste de isolamento).' },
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

export default function LoginPage() {
  const [secret, setSecret] = useState('miau-local-dev-secret');
  const [status, setStatus] = useState(null);
  const [current, setCurrent] = useState('');

  async function handleLogin(profile) {
    try {
      const token = await signJwt({ sub: profile.sub, role: profile.role, secret });
      document.cookie = `miau_token=${encodeURIComponent(token)}; path=/`;
      setCurrent(readCookie('miau_token'));
      setStatus({ ok: true, text: `Sessão definida: ${profile.label} (${profile.role}).` });
    } catch (e) {
      setStatus({ ok: false, text: `Erro ao gerar token: ${e.message}` });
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
        <h1>Login (desenvolvimento)</h1>
        <p>Seleciona um perfil para gerar um JWT local e definir o cookie <code>miau_token</code>. Não altera a lógica do backend.</p>
      </div>

      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : undefined}>
          {status.text}
        </p>
      )}

      <section className="card">
        <h2>Segredo JWT</h2>
        <div className="field">
          <label htmlFor="jwt-secret">JWT_SECRET (deve coincidir com o da API)</label>
          <input id="jwt-secret" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </div>
        <p className="meta">Default local: <code>miau-local-dev-secret</code> (ver <code>.env</code>).</p>
      </section>

      <section className="card">
        <h2>Perfis</h2>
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
