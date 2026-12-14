import { useState } from 'react';
import { API_BASE_URL, decodeViewer, fetchApi, readCookie } from '../../lib/animais';

const INITIAL_FORM = { name: '', email: '', password: '', clinicaId: '' };

export async function getServerSideProps(context) {
  const token = readCookie(context.req.headers.cookie, 'miau_token');
  if (!token) {
    return { props: { token: '', role: null, veterinarios: [], error: 'Sem sessão. Faz login como administrador.' } };
  }

  const viewer = decodeViewer(token);
  if (viewer?.role !== 'ADMIN') {
    return { props: { token, role: viewer?.role ?? null, veterinarios: [], error: 'Acesso reservado a administradores.' } };
  }

  try {
    const [veterinarios, clinicas] = await Promise.all([
      fetchApi('/api/v1/admin/veterinarios', token),
      fetchApi('/api/v1/clinicas', token),
    ]);
    return { props: { token, role: viewer.role, veterinarios, clinicas, error: null } };
  } catch (error) {
    return { props: { token, role: viewer.role, veterinarios: [], error: error.message } };
  }
}

export default function AdminVeterinariosPage({ token, role, veterinarios: initialVeterinarios, clinicas = [], error }) {
  const [veterinarios, setVeterinarios] = useState(initialVeterinarios);
  const [form, setForm] = useState(INITIAL_FORM);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const isAdmin = role === 'ADMIN';

  async function refresh() {
    const data = await fetchApi('/api/v1/admin/veterinarios', token);
    setVeterinarios(data);
  }

  async function handleCreate(event) {
    event.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/admin/veterinarios`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({ ok: false, text: payload.message || 'Erro ao criar veterinário.' });
        return;
      }
      setForm(INITIAL_FORM);
      setStatus({ ok: true, text: `Veterinário criado: ${payload.name} (${payload.email}).` });
      await refresh();
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setSaving(false);
    }
  }

  async function atualizar(vet, patch, mensagem) {
    setStatus(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/admin/veterinarios/${vet.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({ ok: false, text: payload.message || 'Erro ao atualizar veterinário.' });
        return;
      }
      setStatus({ ok: true, text: mensagem(payload) });
      await refresh();
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    }
  }

  return (
    <main>
      <div className="page-intro">
        <h1>Gestão de veterinários</h1>
        <p>Backoffice de administração. Apenas administradores podem criar e gerir contas de veterinários.</p>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {status && <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : 'error'} data-testid="admin-vets-status">{status.text}</p>}

      {isAdmin && (
        <>
          <section className="card">
            <h2>Criar veterinário</h2>
            <form onSubmit={handleCreate} className="stack" data-testid="admin-create-vet-form">
              <div className="field">
                <label htmlFor="vet-name">Nome</label>
                <input id="vet-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="vet-email">Email</label>
                <input id="vet-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="vet-password">Password inicial</label>
                <input id="vet-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} required />
              </div>
              <div className="field">
                <label htmlFor="vet-clinica">Clínica</label>
                <select id="vet-clinica" value={form.clinicaId} onChange={(e) => setForm({ ...form, clinicaId: e.target.value })} required>
                  <option value="">Selecionar clínica…</option>
                  {clinicas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
              <div className="actions">
                <button type="submit" disabled={saving}>{saving ? 'A criar…' : 'Criar veterinário'}</button>
              </div>
            </form>
          </section>

          <section className="card">
            <h2>Veterinários</h2>
            {veterinarios.length === 0 ? (
              <p className="meta">Sem veterinários registados.</p>
            ) : (
              <table className="table" data-testid="admin-vets-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Clínica</th>
                    <th>Estado</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {veterinarios.map((vet) => (
                    <tr key={vet.id} data-testid={`vet-row-${vet.email}`}>
                      <td>{vet.name}</td>
                      <td>{vet.email}</td>
                      <td>
                        <select
                          aria-label={`Clínica de ${vet.name}`}
                          value={vet.clinicaId ?? ''}
                          onChange={(e) => atualizar(vet, { clinicaId: e.target.value }, (v) => `Clínica atualizada: ${v.name}.`)}
                        >
                          <option value="" disabled>Sem clínica</option>
                          {clinicas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                      </td>
                      <td>{vet.ativo ? 'Ativo' : 'Desativado'}</td>
                      <td>
                        <button type="button" className="secondary" onClick={() => atualizar(vet, { ativo: !vet.ativo }, (v) => `Veterinário ${v.ativo ? 'reativado' : 'desativado'}: ${v.name}.`)}>
                          {vet.ativo ? 'Desativar' : 'Reativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </main>
  );
}
