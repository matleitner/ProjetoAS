import { useState } from 'react';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000';
const ANIMAL_ID = '11111111-1111-4111-8111-111111111111';

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const entry = cookieHeader.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

export async function getServerSideProps({ req }) {
  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) return { props: { token: null, error: 'Sessão não autenticada: é necessário o token JWT de veterinário.' } };
  return { props: { token, error: null } };
}

export default function BoletimPage({ token, error }) {
  const [status, setStatus] = useState(null);
  const [boletim, setBoletim] = useState(null);

  async function onSend() {
    setStatus('A enviar...');
    setBoletim(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/animais/${ANIMAL_ID}/internamento/boletins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ dataBoletim: '2026-12-08', notas: 'Evolução favorável.' }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Erro ao enviar boletim.');
      setBoletim(body);
      setStatus('Boletim diário enviado.');
    } catch (err) {
      setStatus(err.message);
    }
  }

  if (error) return (<main><h1>MIAU — Boletim diário</h1><p role="alert">{error}</p></main>);

  return (
    <main>
      <h1>MIAU — Boletim diário</h1>
      <button type="button" onClick={onSend}>Enviar boletim diário</button>
      {status && <p data-testid="boletim-status">{status}</p>}
      {boletim && (
        <section data-testid="boletim-confirmacao">
          <p data-testid="boletim-id">{boletim.boletimId}</p>
          <p data-testid="boletim-estado">{boletim.status}</p>
          <p data-testid="boletim-data">{boletim.dataBoletim}</p>
        </section>
      )}
    </main>
  );
}
