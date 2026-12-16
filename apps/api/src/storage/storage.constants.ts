function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

/** Limite do upload público usado pelo customizador (sem autenticação). */
export const PUBLIC_UPLOAD_MAX_BYTES = positiveInt(
  process.env.PUBLIC_UPLOAD_MAX_BYTES,
  40 * 1024 * 1024,
);

/** Limite do upload autenticado (painéis). */
export const AUTH_UPLOAD_MAX_BYTES = positiveInt(
  process.env.AUTH_UPLOAD_MAX_BYTES,
  40 * 1024 * 1024,
);

/** Requisições por IP permitidas no upload público dentro da janela. */
export const PUBLIC_UPLOAD_RATE_LIMIT = positiveInt(
  process.env.PUBLIC_UPLOAD_RATE_LIMIT,
  10,
);

export const PUBLIC_UPLOAD_RATE_TTL_MS = 60_000;
