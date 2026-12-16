function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/** Limite do customizador público. Deve espelhar PUBLIC_UPLOAD_MAX_BYTES da API. */
export const PUBLIC_UPLOAD_MAX_MB = positiveNumber(
  import.meta.env.VITE_PUBLIC_UPLOAD_MAX_MB,
  40,
)

/** Limite dos uploads autenticados (lojista/admin). Deve espelhar AUTH_UPLOAD_MAX_BYTES. */
export const AUTH_UPLOAD_MAX_MB = positiveNumber(
  import.meta.env.VITE_AUTH_UPLOAD_MAX_MB,
  40,
)

export const PUBLIC_UPLOAD_MAX_BYTES = Math.floor(
  PUBLIC_UPLOAD_MAX_MB * 1024 * 1024,
)

export const AUTH_UPLOAD_MAX_BYTES = Math.floor(AUTH_UPLOAD_MAX_MB * 1024 * 1024)

export const IMAGE_UPLOAD_ACCEPT =
  'image/png,image/jpeg,image/webp,image/gif,image/avif'

export const IMAGE_UPLOAD_FORMATS_LABEL = 'JPG, PNG, WebP, GIF ou AVIF'

export const PUBLIC_UPLOAD_LIMIT_LABEL = `até ${PUBLIC_UPLOAD_MAX_MB} MB por foto`

export const AUTH_UPLOAD_LIMIT_LABEL = `até ${AUTH_UPLOAD_MAX_MB} MB por imagem`

export type UploadKind = 'public' | 'authenticated'

function formatMegabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',')
}

/**
 * Retorna a mensagem de erro quando o arquivo passa do limite, ou `null` quando
 * está dentro. Usado antes do upload para não chamar a API à toa.
 */
export function uploadSizeError(file: File, kind: UploadKind): string | null {
  const maxBytes =
    kind === 'public' ? PUBLIC_UPLOAD_MAX_BYTES : AUTH_UPLOAD_MAX_BYTES
  const maxMb = kind === 'public' ? PUBLIC_UPLOAD_MAX_MB : AUTH_UPLOAD_MAX_MB

  if (file.size <= maxBytes) return null

  return `A foto "${file.name}" tem ${formatMegabytes(file.size)} MB; o limite é ${maxMb} MB.`
}

/** Defesa extra para qualquer fluxo que chame o upload sem validar antes. */
export function assertUploadSize(file: File, kind: UploadKind): void {
  const error = uploadSizeError(file, kind)
  if (error) throw new Error(error)
}
