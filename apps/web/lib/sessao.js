import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export const ROLE_LABEL = { TUTOR: 'Tutor', VETERINARIO: 'Veterinário', ADMIN: 'Administrador', SEGURADORA: 'Seguradora' };

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000';

export function clearSession() {
  if (typeof document !== 'undefined') {
    document.cookie = 'miau_token=; path=/; max-age=0';
  }
}

function readTokenFromCookie() {
  try {
    const entry = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('miau_token='));
    if (!entry) return null;
    return decodeURIComponent(entry.slice('miau_token='.length));
  } catch {
    return null;
  }
}

// Papel do token no cookie, só para adaptar a interface; quem autoriza é sempre a API.
function readRoleFromCookie() {
  try {
    const token = readTokenFromCookie();
    if (!token) return null;
    const part = token.split('.')[1];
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
 * Dados básicos do utilizador autenticado (nome/email/role), obtidos via /auth/me.
 * Mantém-se leve e falha em silêncio (usa o papel do token como fallback).
 */
export function useSessionUser() {
  const { asPath } = useRouter();
  const [user, setUser] = useState(null);
  useEffect(() => {
    const token = readTokenFromCookie();
    if (!token) { setUser(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          // fallback: pelo menos mostrar o papel do token
          const role = readRoleFromCookie();
          if (!cancelled) setUser(role ? { role, nome: null, name: null, email: null } : null);
          return;
        }
        const body = await res.json();
        if (!cancelled) setUser(body);
      } catch {
        const role = readRoleFromCookie();
        if (!cancelled) setUser(role ? { role, nome: null, name: null, email: null } : null);
      }
    })();
    return () => { cancelled = true; };
  }, [asPath]);
  return user;
}

/**
 * Itens com `roles` só aparecem a esses perfis.
 * Sem sessão só aparecem itens marcados como `public: true`.
 * `hideWhenAuth` esconde o item quando já existe sessão.
 */
export function visibleFor(items, role) {
  if (!role) return items.filter((item) => item.public);
  return items.filter((item) => {
    if (item.hideWhenAuth) return false;
    return !item.roles || item.roles.includes(role);
  });
}
