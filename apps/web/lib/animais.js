// No servidor, API_BASE_URL fala com a API por dentro; o browser usa o endereço público (HTTPS).
export const API_BASE_URL = (typeof window === 'undefined' && process.env.API_BASE_URL)
  || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:4000';

export function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const entry = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

/** Papel/identidade do token, só para escolher a vista (a API é quem autoriza). */
export function decodeViewer(token) {
  try {
    const part = token.split('.')[1];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    return { sub: payload.sub ?? null, role: payload.role ?? null };
  } catch {
    return { sub: null, role: null };
  }
}

export async function fetchApi(path, token) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = `A API devolveu ${response.status} para ${path}.`;
    try {
      const body = await response.json();
      if (typeof body?.message === 'string' && body.message) message = body.message;
    } catch {
      // Mantém a mensagem genérica quando o corpo não é JSON.
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

/**
 * Animais visíveis para o utilizador (GET /api/v1/animais): os seus, se for
 * tutor; todos, se for veterinário. O cliente nunca assume IDs fixos.
 */
export function fetchAnimais(token) {
  return fetchApi('/api/v1/animais', token);
}

/** Escolhe o animal pedido na query, se estiver na lista; senão o primeiro. */
export function pickAnimal(animais, requestedId) {
  return animais.find((animal) => animal.id === requestedId) ?? animais[0] ?? null;
}

export const TIPOS_REGISTO = {
  vaccine: 'Vacina',
  treatment: 'Tratamento',
  observation: 'Observação',
  consultation: 'Consulta',
  exam: 'Exame',
  record: 'Registo',
};
