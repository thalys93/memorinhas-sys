import { applyDiscount, roundMoney } from './offer-pricing';

export type ProductPackageTier = {
  id?: string;
  quantity: number | string;
  totalPrice: number | string;
  label?: string | null;
};

export type ResolvedProductPackage = {
  tier: ProductPackageTier | null;
  totalPrice: number;
  packageQuantity: number;
};

/**
 * Resolve qual pacote foi escolhido no pedido.
 *
 * Sem `priceTierId`, a venda é da unidade avulsa (`products.value`).
 * Com id inexistente, retorna `null` para o chamador recusar o pedido.
 */
export function resolveProductPackage(
  baseValue: number | string,
  priceTiers: ProductPackageTier[] | null | undefined,
  priceTierId?: string | null,
): ResolvedProductPackage | null {
  if (!priceTierId) {
    return {
      tier: null,
      totalPrice: Number(baseValue),
      packageQuantity: 1,
    };
  }

  const tier = (priceTiers ?? []).find((item) => item.id === priceTierId);

  if (!tier) {
    return null;
  }

  return {
    tier,
    totalPrice: Number(tier.totalPrice),
    packageQuantity: Number(tier.quantity),
  };
}

export type PackagePricingInput = {
  quantity: number;
  baseUnitValue: number | string;
  packageQuantity?: number | string | null;
  packageTotalPrice?: number | string | null;
  discountPercent?: number | null;
};

export type PackagePricingResult = {
  packageCount: number;
  looseQuantity: number;
  rawTotal: number;
  total: number;
  originalUnitValue: number;
  unitValue: number;
};

/**
 * Preço de uma linha com "pacotes + unidades avulsas".
 *
 * Ex.: pacote de 3 un por R$ 29,99 e unidade avulsa R$ 12,00.
 * Comprando 4 un → 1 pacote + 1 avulsa = R$ 41,99.
 */
export function computePackagePricing(
  input: PackagePricingInput,
): PackagePricingResult {
  const quantity = Math.max(0, Math.trunc(Number(input.quantity) || 0));
  const baseUnitValue = Number(input.baseUnitValue);

  const packageQuantity =
    input.packageQuantity != null
      ? Math.trunc(Number(input.packageQuantity))
      : 0;
  const hasPackage = packageQuantity >= 2;
  const packageTotalPrice = hasPackage
    ? Number(input.packageTotalPrice)
    : 0;
  const discountPercent = input.discountPercent ?? 0;

  const packageCount = hasPackage
    ? Math.floor(quantity / packageQuantity)
    : 0;
  const looseQuantity = hasPackage
    ? quantity % packageQuantity
    : quantity;

  const rawTotal = roundMoney(
    packageCount * packageTotalPrice + looseQuantity * baseUnitValue,
  );

  const effectivePackage = hasPackage
    ? applyDiscount(packageTotalPrice, discountPercent)
    : 0;
  const effectiveUnit = applyDiscount(baseUnitValue, discountPercent);
  const total = roundMoney(
    packageCount * effectivePackage + looseQuantity * effectiveUnit,
  );

  return {
    packageCount,
    looseQuantity,
    rawTotal,
    total,
    originalUnitValue: quantity ? roundMoney(rawTotal / quantity) : 0,
    unitValue: quantity ? roundMoney(total / quantity) : 0,
  };
}
