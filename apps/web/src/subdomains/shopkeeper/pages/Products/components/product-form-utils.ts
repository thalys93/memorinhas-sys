import type { Product, ProductAttribute, ProductPriceTier, ProductTypeEntity } from '@/types/api'
import { kitNameFromQuantity } from '@/lib/product-utils'
import { roundMoney, sortPriceTiers } from '@/lib/product-pricing'
import { normalizeHex } from '@/lib/theme-color'

export type ProductFormState = {
  name: string
  value: number
  productTypeId: string
  product_imgs: string[]
  freight: boolean
  active: boolean
  customizableSlots: number
  description: string
  attributes: ProductAttribute[]
  priceTiers: ProductPriceTier[]
  pendingFiles: File[]
  pendingPreviews: string[]
}

export function productToFormState(product: Product): ProductFormState {
  return {
    name: product.name,
    value: Number(product.value),
    productTypeId: product.productType?.id ?? '',
    product_imgs: product.product_imgs ?? [],
    freight: Boolean(product.freight),
    active: product.active ?? true,
    customizableSlots: product.customizableSlots ?? 0,
    description: product.description ?? '',
    attributes: product.attributes ?? [],
    priceTiers: sortPriceTiers(product.priceTiers).map(
      ({ quantity, totalPrice, label }) => ({
        quantity,
        totalPrice,
        label: label ?? null,
      }),
    ),
    pendingFiles: [],
    pendingPreviews: [],
  }
}

export function emptyProductFormState(
  defaultType?: ProductTypeEntity,
): ProductFormState {
  return {
    name: defaultType?.isCustomizable ? kitNameFromQuantity(0) : '',
    value: 0,
    productTypeId: defaultType?.id ?? '',
    product_imgs: [],
    freight: false,
    active: true,
    customizableSlots: 0,
    description: '',
    attributes: [],
    priceTiers: [],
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
