import axios from 'axios';
import { PASSWORD_REQUIREMENTS } from '@/lib/password';

const MESSAGES: Record<string, string> = {
  'api.errors.password': PASSWORD_REQUIREMENTS,
  'api.errors.email': 'Informe um e-mail válido.',
  'api.errors.email_password': 'E-mail ou senha incorretos.',
  'api.errors.code': 'O código deve ter 6 dígitos.',
  'api.user.token.invalid': 'Código inválido.',
  'api.user.token.expired': 'Código expirado. Solicite um novo.',
  'api.password.reset.code.valid': 'Código validado.',
  'api.password.current.invalid': 'Senha atual incorreta.',
  'api.password.same': 'A nova senha deve ser diferente da atual.',
  'api.password.change.required': 'Defina uma nova senha para continuar.',
  'api.user.email.not_found': 'E-mail não encontrado.',
  'api.user.role.not.defined': 'Sua conta não possui papéis definidos.',
};

export function resolveApiErrorMessage(
  error: unknown,
  fallback = 'Não foi possível concluir. Tente novamente.',
) {
  if (axios.isAxiosError(error)) {
    const raw = error.response?.data?.message;
    const messages = Array.isArray(raw) ? raw : [raw];

    for (const message of messages) {
      if (typeof message === 'string' && MESSAGES[message]) {
        return MESSAGES[message];
      }
    }
  }

  return fallback;
}
