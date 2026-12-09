import Link from 'next/link';
import { decodeViewer, fetchApi, readCookie } from '../lib/animais.js';
import { diaLisboa, formatData, formatHora } from '../lib/datas.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MES_PATTERN = /^(\d{4})-(\d{2})$/;

const pad = (n) => String(n).padStart(2, '0');
const isoDate = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

function shiftMonth(year, month, delta) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export async function getServerSideProps({ req, query }) {
  const hoje = diaLisboa(new Date());
  const [anoHoje, mesHoje] = hoje.split('-').map(Number);
  const match = typeof query.mes === 'string' ? MES_PATTERN.exec(query.mes) : null;
  const valido = match && Number(match[2]) >= 1 && Number(match[2]) <= 12;
  const year = valido ? Number(match[1]) : anoHoje;
  const month = valido ? Number(match[2]) : mesHoje;
  const base = { year, month, hoje };

  const token = readCookie(req.headers.cookie, 'miau_token');
  if (!token) {
    return { props: { ...base, consultas: [], error: 'Sessão não autenticada: é necessário iniciar sessão como veterinário.' } };
  }
  if (decodeViewer(token).role !== 'VETERINARIO') {
    return { props: { ...base, consultas: [], error: 'A agenda de consultas está disponível apenas para médicos veterinários.' } };
  }

  // A API filtra por dia UTC; pede-se um dia a mais de cada lado e filtra-se
  // pelo dia em Lisboa, para não perder consultas perto da meia-noite.
  const de = new Date(Date.UTC(year, month - 1, 0)).toISOString().slice(0, 10);
  const ate = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const prefixo = `${year}-${pad(month)}-`;
  try {
    const todas = await fetchApi(`/api/v1/veterinarios/me/consultas?de=${de}&ate=${ate}`, token);
    const consultas = todas.filter((c) => diaLisboa(c.dataHora).startsWith(prefixo));
    return { props: { ...base, consultas, error: null } };
  } catch (error) {
    return { props: { ...base, consultas: [], error: error.message } };
  }
}

function buildWeeks(year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // segunda = 0
  const cells = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function AgendaPage({ year, month, hoje, consultas, error }) {
  const mes = `${year}-${pad(month)}`;
  const porDia = {};
  for (const consulta of consultas) {
    (porDia[diaLisboa(consulta.dataHora)] ??= []).push(consulta);
  }
  const proximas = consultas.filter((c) => diaLisboa(c.dataHora) >= hoje);

  return (
    <main>
      <div className="page-intro">
        <h1>MIAU — Agenda de consultas</h1>
        <p>As consultas marcadas consigo. Clique numa consulta para abrir o passaporte clínico do animal.</p>
      </div>

      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <section className="card" aria-labelledby="calendario">
            <div className="calendar-head">
              <Link className="btn secondary-link" href={`/agenda?mes=${shiftMonth(year, month, -1)}`} aria-label="Mês anterior">‹</Link>
              <h2 id="calendario" style={{ margin: 0 }}>{MESES[month - 1]} {year}</h2>
              <Link className="btn secondary-link" href={`/agenda?mes=${shiftMonth(year, month, 1)}`} aria-label="Mês seguinte">›</Link>
            </div>

            <table className="calendar" data-testid="calendario" data-mes={mes}>
              <thead>
                <tr>{DIAS_SEMANA.map((d) => <th key={d} scope="col">{d}</th>)}</tr>
              </thead>
              <tbody>
                {buildWeeks(year, month).map((week, wi) => (
                  <tr key={wi}>
                    {week.map((day, di) => {
                      if (!day) return <td key={di} className="calendar-empty" />;
                      const date = isoDate(year, month, day);
                      const doDia = porDia[date] ?? [];
                      return (
                        <td key={di} className={date === hoje ? 'calendar-today' : undefined} data-date={date}>
                          <div className="calendar-day">{day}</div>
                          {doDia.map((c) => (
                            <Link
                              key={c.consultaId}
                              href={`/passaporte-clinico?animalId=${c.animal.id}`}
                              className="calendar-event"
                              data-testid="consulta-calendario"
                              title={`${c.animal.name} (${c.tutor.name})${c.motivo ? ` — ${c.motivo}` : ''}`}
                            >
                              <strong>{formatHora(c.dataHora)}</strong> {c.animal.name}
                            </Link>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="meta" style={{ marginTop: 10 }}>Horas de Portugal continental.</p>
          </section>

          <section className="card" aria-labelledby="proximas">
            <h2 id="proximas">Próximas consultas deste mês</h2>
            {proximas.length === 0 ? (
              <p className="meta">Sem consultas marcadas para o resto deste mês.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Data</th><th>Hora</th><th>Animal</th><th>Tutor</th><th>Motivo</th></tr>
                </thead>
                <tbody>
                  {proximas.map((c) => (
                    <tr key={c.consultaId}>
                      <td><time dateTime={c.dataHora}>{formatData(c.dataHora)}</time></td>
                      <td>{formatHora(c.dataHora)}</td>
                      <td><Link href={`/passaporte-clinico?animalId=${c.animal.id}`}>{c.animal.name}</Link> <span className="meta">({c.animal.species})</span></td>
                      <td>{c.tutor.name}</td>
                      <td>{c.motivo ?? '—'}</td>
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
