import { useState, useEffect } from 'react';
import Link from 'next/link';
import { API_BASE_URL, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatDataHora } from '../lib/datas.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}

export async function getServerSideProps({ req }) {
  const denied = requireAuthSSR(req, ['SEGURADORA']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');

  let pedidos = [];
  let error = null;
  try {
    pedidos = await fetchApi('/api/v1/seguradoras/me/pedidos-validacao', token);
  } catch (e) {
    if (e.status === 401 || e.status === 403) return { notFound: true };
    error = e.message;
  }
  return { props: { initial: pedidos || [], error: error || null } };
}

export default function SeguradoraPage({ initial = [], error }) {
  const [pedidos, setPedidos] = useState(initial);
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [pedido, setPedido] = useState(null);
  const [dossie, setDossie] = useState(null);
  const [msg, setMsg] = useState(null);
  const [msgErr, setMsgErr] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deciding, setDeciding] = useState(null);

  useEffect(() => {
    setPedidos(initial || []);
  }, [initial]);

  async function carregarDetalhe(pedidoId) {
    if (!UUID_PATTERN.test(pedidoId)) return;
    setLoading(true); setMsgErr(null); setDossie(null); setPedido(null);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(pedidoId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await safeJson(res);
      if (!res.ok) { setMsgErr(body?.message || `Erro ${res.status}`); return; }
      // body = { pedido, dossie }
      setPedido(body.pedido);
      setDossie(body.dossie);
      setSelectedPedido(pedidoId);
    } catch (err) { setMsgErr(err.message); } finally { setLoading(false); }
  }

  async function registarDecisao(estado, motivo) {
    if (!selectedPedido) return;
    setDeciding(selectedPedido); setMsgErr(null);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(selectedPedido)}/decisao`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado, motivoDecisao: motivo }),
      });
      const body = await safeJson(res);
      if (!res.ok) { setMsgErr(body?.message || `Erro ${res.status}`); return; }
      setMsg(`Decisão ${estado} registada com sucesso.`);
      // body é o pedido atualizado (PedidoValidacao)
      setPedido(body);
      setSelectedPedido(selectedPedido);
      // Refresh list
      const token2 = readCookie(document.cookie, 'miau_token');
      const res2 = await fetch(`${API_BASE_URL}/api/v1/seguradoras/me/pedidos-validacao`, {
        headers: { Authorization: `Bearer ${token2}` },
      });
      const lista = await safeJson(res2);
      if (res2.ok) setPedidos(lista || []);
    } catch (err) { setMsgErr(err.message); } finally { setDeciding(null); }
  }

  async function descarregarPdf() {
    if (!dossie?.consulta?.consultaId) return;
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const res = await fetch(`${API_BASE_URL}/api/v1/seguradoras/me/pedidos-validacao/${encodeURIComponent(selectedPedido)}/documento/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const body = await safeJson(res); setMsgErr(body?.message || `Erro ${res.status}`); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consulta-${dossie.consulta.consultaId}-documento.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) { setMsgErr(err.message); }
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Inbox Seguradora</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Inbox Seguradora</h1>
        <p>Pedidos de validação de consultas para a sua seguradora parceira.</p>
      </div>

      {msg && <p role="status" style={{ marginBottom: 12 }}>{msg}</p>}
      {msgErr && <p role="alert" style={{ marginBottom: 12 }}>{msgErr}</p>}

      <section className="card">
        <h2>Caixa de entrada</h2>
        {pedidos.length === 0 ? (
          <p className="meta">Não tem pedidos de validação pendentes.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Consulta</th>
                <th>Animal</th>
                <th>Tutor</th>
                <th>Apólice</th>
                <th>Estado</th>
                <th>Criado em</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.pedidoId}>
                  <td title={p.consultaId}>{p.consultaId.slice(0, 8)}…</td>
                  <td>{p.animalNome || p.animalId}</td>
                  <td>{p.tutorNome || p.tutorId}</td>
                  <td>{p.numeroApolice}</td>
                  <td>
                    <span style={{ textTransform: 'lowercase' }}>{p.estado}</span>
                  </td>
                  <td><time dateTime={p.criadoEm}>{formatDataHora(p.criadoEm)}</time></td>
                  <td>
                    <button type="button" onClick={() => carregarDetalhe(p.pedidoId)} disabled={loading}>
                      {loading && selectedPedido === p.pedidoId ? 'A carregar…' : 'Ver dossiê'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {dossie && (
        <section className="card" style={{ marginTop: 20 }}>
          <h2>Dossiê do pedido</h2>
          <dl>
            <dt>Pedido</dt><dd>{pedido?.pedidoId}</dd>
            <dt>Consulta</dt><dd>{dossie.consulta.consultaId}</dd>
            <dt>Estado da consulta</dt><dd>{dossie.consulta.estado}</dd>
            <dt>Data/Hora</dt><dd><time dateTime={dossie.consulta.dataHora}>{formatDataHora(dossie.consulta.dataHora)}</time></dd>
            <dt>Motivo</dt><dd>{dossie.consulta.motivo ?? '—'}</dd>
            {dossie.consulta.concluidaEm ? (
              <>
                <dt>Concluída em</dt>
                <dd><time dateTime={dossie.consulta.concluidaEm}>{formatDataHora(dossie.consulta.concluidaEm)}</time></dd>
              </>
            ) : null}
            <dt>Animal</dt><dd>{dossie.animal.name} ({dossie.animal.species}{dossie.animal.breed ? ', ' + dossie.animal.breed : ''})</dd>
            <dt>Microchip</dt><dd>{dossie.animal.microchip ?? '—'}</dd>
            <dt>Tutor</dt><dd>{dossie.tutor.nome} — {dossie.tutor.email}</dd>
            <dt>Veterinário</dt><dd>{dossie.veterinario.name}</dd>
            <dt>Seguradora</dt><dd>{pedido?.seguradora?.nome}</dd>
            <dt>Nº Apólice</dt><dd>{pedido?.numeroApolice}</dd>
            <dt>Estado do pedido</dt><dd>{pedido?.estado}</dd>
            {pedido?.motivoDecisao ? (
              <>
                <dt>Motivo da decisão</dt>
                <dd>{pedido.motivoDecisao}</dd>
              </>
            ) : null}
            {pedido?.decididoEm ? (
              <>
                <dt>Decidido em</dt>
                <dd><time dateTime={pedido.decididoEm}>{formatDataHora(pedido.decididoEm)}</time></dd>
              </>
            ) : null}
          </dl>

          {dossie.documento && (
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="button" onClick={descarregarPdf} disabled={loading || deciding}>
                {deciding === selectedPedido ? 'A decidir…' : 'Descarregar PDF da consulta'}
              </button>
              <p className="meta">Documento: {dossie.documento.versaoTemplate} · emitido em {formatDataHora(dossie.documento.emitidoEm)}</p>
            </div>
          )}

          {pedido?.estado === 'PENDENTE' && (
            <div className="actions" style={{ marginTop: 16 }}>
              <label>Registar decisão</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <textarea id="motivo" rows={2} placeholder="Motivo da decisão (obrigatório)" style={{ flex: 1 }} />
                <button type="button" onClick={() => registarDecisao('ACEITE', document.getElementById('motivo')?.value)} disabled={deciding === selectedPedido}>
                  Aceitar
                </button>
                <button type="button" onClick={() => registarDecisao('RECUSADA', document.getElementById('motivo')?.value)} disabled={deciding === selectedPedido}>
                  Recusar
                </button>
              </div>
              <p className="meta">O motivo é obrigatório para registar a decisão.</p>
            </div>
          )}

          <div style={{ marginTop: 12 }}>
            <Link href="/seguradora" className="btn secondary-btn">Voltar à inbox</Link>
          </div>
        </section>
      )}
    </main>
  );
}
