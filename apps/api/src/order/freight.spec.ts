import { FreightType } from 'src/enums/FreightType';
import { computeFreight } from './freight';

describe('computeFreight', () => {
  it('returns free when all items have free freight', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: true,
        cep: '92000000',
        localPrefix: '92',
        localRate: 5,
        standardRate: 15,
      }),
    ).toEqual({ amount: 0, type: FreightType.Free });
  });

  it('returns local rate when CEP matches prefix', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: false,
        cep: '92.100-000',
        localPrefix: '92',
        localRate: 5,
        standardRate: 15,
      }),
    ).toEqual({ amount: 5, type: FreightType.Local });
  });

  it('returns standard rate when CEP does not match prefix', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: false,
        cep: '90000000',
        localPrefix: '92',
        localRate: 5,
        standardRate: 15,
      }),
    ).toEqual({ amount: 15, type: FreightType.Standard });
  });

  it('returns quote when store combines freight with the customer', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: false,
        quoteOnDemand: true,
        cep: '92000000',
        localPrefix: '92',
        localRate: 5,
        standardRate: 15,
      }),
    ).toEqual({ amount: 0, type: FreightType.Quote });
  });

  it('keeps free freight ahead of quote', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: true,
        quoteOnDemand: true,
        cep: '92000000',
      }),
    ).toEqual({ amount: 0, type: FreightType.Free });
  });

  it('returns quote when no fixed rate is configured', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: false,
        cep: '90000000',
      }),
    ).toEqual({ amount: 0, type: FreightType.Quote });
  });

  it('returns quote for local CEP when only the local rate is missing', () => {
    expect(
      computeFreight({
        allItemsFreeFreight: false,
        cep: '92000000',
        localPrefix: '92',
        standardRate: 15,
      }),
    ).toEqual({ amount: 0, type: FreightType.Quote });
  });
});
