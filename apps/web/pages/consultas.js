import { useState } from 'react';
import Link from 'next/link';
import { API_BASE_URL, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { requireAuthSSR } from '../lib/guard.js';
import { diaLisboa, formatDataHora, formatDiaSemana, formatHora } from '../lib/datas.js';

const MOTIVO_PADRAO = 'Consulta de rotina';

const slotKey = (slot) => `${slot.veterinarioId}|${slot.dataHora}`;

async function fetchSlotsLivres(token, animalId) {
  const consultas = await fetchApi(`/api/v1/consultas?animalId=${encodeURIComponent(animalId)}`, token);
  return consultas.filter((item) => item.animalId === null);
}

export async function getServerSideProps({ req, query }) {
  const denied = requireAuthSSR(req, ['TUTOR']);
  if (denied) return denied;
  const token = readCookie(req.headers.cookie, 'miau_token');

  let animais = [];
  try {
    animais = await fetchAnimais(token);
    if (animais.length === 0) {
      return { props: { animais, slots: [], selectedAnimalId: null, clinica: null, error: 'Não existem animais associados a esta conta.' } };
    }
    const requested = typeof query.animalId === 'string' ? query.animalId : null;
    const selected = animais.find((a) => a.id === requested) ?? animais[0];
    const [slots, clinicaInfo] = await Promise.all([
      fetchSlotsLivres(token, selected.id),
      fetchApi(`/api/v1/animais/${encodeURIComponent(selected.id)}/clinica`, token).catch(() => ({ clinica: null })),
    ]);
    return { props: { animais, slots, selectedAnimalId: selected.id, clinica: clinicaInfo.clinica ?? null, error: null } };
  } catch (error) {
    if (error.status === 401 || error.status === 403) return { notFound: true };
    return { props: { animais, slots: [], selectedAnimalId: animais[0]?.id ?? null, clinica: null, error: error.message } };
  }
}

/** Horários agrupados por dia (hora de Lisboa), por ordem cronológica. */
function porDia(slots) {
  const grupos = new Map();
  for (const slot of [...slots].sort((a, b) => a.dataHora.localeCompare(b.dataHora))) {
    const dia = diaLisboa(slot.dataHora);
    if (!grupos.has(dia)) grupos.set(dia, []);
    grupos.get(dia).push(slot);
  }
  return [...grupos.values()];
}

function SlotPicker({ slots, selected, onSelect, labelledBy }) {
  if (slots.length === 0) {
    return <p className="meta">De momento não há horários disponíveis.</p>;
  }
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="slot-days">
      {porDia(slots).map((doDia) => (
        <div key={doDia[0].dataHora} className="slot-day">
          <div className="slot-day-title">{formatDiaSemana(doDia[0].dataHora)}</div>
          <div className="slot-chips">
            {doDia.map((slot) => {
              const key = slotKey(slot);
              const ativo = key === selected;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  data-slot={key}
                  className="slot-chip"
                  onClick={() => onSelect(key)}
                >
                  <strong>{formatHora(slot.dataHora)}</strong>
                  <span>{slot.veterinarioNome}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ConsultasPage({ animais, slots, selectedAnimalId, clinica, error }) {
  const [animalId, setAnimalId] = useState(selectedAnimalId ?? animais[0]?.id ?? '');
  const [availableSlots, setAvailableSlots] = useState(slots);
  const [clinicaAssociada, setClinicaAssociada] = useState(clinica);
  const [selected, setSelected] = useState('');
  const [motivo, setMotivo] = useState('');
  const [confirmation, setConfirmation] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [vetFiltro, setVetFiltro] = useState('');

  const animal = animais.find((item) => item.id === animalId);
  const vetsDisponiveis = [...new Map(availableSlots.map((s) => [s.veterinarioId, { id: s.veterinarioId, nome: s.veterinarioNome }])).values()]
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const slotsFiltrados = vetFiltro ? availableSlots.filter((s) => s.veterinarioId === vetFiltro) : availableSlots;
  const escolhido = availableSlots.find((slot) => slotKey(slot) === selected);

  function escolher(key) {
    setSelected(key);
    setConflict(null);
    setMessage(null);
  }

  async function handleAnimalChange(nextAnimalId) {
    setAnimalId(nextAnimalId);
    setSelected('');
    setVetFiltro('');
    setConflict(null);
    setMessage(null);
    const token = readCookie(document.cookie, 'miau_token');
    if (!token) return;
    try {
      const [nextSlots, clinicaInfo] = await Promise.all([
        fetchSlotsLivres(token, nextAnimalId),
        fetchApi(`/api/v1/animais/${encodeURIComponent(nextAnimalId)}/clinica`, token).catch(() => ({ clinica: null })),
      ]);
      setAvailableSlots(nextSlots);
      setClinicaAssociada(clinicaInfo.clinica ?? null);
    } catch (e) {
      setMessage(e.message);
      setAvailableSlots([]);
      setClinicaAssociada(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);
    setConflict(null);

    if (!selected) {
      setMessage('Escolha um horário disponível.');
      return;
    }

    const token = readCookie(document.cookie, 'miau_token');
    if (!token) {
      setMessage('Sessão não autenticada.');
      return;
    }

    const [veterinarioId, dataHora] = selected.split('|');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/consultas`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ animalId, veterinarioId, dataHora, motivo: motivo.trim() || MOTIVO_PADRAO }),
      });
      const body = await response.json();

      if (response.status === 409) {
        setConflict(body.message ?? 'Conflito de horário.');
        setSelected('');
        try {
          setAvailableSlots(await fetchSlotsLivres(token, animalId));
        } catch {
          // Mantém a lista atual se não for possível atualizá-la.
        }
        return;
      }

      if (!response.ok) {
        setMessage(body.message ?? `A API devolveu ${response.status}.`);
        return;
      }

      setConfirmation({ ...body, animalName: animal?.name, motivo: motivo.trim() || MOTIVO_PADRAO, veterinarioNome: escolhido?.veterinarioNome });
      setAvailableSlots((prev) => prev.filter((slot) => slotKey(slot) !== selected));
      setSelected('');
      setMotivo('');
    } catch (submitError) {
      setMessage(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Marcar consulta</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  if (confirmation) {
    return (
      <main>
        <div className="page-intro">
          <h1>MIAU — Marcar consulta</h1>
        </div>
        <section className="card empty-state booking-done">
          <div className="empty-state-icon" aria-hidden="true">✅</div>
          <h2 role="status" data-testid="confirmacao-consulta">Consulta agendada com sucesso</h2>
          <dl className="booking-summary-list">
            <dt>Animal</dt><dd>{confirmation.animalName}</dd>
            <dt>Quando</dt><dd>{formatDataHora(confirmation.dataHora)}</dd>
            <dt>Veterinário</dt><dd>{confirmation.veterinarioNome}</dd>
            <dt>Motivo</dt><dd>{confirmation.motivo}</dd>
          </dl>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button type="button" onClick={() => setConfirmation(null)}>Marcar outra consulta</button>
            <Link className="btn secondary-btn" href={`/?animalId=${confirmation.animalId}`}>Ver {confirmation.animalName}</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Marcar consulta</h1>
        <p>Escolha o animal, o horário e diga-nos o motivo. A confirmação é imediata.</p>
      </div>

      <form onSubmit={handleSubmit} className="booking-layout">
        <div>
          <section className="card">
            <h2><span className="step">1</span> Animal</h2>
            <label htmlFor="animal" className="sr-only">Animal</label>
            <select id="animal" value={animalId} onChange={(event) => handleAnimalChange(event.target.value)}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <p className="meta" data-testid="clinica-associada-consulta" style={{ marginTop: 8 }}>
              {clinicaAssociada
                ? <>Clínica associada: <strong>{clinicaAssociada.nome}{clinicaAssociada.cidade ? ` (${clinicaAssociada.cidade})` : ''}</strong>. A mostrar médicos e horários desta clínica.</>
                : <>Sem clínica associada. <Link href={`/?animalId=${animalId}`}>Associar clínica no perfil do animal</Link> para ver horários específicos.</>}
            </p>
          </section>

          <section className="card">
            <h2 id="horarios"><span className="step">2</span> Horário</h2>
            {vetsDisponiveis.length > 1 && (
              <div className="field" style={{ marginBottom: 12 }}>
                <label htmlFor="vet-filtro">Veterinário</label>
                <select id="vet-filtro" value={vetFiltro} onChange={(e) => { setVetFiltro(e.target.value); setSelected(''); }}>
                  <option value="">Todos os veterinários</option>
                  {vetsDisponiveis.map((v) => <option key={v.id} value={v.id}>{v.nome}</option>)}
                </select>
              </div>
            )}
            {conflict && (
              <div data-testid="conflito-horario" className="conflict-box">
                <p role="alert">{conflict}</p>
                <p className="meta">Escolha um dos horários alternativos:</p>
                <ul className="conflict-alternatives">
                  {slotsFiltrados.slice(0, 4).map((slot) => (
                    <li key={slotKey(slot)}>
                      <button type="button" className="link-button" onClick={() => escolher(slotKey(slot))}>
                        {formatDataHora(slot.dataHora)} — {slot.veterinarioNome}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <SlotPicker slots={slotsFiltrados} selected={selected} onSelect={escolher} labelledBy="horarios" />
          </section>

          <section className="card">
            <h2><span className="step">3</span> Motivo</h2>
            <label htmlFor="motivo" className="sr-only">Motivo da consulta</label>
            <input
              id="motivo"
              value={motivo}
              maxLength={255}
              placeholder={`Ex.: ${MOTIVO_PADRAO.toLowerCase()}, vacinação, coxeia da pata traseira…`}
              onChange={(event) => setMotivo(event.target.value)}
            />
          </section>
        </div>

        <aside className="card booking-summary" aria-labelledby="resumo">
          <h2 id="resumo">Resumo</h2>
          <dl className="booking-summary-list">
            <dt>Animal</dt><dd>{animal?.name ?? '—'}</dd>
            <dt>Dia</dt><dd>{escolhido ? formatDiaSemana(escolhido.dataHora) : '—'}</dd>
            <dt>Hora</dt><dd>{escolhido ? formatHora(escolhido.dataHora) : '—'}</dd>
            <dt>Veterinário</dt><dd>{escolhido?.veterinarioNome ?? '—'}</dd>
            <dt>Motivo</dt><dd>{motivo.trim() || MOTIVO_PADRAO}</dd>
          </dl>
          {message && <p role="alert" style={{ marginTop: 12 }}>{message}</p>}
          <button type="submit" className="booking-submit" disabled={submitting}>
            {submitting ? 'A marcar…' : 'Marcar consulta'}
          </button>
          {!escolhido && <p className="meta" style={{ marginTop: 8, textAlign: 'center' }}>Escolha um horário para continuar.</p>}
        </aside>
      </form>
    </main>
  );
}
