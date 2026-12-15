import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { API_BASE_URL, TIPOS_REGISTO, decodeViewer, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { formatData, formatDataHora } from '../lib/datas.js';

async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}

function emptyForm(animal = null) {
  return {
    name: animal?.name || '',
    species: animal?.species || '',
    breed: animal?.breed || '',
    birthDate: animal?.birthDate || '',
    weight: animal?.weight ?? '',
    microchip: animal?.microchip || '',
    clinicalSummary: animal?.clinicalSummary || '',
  };
}

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR', 'VETERINARIO']);
  if (denied) {
    return { redirect: { destination: '/home', permanent: false } };
  }
  const token = readCookie(req.headers.cookie, 'miau_token');
  const { role } = decodeViewer(token);
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;

  try {
    const animais = await fetchAnimais(token);
    const animalId = requestedId ?? animais[0]?.id ?? null;
    if (!animalId) {
      return { props: { role, animais, animal: null, history: { records: [] }, error: null, empty: true } };
    }

    const [animal, history, clinicaInfo] = await Promise.all([
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/historico-clinico`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/clinica`, token).catch(() => ({ clinica: null })),
    ]);

    let clinicas = [];
    if (role === 'TUTOR') {
      clinicas = await fetchApi('/api/v1/clinicas', token).catch(() => []);
    }

    return { props: { role, animais, animal, history, clinica: clinicaInfo.clinica ?? null, clinicas, error: null, empty: false } };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    // If tutor has no animals and requested none, show empty state.
    if (!requestedId && error.status === 404) {
      return { props: { role, animais: [], animal: null, history: { records: [] }, error: null, empty: true } };
    }
    return { props: { role, animais: [], animal: null, history: { records: [] }, error: error.message, empty: false } };
  }
}

function AnimalForm({ mode, initial, onCancel, onSaved, submitLabel }) {
  const [form, setForm] = useState(emptyForm(initial));
  const [saving, setSaving] = useState(false);
  const [msgErr, setMsgErr] = useState(null);

  function set(field) {
    return (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true); setMsgErr(null);
    try {
      const token = readCookie(document.cookie, 'miau_token');
      const isEdit = mode === 'edit' && initial?.id;
      const url = isEdit
        ? `${API_BASE_URL}/api/v1/animais/${encodeURIComponent(initial.id)}`
        : `${API_BASE_URL}/api/v1/animais`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          species: form.species,
          breed: form.breed,
          birthDate: form.birthDate || null,
          weight: form.weight === '' ? null : Number(form.weight),
          microchip: form.microchip,
          clinicalSummary: form.clinicalSummary,
        }),
      });
      const body = await safeJson(res);
      if (!res.ok) {
        setMsgErr(body?.message || `Erro ${res.status}`);
        return;
      }
      onSaved(body);
    } catch (err) {
      setMsgErr(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} aria-label={mode === 'edit' ? 'Editar animal' : 'Registar animal'}>
      <label htmlFor={`${mode}-name`}>Nome</label>
      <input id={`${mode}-name`} value={form.name} onChange={set('name')} required />

      <label htmlFor={`${mode}-species`}>Espécie</label>
      <input id={`${mode}-species`} value={form.species} onChange={set('species')} />

      <label htmlFor={`${mode}-breed`}>Raça</label>
      <input id={`${mode}-breed`} value={form.breed} onChange={set('breed')} />

      <label htmlFor={`${mode}-birthDate`}>Data de nascimento</label>
      <input id={`${mode}-birthDate`} type="date" value={form.birthDate} onChange={set('birthDate')} />

      <label htmlFor={`${mode}-weight`}>Peso (kg)</label>
      <input id={`${mode}-weight`} type="number" step="0.01" min="0" value={form.weight} onChange={set('weight')} />

      <label htmlFor={`${mode}-microchip`}>Microchip</label>
      <input id={`${mode}-microchip`} value={form.microchip} onChange={set('microchip')} />

      <label htmlFor={`${mode}-clinicalSummary`}>Resumo clínico</label>
      <textarea id={`${mode}-clinicalSummary`} value={form.clinicalSummary} onChange={set('clinicalSummary')} rows={4} />

      {msgErr && <p role="alert" style={{ marginTop: 10 }}>{msgErr}</p>}

      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'A guardar…' : submitLabel}</button>
        {onCancel && <button type="button" className="secondary-btn" onClick={onCancel}>Cancelar</button>}
      </div>
    </form>
  );
}

// A key recria a página ao mudar de animal, para o estado (clínica, edição) não passar de um para o outro.
export default function Page(props) {
  return <AnimaisPage key={props.animal?.id} {...props} />;
}

function AnimaisPage({ role = null, animais = [], animal, history, clinica = null, clinicas = [], error, empty }) {
  const router = useRouter();
  const isVet = role === 'VETERINARIO';
  const isTutor = role === 'TUTOR';
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(false);
  const [clinicaAtual, setClinicaAtual] = useState(clinica);
  const [clinicaSelecionada, setClinicaSelecionada] = useState(clinica?.id ?? '');
  const [clinicaMsg, setClinicaMsg] = useState(null);
  const [savingClinica, setSavingClinica] = useState(false);

  async function guardarClinica() {
    setClinicaMsg(null);
    const token = readCookie(document.cookie, 'miau_token');
    if (!token) { setClinicaMsg('Sessão não autenticada.'); return; }
    if (!clinicaSelecionada) { setClinicaMsg('Selecione uma clínica.'); return; }
    setSavingClinica(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${encodeURIComponent(animal.id)}/clinica`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinicaId: clinicaSelecionada }),
      });
      const body = await safeJson(res);
      if (!res.ok) { setClinicaMsg(body?.message ?? `Erro (${res.status}).`); return; }
      setClinicaAtual({ id: body.clinicaId, nome: body.clinicaNome, cidade: body.clinicaCidade ?? null });
      setClinicaMsg('Clínica associada com sucesso.');
    } catch (e) {
      setClinicaMsg(e.message);
    } finally {
      setSavingClinica(false);
    }
  }

  async function removerClinica() {
    setClinicaMsg(null);
    const token = readCookie(document.cookie, 'miau_token');
    if (!token) { setClinicaMsg('Sessão não autenticada.'); return; }
    setSavingClinica(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${encodeURIComponent(animal.id)}/clinica`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 204) {
        const body = await safeJson(res);
        setClinicaMsg(body?.message ?? `Erro (${res.status}).`);
        return;
      }
      setClinicaAtual(null);
      setClinicaSelecionada('');
      setClinicaMsg('Clínica desassociada.');
    } catch (e) {
      setClinicaMsg(e.message);
    } finally {
      setSavingClinica(false);
    }
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Área de animais</h1>
        <p role="alert">{error}</p>
        {isTutor && (
          <section className="card" style={{ marginTop: 16 }}>
            <h2>Registar animal</h2>
            <p className="meta">Pode registar um animal para começar a usar a plataforma.</p>
            <AnimalForm
              mode="create"
              onSaved={(created) => router.push(`/?animalId=${encodeURIComponent(created.id)}`)}
              submitLabel="Registar animal"
            />
          </section>
        )}
      </main>
    );
  }

  if (empty) {
    return (
      <main>
        <div className="page-intro">
          <h1>MIAU — Área de animais</h1>
          <p>Ainda não tem animais registados.</p>
        </div>

        <section className="card" aria-labelledby="empty-animais">
          <h2 id="empty-animais">Sem animais associados</h2>
          <p>Registe o seu primeiro animal para consultar o perfil e o histórico clínico.</p>
          {!showCreate ? (
            <div className="actions">
              <button type="button" onClick={() => setShowCreate(true)}>Registar animal</button>
            </div>
          ) : (
            <div style={{ marginTop: 12 }}>
              <AnimalForm
                mode="create"
                onSaved={(created) => router.push(`/?animalId=${encodeURIComponent(created.id)}`)}
                submitLabel="Registar animal"
              />
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Área de animais</h1>
        <p>{isVet ? 'Todos os animais registados na clínica.' : 'Os animais associados à sua conta.'}</p>
      </div>

      {animais.length > 1 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animal.id}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{isVet && item.tutorName ? ` — tutor: ${item.tutorName}` : ''}
                </option>
              ))}
            </select>
            <button type="submit">Ver animal</button>
          </div>
        </form>
      )}

      {isTutor && (
        <section className="card" aria-labelledby="novo-animal">
          <h2 id="novo-animal">Registar novo animal</h2>
          {!showCreate ? (
            <div className="actions">
              <button type="button" onClick={() => { setShowCreate(true); setEditing(false); }}>Registar animal</button>
            </div>
          ) : (
            <AnimalForm
              mode="create"
              onCancel={() => setShowCreate(false)}
              onSaved={(created) => router.push(`/?animalId=${encodeURIComponent(created.id)}`)}
              submitLabel="Criar animal"
            />
          )}
        </section>
      )}

      <section aria-labelledby="perfil-do-animal" className="card">
        <h2 id="perfil-do-animal">Perfil do animal</h2>
        <h3>{animal.name}</h3>
        {isVet && (() => {
          // CR-01: o veterinário lê qualquer animal; escrever no passaporte exige consulta concluída.
          const resumo = animais.find((item) => item.id === animal.id);
          return (
            <>
              <p className="meta" data-testid="tutor-do-animal">Tutor: {resumo?.tutorName || '—'}</p>
              <p className="meta" data-testid="permissao-passaporte">
                {resumo?.podeRegistarPassaporte
                  ? 'Pode registar entradas no passaporte clínico deste animal.'
                  : 'Só leitura: para registar entradas no passaporte clínico é necessária uma consulta anterior com este animal.'}
              </p>
            </>
          );
        })()}
        <dl>
          <dt>Espécie</dt>
          <dd>{animal.species || '—'}</dd>
          <dt>Raça</dt>
          <dd>{animal.breed || '—'}</dd>
          <dt>Data de nascimento</dt>
          <dd>{animal.birthDate ? formatData(animal.birthDate) : '—'}</dd>
          <dt>Peso</dt>
          <dd>{animal.weight !== null && animal.weight !== undefined ? `${animal.weight} kg` : '—'}</dd>
          <dt>Microchip</dt>
          <dd>{animal.microchip || '—'}</dd>
          <dt>Clínica / estabelecimento</dt>
          <dd data-testid="clinica-associada">{clinicaAtual ? `${clinicaAtual.nome}${clinicaAtual.cidade ? ` (${clinicaAtual.cidade})` : ''}` : 'Nenhuma clínica associada'}</dd>
        </dl>
        <p style={{ marginTop: 12 }}>{animal.clinicalSummary || 'Sem resumo clínico.'}</p>
        <div className="actions">
          <Link className="btn" href={`/passaporte-clinico?animalId=${animal.id}`}>Abrir passaporte clínico</Link>
          {isTutor && !editing && (
            <button type="button" className="secondary-btn" onClick={() => { setEditing(true); setShowCreate(false); }}>Editar animal</button>
          )}
        </div>

        {isTutor && editing && (
          <div style={{ marginTop: 16 }}>
            <h3>Editar animal</h3>
            <AnimalForm
              mode="edit"
              initial={animal}
              onCancel={() => setEditing(false)}
              onSaved={() => { setEditing(false); router.replace(`/?animalId=${encodeURIComponent(animal.id)}`); }}
              submitLabel="Guardar alterações"
            />
          </div>
        )}
      </section>

      {isTutor && (
        <section aria-labelledby="clinica-responsavel" className="card">
          <h2 id="clinica-responsavel">Clínica / estabelecimento</h2>
          <p className="meta">Selecione a clínica responsável por este animal. A marcação mostrará apenas os médicos e horários dessa clínica.</p>
          <div className="inline-form" style={{ marginTop: 10 }}>
            <label htmlFor="clinicaSelect" className="sr-only">Clínica</label>
            <select id="clinicaSelect" data-testid="clinica-select" value={clinicaSelecionada} onChange={(e) => setClinicaSelecionada(e.target.value)}>
              <option value="">Selecionar clínica…</option>
              {clinicas.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}{c.cidade ? ` (${c.cidade})` : ''} — {c.totalVeterinarios ?? 0} médico(s)</option>
              ))}
            </select>
            <button type="button" data-testid="clinica-associar" onClick={guardarClinica} disabled={savingClinica || !clinicaSelecionada}>
              {savingClinica ? 'A guardar…' : 'Associar clínica'}
            </button>
            {clinicaAtual && (
              <button type="button" className="secondary-link" data-testid="clinica-desassociar" onClick={removerClinica} disabled={savingClinica}>
                Remover associação
              </button>
            )}
          </div>
          {clinicaMsg && <p role="status" data-testid="clinica-msg" style={{ marginTop: 10 }}>{clinicaMsg}</p>}
        </section>
      )}

      <section aria-labelledby="historico-clinico" className="card">
        <h2 id="historico-clinico">Histórico clínico</h2>
        {history.records?.length ? (
          <ul className="clean">
            {history.records.map((record) => (
              <li key={record.id}>
                <strong>{TIPOS_REGISTO[record.type] ?? record.type}</strong> — <time dateTime={record.date}>{formatDataHora(record.date)}</time>: {record.description}
                {record.veterinarian ? ` (${record.veterinarian})` : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta">Sem registos clínicos.</p>
        )}
      </section>
    </main>
  );
}
