import { Plus, Trash2, TrendingDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { sortQuantityRanges } from '@/lib/product-pricing'
import type { ProductQuantityRange } from '@/types/api'

type ProductQuantityRangesFieldProps = {
  basePrice: number
  ranges: ProductQuantityRange[]
  disabled?: boolean
  onChange: (ranges: ProductQuantityRange[]) => void
}

export function ProductQuantityRangesField({
  basePrice,
  ranges,
  disabled,
  onChange,
}: ProductQuantityRangesFieldProps) {
  const patchRange = (
    index: number,
    partial: Partial<ProductQuantityRange>,
  ) => {
    onChange(
      ranges.map((range, i) => (i === index ? { ...range, ...partial } : range)),
    )
  }

  const addRange = () => {
    const sorted = sortQuantityRanges(ranges)
    const last = sorted[sorted.length - 1]
    const minQuantity = last
      ? (last.maxQuantity ?? last.minQuantity) + 1
      : 1

    onChange([
      ...ranges,
      {
        minQuantity,
        maxQuantity: null,
        unitPrice: last?.unitPrice ?? (Number(basePrice) || 0),
      },
    ])
  }

  const removeRange = (index: number) => {
    onChange(ranges.filter((_, i) => i !== index))
  }

  const hasOpenRange = ranges.some(
    (range) => range.maxQuantity === null || range.maxQuantity === undefined,
  )

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="space-y-0.5">
        <Label className="flex items-center gap-2 text-sm">
          <TrendingDown size={14} className="text-primary" />
          Faixas de preço por quantidade
          <span className="text-destructive">*</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          Defina o preço por unidade em cada faixa. Ex.: de 1 a 10 un por R$
          3,00; de 11 a 20 un por R$ 2,70; de 21 un ou mais por R$ 2,50.
        </p>
      </div>

      <div className="space-y-3">
        {ranges.map((range, index) => (
          <div
            key={index}
            className="flex flex-wrap items-end gap-3 rounded-lg border border-border/60 bg-card px-3 py-3"
          >
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">De</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={1}
                  step={1}
                  disabled={disabled}
                  value={range.minQuantity || ''}
                  onChange={(e) =>
                    patchRange(index, {
                      minQuantity: parseInt(e.target.value, 10) || 0,
                    })
                  }
                  className="h-10 w-20 bg-muted/30"
                />
                <span className="text-sm text-muted-foreground">un</span>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Até</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={range.minQuantity || 1}
                  step={1}
                  disabled={disabled}
                  placeholder="sem limite"
                  value={range.maxQuantity ?? ''}
                  onChange={(e) =>
                    patchRange(index, {
                      maxQuantity: e.target.value
                        ? parseInt(e.target.value, 10) || 0
                        : null,
                    })
                  }
                  className="h-10 w-24 bg-muted/30"
                />
                <span className="text-sm text-muted-foreground">un</span>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Preço por unidade
              </Label>
              <Input
                type="number"
                min={0.01}
                step="0.01"
                disabled={disabled}
                value={range.unitPrice || ''}
                onChange={(e) =>
                  patchRange(index, {
                    unitPrice: parseFloat(e.target.value) || 0,
                  })
                }
                className="h-10 w-32 bg-muted/30"
                icon={
                  <span className="text-sm font-bold text-muted-foreground">
                    R$
                  </span>
                }
              />
            </div>

            <Button
              variant="ghost"
              size="icon"
              disabled={disabled}
              onClick={() => removeRange(index)}
              className="ml-auto text-muted-foreground hover:text-destructive"
              aria-label="Remover faixa"
            >
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        disabled={disabled || hasOpenRange}
        onClick={addRange}
        className="gap-1.5"
        title={
          hasOpenRange
            ? 'Remova o "sem limite" da última faixa para adicionar outra'
            : undefined
        }
      >
        <Plus size={14} />
        Adicionar faixa
      </Button>

      <p className="text-xs text-muted-foreground">
        Deixe o campo "Até" em branco na última faixa para "sem limite". A
        faixa sem limite precisa ser a última e as faixas não podem se
        sobrepor.
      </p>
    </div>
  )
}
