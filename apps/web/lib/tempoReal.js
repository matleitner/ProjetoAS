import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

// Uma leitura com mais do que isto já não conta como "ao vivo" (distingue a última informação disponível).
export const LEITURA_AO_VIVO_MS = 2 * 60 * 1000;

/**
 * Volta a pedir os dados da página (getServerSideProps) de `intervaloMs` em
 * `intervaloMs`, sem mexer no scroll, só enquanto o separador está visível.
 */
export function useAtualizacaoPeriodica(intervaloMs = 5000) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        router.replace(router.asPath, undefined, { scroll: false });
      }
    }, intervaloMs);
    return () => clearInterval(timer);
  }, [router, intervaloMs]);
}

/** Instante atual, atualizado a cada segundo; null até a página montar no browser. */
export function useAgora() {
  const [agora, setAgora] = useState(null);
  useEffect(() => {
    setAgora(Date.now());
    const timer = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return agora;
}

function descreverIdade(ms) {
  const segundos = Math.max(0, Math.round(ms / 1000));
  if (segundos < 60) return `há ${segundos} s`;
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 48) return `há ${horas} h`;
  return `há ${Math.round(horas / 24)} dias`;
}

/** Indica se a leitura é recente ("ao vivo") ou só a última informação disponível. */
export function FrescuraLeitura({ recolhidaEm }) {
  const agora = useAgora();
  if (!recolhidaEm || agora === null) return null;
  const idade = agora - Date.parse(recolhidaEm);
  const aoVivo = idade <= LEITURA_AO_VIVO_MS;
  return (
    <span className={`status-pill status-${aoVivo ? 'ok' : 'warn'}`} data-testid="frescura-leitura">
      <span className="status-dot" aria-hidden="true" />
      <span className="status-text" style={{ textTransform: 'none' }}>{aoVivo ? 'Ao vivo' : 'Última informação disponível'} · {descreverIdade(idade)}</span>
    </span>
  );
}
