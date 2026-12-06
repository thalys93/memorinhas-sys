export const PASSWORD_REGEX =
  /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$ %^&*-]).{8,}$/;

export const PASSWORD_REQUIREMENTS =
  'A senha precisa ter ao menos 8 caracteres, com letra maiúscula, minúscula, número e caractere especial.';

export function isValidPassword(value: string) {
  return PASSWORD_REGEX.test(value);
}
