import { randomInt } from 'crypto';

/**
 * Gera um código numérico aleatório (criptograficamente seguro).
 * Usado para senha descartável e para o código OTP de recuperação.
 */
export function generateNumericCode(length = 6) {
  let code = '';

  for (let i = 0; i < length; i += 1) {
    code += String(randomInt(0, 10));
  }

  return code;
}

export function generatePass(length = 6) {
  return generateNumericCode(length);
}
