import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { API_BASE_URL } from '../lib/animais.js';

export default function RegistoPage() {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [contacto, setContacto] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, email, password, contacto: contacto || null }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ ok: false, text: body.message || 'Erro ao criar conta.' });
        return;
      }
      document.cookie = `miau_token=${encodeURIComponent(body.token)}; path=/`;
      setStatus({ ok: true, text: 'Conta criada com sucesso. A redirecionar...' });
      router.push('/');
    } catch (err) {
      setStatus({ ok: false, text: err.message || 'Erro de rede.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="page-intro">
        <h1>Criar conta</h1>
        <p>Regista-te como tutor para acompanhares os teus animais na MIAU.</p>
      </div>

      {status && (
        <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : undefined}>
          {status.text}
        </p>
      )}

      <section className="card">
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="nome">Nome</label>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>
          <div className="field">
            <label htmlFor="contacto">Contacto (opcional)</label>
            <input id="contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} />
          </div>
          <div className="actions">
            <button type="submit" disabled={loading}>{loading ? 'A criar conta...' : 'Criar conta'}</button>
            <Link href="/login" className="secondary">Já tenho conta</Link>
          </div>
        </form>
      </section>
    </main>
  );
}
