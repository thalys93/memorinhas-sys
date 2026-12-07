import {
  computePackagePricing,
  computeRangePricing,
  resolveProductPackage,
} from './product-pricing';

describe('resolveProductPackage', () => {
  const tiers = [
    { id: 'tier-3', quantity: 3, totalPrice: '29.99', label: 'Pacote 3' },
    { id: 'tier-6', quantity: 6, totalPrice: '54.99', label: null },
  ];

  it('sells the single unit when no tier is selected', () => {
    expect(resolveProductPackage('12.00', tiers)).toEqual({
      tier: null,
      totalPrice: 12,
      packageQuantity: 1,
    });
  });

  it('returns the selected package price instead of a unit price', () => {
    const result = resolveProductPackage('12.00', tiers, 'tier-3');

    expect(result).toEqual({
      tier: tiers[0],
      totalPrice: 29.99,
      packageQuantity: 3,
    });
  });

  it('rejects an unknown tier', () => {
    expect(resolveProductPackage('12.00', tiers, 'tier-unknown')).toBeNull();
  });
});

describe('computePackagePricing', () => {
  it('charges loose units at the base price', () => {
    const result = computePackagePricing({
      quantity: 2,
      baseUnitValue: 12,
      packageQuantity: 3,
      packageTotalPrice: 29.99,
    });

    expect(result).toMatchObject({
      packageCount: 0,
      looseQuantity: 2,
      rawTotal: 24,
      total: 24,
    });
  });

  it('uses exact packages when quantity is a multiple', () => {
    const result = computePackagePricing({
      quantity: 6,
      baseUnitValue: 12,
      packageQuantity: 3,
      packageTotalPrice: 29.99,
    });

    expect(result).toMatchObject({
      packageCount: 2,
      looseQuantity: 0,
      rawTotal: 59.98,
      total: 59.98,
    });
  });

  it('mixes packages and loose units in the same line', () => {
    const result = computePackagePricing({
      quantity: 4,
      baseUnitValue: 12,
      packageQuantity: 3,
      packageTotalPrice: 29.99,
    });

    expect(result).toMatchObject({
      packageCount: 1,
      looseQuantity: 1,
      rawTotal: 41.99,
      total: 41.99,
      originalUnitValue: 10.5,
      unitValue: 10.5,
    });
  });

  it('applies the offer discount per component', () => {
    const result = computePackagePricing({
      quantity: 4,
      baseUnitValue: 12,
      packageQuantity: 3,
      packageTotalPrice: 29.99,
      discountPercent: 10,
    });

    // 29,99 - 10% = 26,99; 12,00 - 10% = 10,80 → 37,79
    expect(result).toMatchObject({
      packageCount: 1,
      looseQuantity: 1,
      rawTotal: 41.99,
      total: 37.79,
    });
  });

  it('works without a package', () => {
    const result = computePackagePricing({
      quantity: 3,
      baseUnitValue: 12,
      discountPercent: 10,
    });

    expect(result).toMatchObject({
      packageCount: 0,
      looseQuantity: 3,
      rawTotal: 36,
      total: 32.4,
    });
  });
});

describe('computeRangePricing', () => {
  const ranges = [
    { minQuantity: 1, maxQuantity: 10, unitPrice: '3.00' },
    { minQuantity: 11, maxQuantity: 20, unitPrice: '2.70' },
    { minQuantity: 21, maxQuantity: null, unitPrice: '2.50' },
  ];

  it('uses the first range up to 10 units', () => {
    expect(
      computeRangePricing({
        quantity: 10,
        baseUnitValue: 4,
        quantityRanges: ranges,
      }),
    ).toMatchObject({ totalUnits: 10, rawTotal: 30, total: 30 });
  });

  it('uses the second range from 11 to 20 units', () => {
    expect(
      computeRangePricing({
        quantity: 12,
        baseUnitValue: 4,
        quantityRanges: ranges,
      }),
    ).toMatchObject({ totalUnits: 12, rawTotal: 32.4, total: 32.4 });
  });

  it('uses the open range from 21 units', () => {
    expect(
      computeRangePricing({
        quantity: 25,
        baseUnitValue: 4,
        quantityRanges: ranges,
      }),
    ).toMatchObject({ totalUnits: 25, rawTotal: 62.5, total: 62.5 });
  });

  it('multiplies items by units per kit', () => {
    // 1 item = 12 unidades → cai na faixa de 11 a 20.
    expect(
      computeRangePricing({
        quantity: 1,
        unitsPerItem: 12,
        baseUnitValue: 4,
        quantityRanges: ranges,
      }),
    ).toMatchObject({
      unitsPerItem: 12,
      totalUnits: 12,
      rawTotal: 32.4,
      unitValue: 32.4,
    });
  });

  it('applies the offer discount to the unit price', () => {
    expect(
      computeRangePricing({
        quantity: 10,
        baseUnitValue: 4,
        quantityRanges: ranges,
        discountPercent: 10,
      }),
    ).toMatchObject({ rawTotal: 30, total: 27 });
  });

  it('falls back to the base price outside of any range', () => {
    expect(
      computeRangePricing({
        quantity: 2,
        baseUnitValue: 3.5,
        quantityRanges: [{ minQuantity: 5, maxQuantity: 10, unitPrice: 2 }],
      }),
    ).toMatchObject({ totalUnits: 2, rawTotal: 7, total: 7 });
  });
});
