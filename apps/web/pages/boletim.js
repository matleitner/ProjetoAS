import { useState } from 'react';
import { API_BASE_URL, decodeViewer, fetchAnimais, pickAnimal, readCookie } from '../lib/animais.js';
import { diaLisboa, formatData } from '../lib/datas.js';

export async function getServerSideProps({ req, query }) {
  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) {
    return { props: { error: 'Sessão não autenticada: é necessário iniciar sessão como veterinário.' } };
  }
  if (decodeViewer(token).role !== 'VETERINARIO') {
    return { props: { error: 'O boletim diário é enviado pela equipa veterinária.' } };
  }

  try {
    // Só os animais associados ao veterinário podem receber boletim.
    const animais = (await fetchAnimais(token)).filter((animal) => animal.associado);
    const animal = pickAnimal(animais, typeof query.animalId === 'string' ? query.animalId : null);
    if (!animal) {
      return { props: { error: 'Não está associado a nenhum animal: não há boletins para enviar.' } };
    }
    return { props: { token, animais, animalId: animal.id, hoje: diaLisboa(new Date()), error: null } };
  } catch (error) {
    return { props: { error: error.message } };
  }
}

export default function BoletimPage({ token, animais = [], animalId, hoje, error }) {
  const [dataBoletim, setDataBoletim] = useState(hoje);
  const [notas, setNotas] = useState('Evolução favorável.');
  const [status, setStatus] = useState(null);
  const [boletim, setBoletim] = useState(null);
  const [sending, setSending] = useState(false);

  async function onSend() {
    setStatus('A enviar...');
    setBoletim(null);
    setSending(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${animalId}/internamento/boletins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ dataBoletim, notas }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Erro ao enviar boletim.');
      setBoletim(body);
      setStatus('Boletim diário enviado.');
    } catch (err) {
      setStatus(err.message);
    } finally {
      setSending(false);
    }
  }

  if (error) return (<main><h1>MIAU — Boletim diário</h1><p role="alert">{error}</p></main>);

  const animal = animais.find((item) => item.id === animalId);

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Boletim diário</h1>
        <p>Resumo diário do internamento enviado ao tutor.</p>
      </div>

      {animais.length > 1 && (
        <form method="get" className="card">
          <label htmlFor="animal">Animal</label>
          <div className="inline-form">
            <select id="animal" name="animalId" defaultValue={animalId}>
              {animais.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <button type="submit">Escolher</button>
          </div>
        </form>
      )}

      <section className="card" aria-labelledby="novo-boletim">
        <h2 id="novo-boletim">Boletim de {animal?.name}{animal?.tutorName ? ` para ${animal.tutorName}` : ''}</h2>
        <div className="grid grid-3" style={{ gap: 14 }}>
          <div className="field">
            <label htmlFor="dataBoletim">Data do boletim</label>
            <input id="dataBoletim" type="date" value={dataBoletim} onChange={(e) => setDataBoletim(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="notas">Notas</label>
          <textarea id="notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        <div className="actions">
          <button type="button" onClick={onSend} disabled={sending}>Enviar boletim diário</button>
        </div>
        {status && <p data-testid="boletim-status" className="meta" style={{ marginTop: 12 }}>{status}</p>}
        {boletim && (
          <section data-testid="boletim-confirmacao" className="notice-ok">
            <span data-testid="boletim-id" style={{ display: 'none' }}>{boletim.boletimId}</span>
            <div>Estado: <strong data-testid="boletim-estado">{boletim.status}</strong></div>
            <div>Data: <time data-testid="boletim-data" dateTime={boletim.dataBoletim}>{formatData(boletim.dataBoletim)}</time></div>
          </section>
        )}
      </section>
    </main>
  );
}
