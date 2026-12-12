import { formatDataHora, formatHora } from '../lib/datas.js';

// Gráficos temporais dos sinais vitais (UC-03.S1, CT-03.1, RNF-02).
// SVG renderizado no servidor: sem dependências nem bloqueios de interface.

const LARGURA = 640;
const ALTURA = 150;
const MARGEM = { topo: 14, direita: 16, baixo: 28, esquerda: 48 };

const SERIES = [
  { campo: 'temperatura', titulo: 'Temperatura', unidade: '°C', testId: 'grafico-temperatura', cor: '#c2410c' },
  { campo: 'frequenciaCardiaca', titulo: 'Frequência cardíaca', unidade: 'bpm', testId: 'grafico-frequencia-cardiaca', cor: '#1f6f78' },
  { campo: 'frequenciaRespiratoria', titulo: 'Frequência respiratória', unidade: 'rpm', testId: 'grafico-frequencia-respiratoria', cor: '#4f46e5' },
];

function escala(valor, min, max, inicio, fim) {
  if (max === min) return (inicio + fim) / 2;
  return inicio + ((valor - min) / (max - min)) * (fim - inicio);
}

function GraficoSerie({ leituras, campo, titulo, unidade, testId, cor }) {
  const tempos = leituras.map((leitura) => Date.parse(leitura.recolhidaEm));
  const valores = leituras.map((leitura) => leitura[campo]);
  const vMin = Math.min(...valores);
  const vMax = Math.max(...valores);
  const folga = vMax === vMin ? 1 : (vMax - vMin) * 0.15;

  const x = (t) => escala(t, tempos[0], tempos[tempos.length - 1], MARGEM.esquerda, LARGURA - MARGEM.direita);
  const y = (v) => escala(v, vMin - folga, vMax + folga, ALTURA - MARGEM.baixo, MARGEM.topo);
  const pontos = leituras.map((leitura, i) => ({ leitura, px: x(tempos[i]).toFixed(1), py: y(valores[i]).toFixed(1) }));
  const primeira = leituras[0];
  const ultima = leituras[leituras.length - 1];

  return (
    <figure data-testid={testId} style={{ margin: '0 0 16px' }}>
      <figcaption className="meta" style={{ fontWeight: 600 }}>{titulo} ({unidade})</figcaption>
      <svg
        role="img"
        aria-label={`${titulo} entre ${formatDataHora(primeira.recolhidaEm)} e ${formatDataHora(ultima.recolhidaEm)}`}
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        width="100%"
        style={{ maxWidth: LARGURA, display: 'block' }}
      >
        <line x1={MARGEM.esquerda} y1={ALTURA - MARGEM.baixo} x2={LARGURA - MARGEM.direita} y2={ALTURA - MARGEM.baixo} stroke="#cbd2d9" />
        <line x1={MARGEM.esquerda} y1={MARGEM.topo} x2={MARGEM.esquerda} y2={ALTURA - MARGEM.baixo} stroke="#cbd2d9" />
        <text x={MARGEM.esquerda - 6} y={y(vMax) + 4} textAnchor="end" fontSize="11" fill="#5b6472">{vMax}</text>
        <text x={MARGEM.esquerda - 6} y={y(vMin) + 4} textAnchor="end" fontSize="11" fill="#5b6472">{vMin}</text>
        <polyline fill="none" stroke={cor} strokeWidth="2" points={pontos.map(({ px, py }) => `${px},${py}`).join(' ')} />
        {pontos.map(({ leitura, px, py }) => (
          <circle
            key={leitura.recolhidaEm}
            data-testid="ponto-grafico"
            data-recolhida-em={leitura.recolhidaEm}
            data-valor={leitura[campo]}
            cx={px}
            cy={py}
            r="3.5"
            fill={cor}
          >
            <title>{`${formatDataHora(leitura.recolhidaEm)}: ${leitura[campo]} ${unidade}`}</title>
          </circle>
        ))}
        <text x={MARGEM.esquerda} y={ALTURA - 8} fontSize="11" fill="#5b6472">{formatHora(primeira.recolhidaEm)}</text>
        <text x={LARGURA - MARGEM.direita} y={ALTURA - 8} textAnchor="end" fontSize="11" fill="#5b6472">{formatHora(ultima.recolhidaEm)}</text>
      </svg>
      <p className="meta" style={{ fontSize: '.8rem', margin: '4px 0 0' }}>
        <time dateTime={primeira.recolhidaEm}>{formatDataHora(primeira.recolhidaEm)}</time>
        {' — '}
        <time dateTime={ultima.recolhidaEm}>{formatDataHora(ultima.recolhidaEm)}</time>
      </p>
    </figure>
  );
}

export default function GraficoTelemetria({ leituras }) {
  if (!leituras?.length) {
    return <p>Sem leituras para representar graficamente.</p>;
  }

  // A API devolve as leituras da mais recente para a mais antiga; o gráfico lê-se da mais antiga (esquerda) para a mais recente.
  const cronologicas = [...leituras].sort((a, b) => Date.parse(a.recolhidaEm) - Date.parse(b.recolhidaEm));

  return (
    <div data-testid="grafico-telemetria">
      {SERIES.map((serie) => (
        <GraficoSerie key={serie.campo} leituras={cronologicas} {...serie} />
      ))}
    </div>
  );
}
