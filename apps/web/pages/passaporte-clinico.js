import { useState } from 'react';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';
const ANIMAL_ID = '11111111-1111-4111-8111-111111111111';

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const entry = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

export async function getServerSideProps({ req }) {
  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) {
    return { props: { token: null, error: 'Sessão não autenticada: é necessário o token JWT de veterinário.' } };
  }
  return { props: { token, error: null } };
}

export default function PassaporteClinicoPage({ token, error }) {
  const [type, setType] = useState('vaccine');
  const [date, setDate] = useState('2026-12-08T10:00:00Z');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(null);
  const [created, setCreated] = useState(null);

  async function onSubmit(event) {
    event.preventDefault();
    setStatus('A guardar...');
    setCreated(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${ANIMAL_ID}/passaporte-clinico`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type, date, description, veterinarian: 'Dra. Marta' }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Erro ao registar entrada.');
      setCreated(body);
      setStatus('Entrada registada no passaporte clínico.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  if (error) {
    return (
      <main>
        <h1>MIAU — Passaporte Clínico Digital</h1>
        <p role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main>
      <h1>MIAU — Passaporte Clínico Digital</h1>
      <form onSubmit={onSubmit}>
        <label>
          Tipo
          <select name="type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="vaccine">Vacina</option>
            <option value="treatment">Tratamento</option>
            <option value="observation">Observação</option>
            <option value="consultation">Consulta</option>
            <option value="exam">Exame</option>
            <option value="record">Registo</option>
          </select>
        </label>
        <label>
          Data
          <input name="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Descrição
          <input name="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <button type="submit">Registar entrada</button>
      </form>
      {status && <p data-testid="passaporte-status">{status}</p>}
      {created && (
        <section data-testid="passaporte-entrada-criada">
          <h2>Entrada criada</h2>
          <p data-testid="passaporte-entry-id">{created.id}</p>
          <p data-testid="passaporte-entry-type">{created.type}</p>
          <p data-testid="passaporte-entry-description">{created.description}</p>
        </section>
      )}
    </main>
  );
}
