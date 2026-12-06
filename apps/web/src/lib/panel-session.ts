import api from '@/services/api';
import { useAuthStore } from '@/store/use-auth-store';
import { resolveRoleNames, hasAnyRole, toAuthUser } from '@/lib/auth-utils';
import { ADMIN_ROLES, SHOPKEEPER_ROLES } from '@/types/roles';
import type { LoginResponse, Store } from '@/types/api';

export type PanelId = 'lojista' | 'admin';

export const panelConfig = {
  lojista: {
    label: 'Painel do Lojista',
    loginPath: '/lojista/login',
    homePath: '/lojista',
    changePasswordPath: '/lojista/trocar-senha',
    recoverPasswordPath: '/lojista/recuperar-senha',
    roles: SHOPKEEPER_ROLES,
  },
  admin: {
    label: 'Admin Memorinhas',
    loginPath: '/admin/login',
    homePath: '/admin',
    changePasswordPath: '/admin/trocar-senha',
    recoverPasswordPath: '/admin/recuperar-senha',
    roles: ADMIN_ROLES,
  },
} as const;

export interface PanelSignInResult {
  ok: boolean;
  mustChangePassword?: boolean;
  error?: string;
}

/**
 * Valida os papéis do painel, ativa a loja (quando lojista) e grava a sessão.
 * Usado no login, no reset de senha e após a troca obrigatória de senha.
 */
export async function signInToPanel(
  panel: PanelId,
  token: string,
  userData: LoginResponse['userData'],
): Promise<PanelSignInResult> {
  const config = panelConfig[panel];
  const roleNames = resolveRoleNames(userData.roles);

  if (!hasAnyRole(roleNames, config.roles)) {
    return { ok: false, error: 'Esta conta não tem acesso a este painel.' };
  }

  const mustChangePassword = Boolean(userData.mustChangePassword);
  const authUser = toAuthUser(userData);
  const { setSession, setActiveStore } = useAuthStore.getState();

  if (mustChangePassword) {
    setSession(token, authUser);
    return { ok: true, mustChangePassword: true };
  }

  if (panel === 'lojista') {
    try {
      const { data } = await api.get<{ found: Store }>('/auth/store', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSession(token, authUser);
      setActiveStore(data.found.id);
    } catch {
      return { ok: false, error: 'Sua conta não está vinculada à loja.' };
    }

    return { ok: true, mustChangePassword: false };
  }

  setSession(token, authUser);
  return { ok: true, mustChangePassword: false };
}
