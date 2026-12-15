import { useState } from 'react';
import { API_BASE_URL, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatDataHora } from '../lib/datas.js';

async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}

export async function getServerSideProps({ req }) {
  const denied = requireAuthSSR(req, ['TUTOR']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');
  try {
    const [perfil, seguradoras, animais] = await Promise.all([
      fetchApi('/api/v1/tutores/me/seguro', token),
      fetchApi('/api/v1/seguradoras', token),
      fetchAnimais(token),
    ]);
    const listas = await Promise.all(
      (animais || []).map((a) => fetchApi(`/api/v1/consultas?animalId=${encodeURIComponent(a.id)}`, token).catch(() => []))
    );
    const consultas = listas.flat().filter((c) => c.animalId);
    // enriquecer com nome do animal
    const byId = new Map((animais || []).map((a) => [a.id, a.name]));
    const enriquecidas = consultas.map((c) => ({ ...c, animalName: byId.get(c.animalId) || c.animalId }));
    return { props: { initial: perfil, seguradoras, consultas: enriquecidas, error: null } };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { initial: null, seguradoras: [], consultas: [], error: error.message } };
  }
}

export default function SeguroPage({ initial, seguradoras, consultas, error }) {
  const [perfil, setPerfil] = useState(initial);
  const [email, setEmail] = useState(initial?.email || '');
  const [contacto, setContacto] = useState(initial?.contacto || '');
  const [seguradoraParceiraId, setSeguradoraParceiraId] = useState(initial?.seguradora?.id || '');
  const [numeroApolice, setNumeroApolice] = useState(initial?.numeroApolice || '');
  const [msg, setMsg] = useState(null);
  const [msgErr, setMsgErr] = useState(null);
  const [saving, setSaving] = useState(false);

  const [selectedConsulta, setSelectedConsulta] = useState(consultas[0]?.consultaId || '');
  const [pedidos, setPedidos] = useState([]);
  const [pedidosMsg, setPedidosMsg] = useState(null);
  const [loadingPedidos, setLoadingPedidos] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function guardarPerfil(e) {
    e.preventDefault();
    setMsg(null); setMsgErr(null); setSaving(true);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/tutores/me/seguro`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, contacto, seguradoraParceiraId, numeroApolice }),
      });
      const body = await safeJson(res);
      if (!res.ok) { setMsgErr(body?.message || `Erro ${res.status}`); return; }
      setPerfil(body); setMsg('Dados de seguro atualizados.');
    } catch (err) { setMsgErr(err.message); } finally { setSaving(false); }
  }

  async function carregarPedidos(consultaId) {
    if (!consultaId) return;
    setLoadingPedidos(true); setPedidosMsg(null);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/consultas/${encodeURIComponent(consultaId)}/pedidos-validacao`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await safeJson(res);
      if (!res.ok) { setPedidosMsg(body?.message || `Erro ${res.status}`); setPedidos([]); return; }
      setPedidos(body || []);
    } catch (err) { setPedidosMsg(err.message); } finally { setLoadingPedidos(false); }
  }

  async function submeter() {
    if (!selectedConsulta) return;
    setSubmitting(true); setPedidosMsg(null);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/consultas/${encodeURIComponent(selectedConsulta)}/pedidos-validacao`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const body = await safeJson(res);
      if (!res.ok) { setPedidosMsg(body?.message || `Erro ${res.status}`); return; }
      await carregarPedidos(selectedConsulta);
    } catch (err) { setPedidosMsg(err.message); } finally { setSubmitting(false); }
  }

  if (error) {
    return <main><h1>MIAU — Seguro / Validação</h1><p role="alert">{error}</p></main>;
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Seguro / Validação</h1>
        <p>Gerir os dados de seguro do tutor e submeter consultas à seguradora parceira.</p>
      </div>

      <div className="grid split">
        <section className="card">
          <h2>Perfil de seguro do tutor</h2>
          <p className="meta">Tutor: <strong>{perfil?.nome}</strong></p>
          <form onSubmit={guardarPerfil}>
            <label htmlFor="email">Email</label>
            <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <label htmlFor="contacto">Número de contacto</label>
            <input id="contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} />
            <label htmlFor="seguradora">Seguradora parceira</label>
            <select id="seguradora" value={seguradoraParceiraId} onChange={(e) => setSeguradoraParceiraId(e.target.value)}>
              <option value="">(selecionar)</option>
              {seguradoras.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
            <label htmlFor="apolice">Nº de apólice</label>
            <input id="apolice" value={numeroApolice} onChange={(e) => setNumeroApolice(e.target.value)} />
            {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
            {msgErr && <p role="alert" style={{ marginTop: 10 }}>{msgErr}</p>}
            <div className="actions"><button type="submit" disabled={saving}>{saving ? 'A guardar…' : 'Guardar'}</button></div>
          </form>
        </section>

        <section className="card">
          <h2>Submeter consulta à seguradora</h2>
          <label htmlFor="consulta">Consulta</label>
          <select id="consulta" value={selectedConsulta} onChange={(e) => setSelectedConsulta(e.target.value)}>
            <option value="">(selecionar consulta)</option>
            {consultas.map((c) => (
              <option key={c.consultaId} value={c.consultaId}>
                {c.animalName || 'Animal'} — {formatDataHora(c.dataHora)}
              </option>
            ))}
          </select>
          <div className="actions" style={{ marginTop: 12 }}>
            <button type="button" className="secondary-btn" onClick={() => carregarPedidos(selectedConsulta)} disabled={!selectedConsulta || loadingPedidos}>
              {loadingPedidos ? 'A carregar…' : 'Ver pedidos'}
            </button>
            <button type="button" onClick={submeter} disabled={!selectedConsulta || submitting}>
              {submitting ? 'A submeter…' : 'Submeter à seguradora'}
            </button>
          </div>
          {pedidosMsg && <p role="alert" style={{ marginTop: 10 }}>{pedidosMsg}</p>}
          <div style={{ marginTop: 16 }}>
            {pedidos.length === 0 ? (
              <p className="meta">Sem pedidos para a consulta selecionada.</p>
            ) : (
              <ul className="clean">
                {pedidos.map((p) => (
                  <li key={p.pedidoId} data-testid="pedido-validacao" data-estado={p.estado} style={{ marginBottom: 10 }}>
                    <strong>{p.estado}</strong> — {p.seguradora?.nome} (apólice {p.numeroApolice})
                    {p.motivoDecisao ? <div className="meta">Motivo: {p.motivoDecisao}</div> : null}
                    {p.decididoEm ? <div className="meta">Decisão: {formatDataHora(p.decididoEm)}</div> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
