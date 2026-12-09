import type {
  Product,
  ProductAttribute,
  ProductPricingMode,
  ProductPriceTier,
  ProductQuantityRange,
  ProductTypeEntity,
} from '@/types/api'
import { roundMoney, sortPriceTiers, sortQuantityRanges } from '@/lib/product-pricing'
import { normalizeHex } from '@/lib/theme-color'

export type ProductFormState = {
  name: string
  /** `null` = sem unidade avulsa (somente pacotes). */
  value: number | null
  productTypeId: string
  product_imgs: string[]
  freight: boolean
  active: boolean
  description: string
  attributes: ProductAttribute[]
  priceTiers: ProductPriceTier[]
  pricingMode: ProductPricingMode
  unitsPerItem: number
  quantityRanges: ProductQuantityRange[]
  pendingFiles: File[]
  pendingPreviews: string[]
}

export function inferPricingMode(product: Product): ProductPricingMode {
  if (product.pricingMode) return product.pricingMode
  if (product.priceTiers?.length) return 'packages'
  if (product.quantityRanges?.length) return 'ranges'
  return 'unit'
}

export function productToFormState(product: Product): ProductFormState {
  return {
    name: product.name,
    value: product.value == null ? null : Number(product.value),
    productTypeId: product.productType?.id ?? '',
    product_imgs: product.product_imgs ?? [],
    freight: Boolean(product.freight),
    active: product.active ?? true,
    description: product.description ?? '',
    attributes: product.attributes ?? [],
    priceTiers: sortPriceTiers(product.priceTiers).map(
      ({ quantity, totalPrice, label }) => ({
        quantity,
        totalPrice,
        label: label ?? null,
      }),
    ),
    pricingMode: inferPricingMode(product),
    unitsPerItem: Number(product.unitsPerItem ?? 0),
    quantityRanges: sortQuantityRanges(product.quantityRanges),
    pendingFiles: [],
    pendingPreviews: [],
  }
}

export function emptyProductFormState(
  defaultType?: ProductTypeEntity,
): ProductFormState {
  return {
    name: '',
    value: null,
    productTypeId: defaultType?.id ?? '',
    product_imgs: [],
    freight: false,
    active: true,
    description: '',
    attributes: [],
    priceTiers: [],
    pricingMode: 'unit',
    unitsPerItem: 0,
    quantityRanges: [],
    pendingFiles: [],
    pendingPreviews: [],
  }
}

export function revokePreviews(urls: string[]) {
  urls.forEach((url) => URL.revokeObjectURL(url))
}

export function isLegacyAttribute(row: ProductAttribute) {
  return !row.fieldId || row.type === 'legacy' || row.type == null
}

export function sanitizeAttributes(attributes: ProductAttribute[]) {
  return attributes
    .map((row): ProductAttribute | null => {
      const label = row.label.trim()
      if (!label) return null

      if (isLegacyAttribute(row)) {
        const value = String(row.value ?? '').trim()
        if (!value) return null
        return {
          fieldId: null,
          type: 'legacy',
          label,
          value,
          highlight: Boolean(row.highlight),
        }
      }

      switch (row.type) {
        case 'text': {
          const value = String(row.value ?? '').trim()
          if (!value) return null
          return { ...row, label, value }
        }
        case 'number': {
          const value =
            typeof row.value === 'number' ? row.value : Number(row.value)
          if (!Number.isFinite(value)) return null
          return { ...row, label, value }
        }
        case 'boolean': {
          return { ...row, label, value: Boolean(row.value) }
        }
        case 'color_list': {
          const colors = (Array.isArray(row.value) ? row.value : [])
            .map((item) => normalizeHex(String(item)))
            .filter((item): item is string => Boolean(item))
            .map((item) => item.toUpperCase())
          if (colors.length === 0) return null
          return { ...row, label, value: colors }
        }
        case 'select': {
          const selected = (Array.isArray(row.value) ? row.value : [])
            .map((item) => String(item).trim())
            .filter(Boolean)
          if (selected.length === 0) return null
          return { ...row, label, value: selected }
        }
        default:
          return null
      }
    })
    .filter((row): row is ProductAttribute => row !== null)
}

export function sanitizePriceTiers(tiers: ProductPriceTier[]) {
  return sortPriceTiers(tiers).map(({ quantity, totalPrice, label }) => ({
    quantity: Number(quantity),
    totalPrice: roundMoney(Number(totalPrice)),
    label: label?.trim() || null,
  }))
}

export function sanitizeQuantityRanges(ranges: ProductQuantityRange[]) {
  return sortQuantityRanges(ranges).map(
    ({ minQuantity, maxQuantity, unitPrice }) => ({
      minQuantity: Number(minQuantity),
      maxQuantity:
        maxQuantity === null || maxQuantity === undefined
          ? null
          : Number(maxQuantity),
      unitPrice: roundMoney(Number(unitPrice)),
    }),
  )
}

export function quantityRangesValidationError(
  ranges: ProductQuantityRange[],
): string | null {
  if (!ranges.length) {
    return 'Informe ao menos uma faixa de quantidade.'
  }

  const sorted = sortQuantityRanges(ranges)
  const seen = new Set<number>()

  for (let index = 0; index < sorted.length; index += 1) {
    const range = sorted[index]

    if (!Number.isInteger(range.minQuantity) || range.minQuantity < 1) {
      return 'Cada faixa precisa começar na unidade 1 ou mais.'
    }

    if (seen.has(range.minQuantity)) {
      return 'Há faixas começando na mesma quantidade.'
    }
    seen.add(range.minQuantity)

    if (
      range.maxQuantity !== null &&
      (!Number.isInteger(range.maxQuantity) ||
        range.maxQuantity < range.minQuantity)
    ) {
      return 'A unidade final da faixa precisa ser maior ou igual à inicial.'
    }

    if (!Number.isFinite(range.unitPrice) || range.unitPrice <= 0) {
      return 'Informe o preço por unidade de todas as faixas.'
    }

    const previous = sorted[index - 1]
    if (
      previous &&
      (previous.maxQuantity === null ||
        range.minQuantity <= previous.maxQuantity)
    ) {
      return 'As faixas não podem se sobrepor.'
    }

    if (
      range.maxQuantity === null &&
      index !== sorted.length - 1
    ) {
      return 'A faixa "sem limite" precisa ser a última.'
    }
  }

  return null
}

export function priceTiersValidationError(
  tiers: ProductPriceTier[],
): string | null {
  const seen = new Set<number>()

  for (const tier of tiers) {
    if (!Number.isInteger(tier.quantity) || tier.quantity < 2) {
      return 'Cada pacote precisa ter 2 unidades ou mais.'
    }

    if (seen.has(tier.quantity)) {
      return 'Há pacotes com a mesma quantidade de unidades.'
    }

    seen.add(tier.quantity)

    if (!Number.isFinite(tier.totalPrice) || tier.totalPrice <= 0) {
      return 'Informe o preço total de todos os pacotes.'
    }
  }

  return null
}
