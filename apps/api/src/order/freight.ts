import { FreightType } from 'src/enums/FreightType';

export type FreightInput = {
  allItemsFreeFreight: boolean;
  quoteOnDemand?: boolean;
  cep: string;
  localPrefix?: string;
  localRate?: number;
  standardRate?: number;
};

export type FreightResult = {
  amount: number;
  type: FreightType;
};

// ponytail: prefix match only; ViaCEP if city-level accuracy needed
export function computeFreight(input: FreightInput): FreightResult {
  if (input.allItemsFreeFreight) {
    return { amount: 0, type: FreightType.Free };
  }

  if (input.quoteOnDemand) {
    return { amount: 0, type: FreightType.Quote };
  }

  const digits = input.cep.replace(/\D/g, '');
  const prefix = (input.localPrefix ?? '').replace(/\D/g, '');
  const isLocal = Boolean(prefix) && digits.startsWith(prefix);
  const rate = isLocal ? input.localRate : input.standardRate;

  if (rate === null || rate === undefined) {
    return { amount: 0, type: FreightType.Quote };
  }

  return {
    amount: Number(rate),
    type: isLocal ? FreightType.Local : FreightType.Standard,
  };
}
