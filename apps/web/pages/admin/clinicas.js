import { useState } from 'react';
import { API_BASE_URL, decodeViewer, fetchApi, readCookie } from '../../lib/animais';
import { requireAuthSSR } from '../../lib/guard';

const INITIAL_FORM = { nome: '', morada: '', cidade: '', telefone: '', email: '' };

export async function getServerSideProps(context) {
  const denied = requireAuthSSR(context.req, ['ADMIN']);
  if (denied) return denied;
  const token = readCookie(context.req.headers.cookie, 'miau_token');
  const viewer = decodeViewer(token);
  try {
    const clinicas = await fetchApi('/api/v1/clinicas', token);
    return { props: { token, role: viewer.role, clinicas, error: null } };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { token, role: viewer?.role ?? null, clinicas: [], error: error.message } };
  }
}

export default function AdminClinicasPage({ token, role, clinicas: initialClinicas, error }) {
  const [clinicas, setClinicas] = useState(initialClinicas);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const isAdmin = role === 'ADMIN';

  async function refresh() {
    const data = await fetchApi('/api/v1/clinicas', token);
    setClinicas(data);
  }

  function startEdit(c) {
    setEditingId(c.id);
    setForm({ nome: c.nome || '', morada: c.morada || '', cidade: c.cidade || '', telefone: c.telefone || '', email: c.email || '' });
    setStatus(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const isEdit = Boolean(editingId);
      const response = await fetch(`${API_BASE_URL}/api/v1/clinicas${isEdit ? `/${encodeURIComponent(editingId)}` : ''}`, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({ ok: false, text: payload.message || 'Erro ao guardar clínica.' });
        return;
      }
      setStatus({ ok: true, text: isEdit ? `Clínica atualizada: ${payload.nome}.` : `Clínica criada: ${payload.nome}.` });
      setForm(INITIAL_FORM);
      setEditingId(null);
      await refresh();
    } catch (e) {
      setStatus({ ok: false, text: e.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <div className="page-intro">
        <h1>Gestão de clínicas</h1>
        <p>Registo de clínicas/parceiros. O administrador pode criar clínicas e associar veterinários a cada uma.</p>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      {status && <p role={status.ok ? 'status' : 'alert'} className={status.ok ? 'notice-ok' : 'error'}>{status.text}</p>}

      {isAdmin && (
        <section className="card">
          <h2>{editingId ? 'Editar clínica' : 'Criar clínica'}</h2>
          <form onSubmit={handleSubmit} className="stack">
            <div className="field">
              <label htmlFor="c-nome">Nome</label>
              <input id="c-nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
            </div>
            <div className="field">
              <label htmlFor="c-morada">Morada</label>
              <input id="c-morada" value={form.morada} onChange={(e) => setForm({ ...form, morada: e.target.value })} placeholder="Rua, nº, localidade" />
            </div>
            <div className="field">
              <label htmlFor="c-cidade">Cidade</label>
              <input id="c-cidade" value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="c-telefone">Telefone</label>
              <input id="c-telefone" value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="c-email">Email</label>
              <input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="actions">
              <button type="submit" disabled={saving}>{saving ? 'A guardar…' : (editingId ? 'Guardar alterações' : 'Criar clínica')}</button>
              {editingId && <button type="button" className="secondary" onClick={cancelEdit}>Cancelar</button>}
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <h2>Clínicas registadas</h2>
        {clinicas.length === 0 ? <p className="meta">Sem clínicas registadas.</p> : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Morada</th>
                <th>Cidade</th>
                <th>Telefone</th>
                <th>Email</th>
                <th>Veterinários</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {clinicas.map((c) => (
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  <td>{c.morada || '—'}</td>
                  <td>{c.cidade || '—'}</td>
                  <td>{c.telefone || '—'}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.totalVeterinarios ?? 0}</td>
                  <td>{isAdmin && <button type="button" className="secondary" onClick={() => startEdit(c)}>Editar</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
