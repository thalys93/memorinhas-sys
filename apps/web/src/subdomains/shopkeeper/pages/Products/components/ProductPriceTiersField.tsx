import { Plus, Trash2, TrendingDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { formatMoney } from '@/lib/freight'
import { sortPriceTiers } from '@/lib/product-pricing'
import type { ProductPriceTier } from '@/types/api'

type ProductPriceTiersFieldProps = {
  basePrice: number
  tiers: ProductPriceTier[]
  required?: boolean
  disabled?: boolean
  onChange: (tiers: ProductPriceTier[]) => void
}

export function ProductPriceTiersField({
  basePrice,
  tiers,
  required,
  disabled,
  onChange,
}: ProductPriceTiersFieldProps) {
  const enabled = tiers.length > 0

  const toggle = (checked: boolean) => {
    if (!checked) {
      onChange([])
      return
    }

    onChange([
      {
        quantity: 3,
        totalPrice: 0,
        label: null,
      },
    ])
  }

  const patchTier = (index: number, partial: Partial<ProductPriceTier>) => {
    onChange(
      tiers.map((tier, i) => (i === index ? { ...tier, ...partial } : tier)),
    )
  }

  const addTier = () => {
    const sorted = sortPriceTiers(tiers)
    const last = sorted[sorted.length - 1]

    onChange([
      ...tiers,
      {
        quantity: last ? last.quantity * 2 : 3,
        totalPrice: 0,
        label: null,
      },
    ])
  }

  const removeTier = (index: number) => {
    onChange(tiers.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <Label className="flex items-center gap-2 text-sm">
            <TrendingDown size={14} className="text-primary" />
            Pacotes promocionais
            {required ? (
              <span className="text-destructive">*</span>
            ) : null}
          </Label>
          <p className="text-xs text-muted-foreground">
            Venda N unidades por um preço fechado (ex.: 3 unidades por R$
            29,99).
          </p>
        </div>
        <Switch
          checked={enabled}
          disabled={disabled}
          onCheckedChange={toggle}
        />
      </div>

      {enabled ? (
        <div className="space-y-3">
          {Number(basePrice) > 0 ? (
            <div className="flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm">
              <span className="w-24 shrink-0 text-muted-foreground">
                1 unidade
              </span>
              <span className="font-medium">
                R$ {formatMoney(Number(basePrice))}
              </span>
              <span className="text-xs text-muted-foreground">preço avulso</span>
            </div>
          ) : null}

          {tiers.map((tier, index) => {
            const quantity = Number(tier.quantity)
            const totalPrice = Number(tier.totalPrice)
            const unitPrice = quantity ? totalPrice / quantity : 0
            const fullPrice = Number(basePrice) * quantity
            const saving = fullPrice
              ? Math.round((1 - totalPrice / fullPrice) * 100)
              : 0

            return (
              <div
                key={index}
                className="flex flex-wrap items-end gap-3 rounded-lg border border-border/60 bg-card px-3 py-3"
              >
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    Unidades no pacote
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={2}
                      step={1}
                      disabled={disabled}
                      value={tier.quantity || ''}
                      onChange={(e) =>
                        patchTier(index, {
                          quantity: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      className="h-10 w-20 bg-muted/30"
                    />
                    <span className="text-sm text-muted-foreground">un</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    Preço do pacote
                  </Label>
                  <Input
                    type="number"
                    min={0.01}
                    step="0.01"
                    disabled={disabled}
                    value={tier.totalPrice || ''}
                    onChange={(e) =>
                      patchTier(index, {
                        totalPrice: parseFloat(e.target.value) || 0,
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

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    Equivale a
                  </Label>
                  <p className="flex h-10 items-center text-sm font-medium">
                    R$ {formatMoney(Number.isFinite(unitPrice) ? unitPrice : 0)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      /un
                    </span>
                  </p>
                </div>

                {saving > 0 ? (
                  <span className="flex h-10 items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {saving}% de economia
                  </span>
                ) : null}

                <Button
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  onClick={() => removeTier(index)}
                  className="ml-auto text-muted-foreground hover:text-destructive"
                  aria-label="Remover pacote"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            )
          })}

          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={addTier}
            className="gap-1.5"
          >
            <Plus size={14} />
            Adicionar pacote
          </Button>

          <p className="text-xs text-muted-foreground">
            O valor informado é o total do pacote. O preço por unidade é apenas
            uma referência; se o cliente não fechar o pacote, as unidades
            restantes são cobradas pelo preço avulso.
          </p>
        </div>
      ) : null}
    </div>
  )
}
