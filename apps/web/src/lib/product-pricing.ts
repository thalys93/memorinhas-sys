import type {
  Product,
  ProductPriceTier,
  ProductQuantityRange,
} from '@/types/api'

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

export function sortQuantityRanges(
  ranges?: ProductQuantityRange[] | null,
) {
  return [...(ranges ?? [])]
    .map((range) => ({
      ...range,
      minQuantity: Number(range.minQuantity),
      maxQuantity:
        range.maxQuantity === null || range.maxQuantity === undefined
          ? null
          : Number(range.maxQuantity),
      unitPrice: Number(range.unitPrice),
    }))
    .sort((a, b) => a.minQuantity - b.minQuantity)
}

export function quantityRangeLabel(range: ProductQuantityRange) {
  const min = Number(range.minQuantity)
  const max =
    range.maxQuantity === null || range.maxQuantity === undefined
      ? null
      : Number(range.maxQuantity)
  return max === null ? `${min} un ou mais` : `${min} a ${max} un`
}

export type RangePricingInput = {
  quantity: number
  unitsPerItem?: number | null
  baseUnitPrice: number
  quantityRanges?: ProductQuantityRange[] | null
  discountPercent?: number | null
}

export type RangePricingResult = {
  unitsPerItem: number
  totalUnits: number
  unitPrice: number
  rawTotal: number
  total: number
}

/**
 * Preço por faixa de quantidade.
 *
 * Ex.: de 1 a 10 un por R$ 3,00 cada; de 11 a 20 un por R$ 2,70 cada.
 * `unitsPerItem` permite kits: 1 item = 12 unidades.
 */
export function computeRangePricing({
  quantity,
  unitsPerItem,
  baseUnitPrice,
  quantityRanges,
  discountPercent,
}: RangePricingInput): RangePricingResult {
  const items = Math.max(0, Math.trunc(Number(quantity) || 0))
  const perItem = Math.max(1, Math.trunc(Number(unitsPerItem) || 1))
  const totalUnits = items * perItem
  const ranges = sortQuantityRanges(quantityRanges)
  const matched = ranges.find(
    (range) =>
      totalUnits >= range.minQuantity &&
      (range.maxQuantity === null || totalUnits <= range.maxQuantity),
  )
  const rangeUnitPrice = matched ? matched.unitPrice : Number(baseUnitPrice)
  const effectiveUnit = applyDiscountPercent(rangeUnitPrice, discountPercent)

  return {
    unitsPerItem: perItem,
    totalUnits,
    unitPrice: effectiveUnit,
    rawTotal: roundMoney(totalUnits * rangeUnitPrice),
    total: roundMoney(totalUnits * effectiveUnit),
  }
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
  unitsPerItem?: number | null
  quantityRanges?: ProductQuantityRange[] | null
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

export type QuickAddPricing = {
  value: number
  originalValue?: number
  /** Preço de exibição no card (total do primeiro pacote, se houver). */
  displayValue?: number
  displayOriginalValue?: number
  quantity: number
  priceTierId: string | null
  packageQuantity: number
  packageLabel: string | null
  pricing: CartPricing
}

/**
 * Preço de 1 item para o "adicionar direto" do catálogo/landing.
 * Usa a faixa de quantidade quando o produto é precificado por faixas.
 * Produto sem unidade avulsa (`value` nulo) adiciona o pacote mais barato.
 */
export function quickAddPricing(product: Product): QuickAddPricing {
  const unitsPerItem = Math.max(1, Number(product.unitsPerItem) || 1)
  const tiers = sortPriceTiers(product.priceTiers)
  const packagesOnly = product.value == null && tiers.length > 0

  if (packagesOnly) {
    const tier = tiers[0]
    const tierQuantity = Number(tier.quantity)
    const rawTotal = Number(tier.totalPrice)
    const discountPercent = product.offer
      ? Number(product.offer.discountPercent)
      : null
    const total = applyDiscountPercent(rawTotal, discountPercent)

    return {
      value: tierQuantity ? total / tierQuantity : total,
      originalValue: product.offer ? rawTotal / tierQuantity : undefined,
      displayValue: total,
      displayOriginalValue: product.offer ? rawTotal : undefined,
      quantity: tierQuantity,
      priceTierId: tier.id ?? null,
      packageQuantity: tierQuantity,
      packageLabel: packageLabel(tier),
      pricing: {
        baseUnitPrice: 0,
        packageQuantity: tierQuantity,
        packageTotalPrice: rawTotal,
        unitsPerItem,
        quantityRanges: null,
        discountPercent,
      },
    }
  }

  const baseUnitPrice = Number(product.value)
  const discountPercent = product.offer
    ? Number(product.offer.discountPercent)
    : null
  const ranges = sortQuantityRanges(product.quantityRanges)
  const useRanges = product.pricingMode === 'ranges' && ranges.length > 0

  if (useRanges) {
    const rangePricing = computeRangePricing({
      quantity: 1,
      unitsPerItem,
      baseUnitPrice,
      quantityRanges: ranges,
      discountPercent,
    })

    return {
      value: rangePricing.total,
      originalValue:
        rangePricing.rawTotal > rangePricing.total
          ? rangePricing.rawTotal
          : undefined,
      quantity: 1,
      priceTierId: null,
      packageQuantity: 1,
      packageLabel: null,
      pricing: {
        baseUnitPrice,
        packageQuantity: null,
        packageTotalPrice: null,
        unitsPerItem,
        quantityRanges: ranges,
        discountPercent,
      },
    }
  }

  return {
    value: product.discountedValue ?? baseUnitPrice,
    originalValue: product.offer ? baseUnitPrice : undefined,
    quantity: 1,
    priceTierId: null,
    packageQuantity: 1,
    packageLabel: null,
    pricing: {
      baseUnitPrice,
      packageQuantity: null,
      packageTotalPrice: null,
      unitsPerItem,
      quantityRanges: null,
      discountPercent,
    },
  }
}

/** Total efetivo da linha (pacotes + avulsas). */
export function cartLineTotal(item: PricedCartItem) {
  if (!item.pricing) {
    return roundMoney(Number(item.value) * item.quantity)
  }

  if (item.pricing.quantityRanges?.length) {
    return computeRangePricing({
      quantity: item.quantity,
      unitsPerItem: item.pricing.unitsPerItem,
      baseUnitPrice: item.pricing.baseUnitPrice,
      quantityRanges: item.pricing.quantityRanges,
      discountPercent: item.pricing.discountPercent,
    }).total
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

  if (item.pricing.quantityRanges?.length) {
    return computeRangePricing({
      quantity: item.quantity,
      unitsPerItem: item.pricing.unitsPerItem,
      baseUnitPrice: item.pricing.baseUnitPrice,
      quantityRanges: item.pricing.quantityRanges,
      discountPercent: null,
    }).rawTotal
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

  if (item.pricing.quantityRanges?.length) {
    const { totalUnits, unitsPerItem, unitPrice } = computeRangePricing({
      quantity: item.quantity,
      unitsPerItem: item.pricing.unitsPerItem,
      baseUnitPrice: item.pricing.baseUnitPrice,
      quantityRanges: item.pricing.quantityRanges,
      discountPercent: item.pricing.discountPercent,
    })

    const unitPriceLabel = `R$ ${unitPrice.toFixed(2).replace('.', ',')}/un`
    return unitsPerItem > 1
      ? `1 item = ${unitsPerItem} un · ${totalUnits} un no total · ${unitPriceLabel}`
      : `${totalUnits} un · ${unitPriceLabel}`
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
