import Link from 'next/link';
import { TIPOS_REGISTO, decodeViewer, fetchAnimais, fetchApi, readCookie } from '../lib/animais.js';
import { formatData, formatDataHora } from '../lib/datas.js';

export async function getServerSideProps({ req, query }) {
  const token = readCookie(req.headers.cookie, 'miau_token');

  if (!token) {
    return { props: { error: 'Sessão não autenticada: é necessário iniciar sessão (token JWT).' } };
  }

  const { role } = decodeViewer(token);
  const requestedId = typeof query.animalId === 'string' ? query.animalId : null;

  try {
    const animais = await fetchAnimais(token);
    // Um animal pedido explicitamente vai sempre à API, que decide (403 se não for permitido).
    const animalId = requestedId ?? animais[0]?.id ?? null;
    if (!animalId) {
      return { props: { role, animais, error: 'Não existem animais associados a esta conta.' } };
    }

    const [animal, history] = await Promise.all([
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}`, token),
      fetchApi(`/api/v1/animais/${encodeURIComponent(animalId)}/historico-clinico`, token),
    ]);

    return { props: { role, animais, animal, history } };
  } catch (error) {
    const message = error.status === 403 ? `Acesso negado: ${error.message}` : error.message;
    return { props: { error: message } };
  }
}

export default function AnimaisPage({ role = null, animais = [], animal, history, error }) {
  const isVet = role === 'VETERINARIO';

  if (error) {
    return (
      <main>
        <h1>MIAU — Área de animais</h1>
        <p role="alert">{error}</p>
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

      <section aria-labelledby="perfil-do-animal" className="card">
        <h2 id="perfil-do-animal">Perfil do animal</h2>
        <h3>{animal.name}</h3>
        <dl>
          <dt>Espécie</dt>
          <dd>{animal.species}</dd>
          <dt>Raça</dt>
          <dd>{animal.breed}</dd>
          <dt>Data de nascimento</dt>
          <dd>{formatData(animal.birthDate)}</dd>
          <dt>Peso</dt>
          <dd>{animal.weight} kg</dd>
          <dt>Microchip</dt>
          <dd>{animal.microchip}</dd>
        </dl>
        <p style={{ marginTop: 12 }}>{animal.clinicalSummary}</p>
        <div className="actions">
          <Link className="btn" href={`/passaporte-clinico?animalId=${animal.id}`}>Abrir passaporte clínico</Link>
        </div>
      </section>

      <section aria-labelledby="historico-clinico" className="card">
        <h2 id="historico-clinico">Histórico clínico</h2>
        <ul className="clean">
          {history.records.map((record) => (
            <li key={record.id}>
              <strong>{TIPOS_REGISTO[record.type] ?? record.type}</strong> — <time dateTime={record.date}>{formatDataHora(record.date)}</time>: {record.description}
              {record.veterinarian ? ` (${record.veterinarian})` : ''}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
