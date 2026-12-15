import { useState } from 'react';
import { API_BASE_URL, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';

async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}

export async function getServerSideProps({ req }) {
  const denied = requireAuthSSR(req, ['TUTOR']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');
  try {
    const [perfil, seguradoras] = await Promise.all([
      fetchApi('/api/v1/tutores/me', token),
      fetchApi('/api/v1/seguradoras', token),
    ]);
    return { props: { initial: perfil, seguradoras, error: null } };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { initial: null, seguradoras: [], error: error.message } };
  }
}

export default function PerfilPage({ initial, seguradoras, error }) {
  const [perfil, setPerfil] = useState(initial);
  const [name, setName] = useState(initial?.nome || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [contacto, setContacto] = useState(initial?.contacto || '');
  const [seguradoraParceiraId, setSeguradoraParceiraId] = useState(initial?.seguradora?.id || '');
  const [numeroApolice, setNumeroApolice] = useState(initial?.numeroApolice || '');
  const [msg, setMsg] = useState(null);
  const [msgErr, setMsgErr] = useState(null);
  const [saving, setSaving] = useState(false);

  async function guardar(e) {
    e.preventDefault();
    setMsg(null); setMsgErr(null); setSaving(true);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/tutores/me`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, contacto, seguradoraParceiraId, numeroApolice }),
      });
      const body = await safeJson(res);
      if (!res.ok) { setMsgErr(body?.message || `Erro ${res.status}`); return; }
      setPerfil(body);
      setMsg('Perfil atualizado com sucesso.');
    } catch (err) {
      setMsgErr(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return <main><h1>MIAU — Perfil do tutor</h1><p role="alert">{error}</p></main>;
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Perfil do tutor</h1>
        <p>Gerir os seus dados pessoais e de seguro.</p>
      </div>

      <section className="card" style={{ maxWidth: 720 }}>
        <h2>Dados do tutor</h2>
        <p className="meta">Identificador: <strong>{perfil?.tutorId}</strong></p>
        <form onSubmit={guardar}>
          <label htmlFor="nome">Nome</label>
          <input id="nome" value={name} onChange={(e) => setName(e.target.value)} required />

          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

          <label htmlFor="contacto">Número de contacto</label>
          <input id="contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} required />

          <label htmlFor="seguradora">Seguradora parceira</label>
          <select id="seguradora" value={seguradoraParceiraId} onChange={(e) => setSeguradoraParceiraId(e.target.value)} required>
            <option value="">(selecionar)</option>
            {seguradoras.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
          </select>

          <label htmlFor="apolice">Nº de apólice</label>
          <input id="apolice" value={numeroApolice} onChange={(e) => setNumeroApolice(e.target.value)} required />

          {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
          {msgErr && <p role="alert" style={{ marginTop: 10 }}>{msgErr}</p>}

          <div className="actions">
            <button type="submit" disabled={saving}>{saving ? 'A guardar…' : 'Guardar perfil'}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
