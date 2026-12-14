import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export const ROLE_LABEL = { TUTOR: 'Tutor', VETERINARIO: 'Veterinário', ADMIN: 'Administrador', SEGURADORA: 'Seguradora' };

export function clearSession() {
  if (typeof document !== 'undefined') {
    document.cookie = 'miau_token=; path=/; max-age=0';
  }
}

// Papel do token no cookie, só para adaptar a interface; quem autoriza é sempre a API.
function readRoleFromCookie() {
  try {
    const entry = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('miau_token='));
    if (!entry) return null;
    const part = decodeURIComponent(entry.slice('miau_token='.length)).split('.')[1];
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const role = JSON.parse(json).role ?? null;
    return ROLE_LABEL[role] ? role : null;
  } catch {
    return null;
  }
}

/**
 * Papel da sessão no browser. É null no servidor e até montar (o HTML inicial
 * é igual para todos), e volta a ler-se a cada navegação.
 */
export function useSessionRole() {
  const { asPath } = useRouter();
  const [role, setRole] = useState(null);
  useEffect(() => { setRole(readRoleFromCookie()); }, [asPath]);
  return role;
}

/**
 * Itens com `roles` só aparecem a esses perfis.
 * Sem sessão só aparecem itens marcados como `public: true`.
 */
export function visibleFor(items, role) {
  if (!role) return items.filter((item) => item.public);
  return items.filter((item) => !item.roles || item.roles.includes(role));
}
