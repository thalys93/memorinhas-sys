import type { ProductPriceTier } from '@/types/api'

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function sortPriceTiers(tiers?: ProductPriceTier[] | null) {
  return [...(tiers ?? [])]
    .map((tier) => ({
      ...tier,
      quantity: Number(tier.quantity),
      totalPrice: Number(tier.totalPrice),
    }))
    .sort((a, b) => a.quantity - b.quantity)
}

export function applyDiscountPercent(
  value: number,
  discountPercent?: number | null,
) {
  if (discountPercent == null) return roundMoney(Number(value))

  const percent = Number.isFinite(Number(discountPercent))
    ? Math.min(100, Math.max(0, Number(discountPercent)))
    : 0

  return roundMoney(Number(value) * (1 - percent / 100))
}

/** Preço por unidade apenas para comparação visual (não é usado na cobrança). */
export function packageUnitPrice(tier: ProductPriceTier) {
  const quantity = Number(tier.quantity)
  if (!quantity) return 0
  return Number(tier.totalPrice) / quantity
}

export function packageLabel(tier: ProductPriceTier) {
  return tier.label?.trim() || `Pacote ${Number(tier.quantity)} un`
}

export type PackagePricingInput = {
  quantity: number
  baseUnitPrice: number
  packageQuantity?: number | null
  packageTotalPrice?: number | null
  discountPercent?: number | null
}

export type PackagePricingResult = {
  packageCount: number
  looseQuantity: number
  rawTotal: number
  total: number
}

/**
 * Preço de uma linha com "pacotes + unidades avulsas".
 *
 * Ex.: pacote de 3 un por R$ 29,99 e unidade avulsa R$ 12,00.
 * Comprando 4 un → 1 pacote + 1 avulsa = R$ 41,99.
 */
export function computePackagePricing({
  quantity,
  baseUnitPrice,
  packageQuantity,
  packageTotalPrice,
  discountPercent,
}: PackagePricingInput): PackagePricingResult {
  const units = Math.max(0, Math.trunc(Number(quantity) || 0))
  const base = Number(baseUnitPrice)

  const packSize = packageQuantity != null ? Math.trunc(Number(packageQuantity)) : 0
  const hasPackage = packSize >= 2
  const packPrice = hasPackage ? Number(packageTotalPrice) : 0

  const packageCount = hasPackage ? Math.floor(units / packSize) : 0
  const looseQuantity = hasPackage ? units % packSize : units

  const rawTotal = roundMoney(
    packageCount * packPrice + looseQuantity * base,
  )

  const effectivePack = hasPackage
    ? applyDiscountPercent(packPrice, discountPercent)
    : 0
  const effectiveUnit = applyDiscountPercent(base, discountPercent)
  const total = roundMoney(
    packageCount * effectivePack + looseQuantity * effectiveUnit,
  )

  return { packageCount, looseQuantity, rawTotal, total }
}

export type CartPricing = {
  baseUnitPrice: number
  packageQuantity: number | null
  packageTotalPrice: number | null
  discountPercent: number | null
}

export type PricedCartItem = {
  quantity: number
  value: number
  originalValue?: number
  pricing?: CartPricing | null
  packageQuantity?: number | null
  packageLabel?: string | null
}

/** Total efetivo da linha (pacotes + avulsas). */
export function cartLineTotal(item: PricedCartItem) {
  if (!item.pricing) {
    return roundMoney(Number(item.value) * item.quantity)
  }

  return computePackagePricing({
    ...item.pricing,
    quantity: item.quantity,
  }).total
}

/** Total da linha sem desconto de oferta. */
export function cartRawLineTotal(item: PricedCartItem) {
  if (!item.pricing) {
    return roundMoney(
      Number(item.originalValue ?? item.value) * item.quantity,
    )
  }

  return computePackagePricing({
    ...item.pricing,
    quantity: item.quantity,
    discountPercent: null,
  }).total
}

/** Ex.: "1 pacote de 3 un + 1 un avulsa". */
export function cartPackageDescription(item: PricedCartItem) {
  if (!item.pricing) {
    const quantity = Number(item.packageQuantity ?? 1)
    return quantity > 1
      ? item.packageLabel?.trim() || `Pacote ${quantity} un`
      : null
  }

  const packSize = Number(item.pricing.packageQuantity ?? 0)
  if (packSize < 2) return null

  const { packageCount, looseQuantity } = computePackagePricing({
    ...item.pricing,
    quantity: item.quantity,
  })

  const parts: string[] = []
  if (packageCount > 0) {
    parts.push(
      `${packageCount} ${packageCount > 1 ? 'pacotes' : 'pacote'} de ${packSize} un`,
    )
  }
  if (looseQuantity > 0) {
    parts.push(
      `${looseQuantity} un ${looseQuantity > 1 ? 'avulsas' : 'avulsa'}`,
    )
  }

  return parts.length ? parts.join(' + ') : null
}
