export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Aplica um percentual de desconto sobre um valor monetário,
 * arredondando para duas casas decimais.
 */
export function applyDiscount(value: number, discountPercent: number): number {
  const percent = Number.isFinite(discountPercent) ? discountPercent : 0;
  const clamped = Math.min(100, Math.max(0, percent));
  return roundMoney(Number(value) * (1 - clamped / 100));
}

/**
 * Verifica se dois períodos de validade se sobrepõem.
 * Datas nulas representam limites abertos (sem início/fim).
 */
export function periodsOverlap(
  aStart: Date | null | undefined,
  aEnd: Date | null | undefined,
  bStart: Date | null | undefined,
  bEnd: Date | null | undefined,
): boolean {
  const aStartMs = aStart ? new Date(aStart).getTime() : -Infinity;
  const aEndMs = aEnd ? new Date(aEnd).getTime() : Infinity;
  const bStartMs = bStart ? new Date(bStart).getTime() : -Infinity;
  const bEndMs = bEnd ? new Date(bEnd).getTime() : Infinity;

  return aStartMs <= bEndMs && bStartMs <= aEndMs;
}
