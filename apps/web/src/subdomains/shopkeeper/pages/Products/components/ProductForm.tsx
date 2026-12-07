import { CircleDollarSign, Package, Tag } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { RichTextEditor } from '@/components/rich-text-editor'
import { useActiveProductTypes } from '@/hooks/queries'
import { ProductAttributesField } from './ProductAttributesField'
import { ProductImagesField } from './ProductImagesField'
import { ProductPriceTiersField } from './ProductPriceTiersField'
import { ProductQuantityRangesField } from './ProductQuantityRangesField'
import type { ProductFormState } from './product-form-utils'
import type { ProductPricingMode } from '@/types/api'

type ProductFormProps = {
  value: ProductFormState
  onChange: (next: ProductFormState) => void
  disabled?: boolean
}

export function ProductForm({ value, onChange, disabled }: ProductFormProps) {
  const { data: types = [] } = useActiveProductTypes(true)

  const patch = (partial: Partial<ProductFormState>) => onChange({ ...value, ...partial })

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const nextFiles = Array.from(files)
    const nextPreviews = nextFiles.map((f) => URL.createObjectURL(f))
    patch({
      pendingFiles: [...value.pendingFiles, ...nextFiles],
      pendingPreviews: [...value.pendingPreviews, ...nextPreviews],
    })
  }

  const removePending = (index: number) => {
    const preview = value.pendingPreviews[index]
    if (preview) URL.revokeObjectURL(preview)
    patch({
      pendingFiles: value.pendingFiles.filter((_, i) => i !== index),
      pendingPreviews: value.pendingPreviews.filter((_, i) => i !== index),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
        <div className="space-y-0.5">
          <Label className="text-sm">Produto ativo</Label>
          <p className="text-xs text-muted-foreground">
            Produtos inativos não aparecem na loja para os clientes.
          </p>
        </div>
        <Switch
          checked={value.active}
          disabled={disabled}
          onCheckedChange={(active) => patch({ active })}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground">Tipo</Label>
        <Select
          value={value.productTypeId}
          disabled={disabled}
          onChange={(e) => patch({ productTypeId: e.target.value })}
          className="rounded mt-2 h-12 bg-card"
        >
          <option value="">Selecione o tipo</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground">Nome</Label>
        <Input
          value={value.name}
          disabled={disabled}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder="Nome do produto"
          className="rounded mt-2 h-12 bg-muted/30"
          icon={<Tag size={16} />}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Package size={14} className="text-primary" />
          <Label className="text-sm text-muted-foreground">
            Unidades por item (opcional)
          </Label>
        </div>
        <Input
          type="number"
          min={1}
          step={1}
          disabled={disabled}
          value={value.unitsPerItem > 1 ? value.unitsPerItem : ''}
          placeholder="1"
          onChange={(e) =>
            patch({ unitsPerItem: parseInt(e.target.value, 10) || 0 })
          }
          className="rounded mt-2 h-12 font-bold bg-muted/30"
          icon={<Package size={16} />}
        />
        <p className="text-xs text-muted-foreground">
          Para kits: quantas unidades vêm em 1 item (ex.: kit calendário com 12
          unidades). Deixe em branco para vender unidade avulsa.
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground">
          Como o preço é definido
        </Label>
        <Select
          value={value.pricingMode}
          disabled={disabled}
          onChange={(e) => {
            const pricingMode = e.target.value as ProductPricingMode
            if (pricingMode === 'ranges' && value.quantityRanges.length === 0) {
              const baseUnit = Number(value.value) || 0
              patch({
                pricingMode,
                quantityRanges: [
                  { minQuantity: 1, maxQuantity: 10, unitPrice: baseUnit },
                  { minQuantity: 11, maxQuantity: null, unitPrice: baseUnit },
                ],
              })
              return
            }
            patch({ pricingMode })
          }}
          className="rounded mt-2 h-12 bg-card"
        >
          <option value="unit">Preço único por unidade</option>
          <option value="packages">Pacotes promocionais</option>
          <option value="ranges">Faixas por quantidade</option>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <CircleDollarSign size={14} className="text-emerald-500" />
          <Label className="text-sm text-muted-foreground">
            {value.pricingMode === 'packages'
              ? 'Preço avulso (1 unidade)'
              : 'Preço por unidade'}
          </Label>
        </div>
        <Input
          type="number"
          step="0.01"
          min={0}
          disabled={disabled}
          value={value.value}
          onChange={(e) => patch({ value: parseFloat(e.target.value) || 0 })}
          className="rounded mt-2 h-12 pl-12 font-bold bg-muted/30"
          icon={<span className="text-sm font-bold text-muted-foreground">R$</span>}
        />
        <p className="text-xs text-muted-foreground">
          {value.pricingMode === 'packages'
            ? 'Valor cobrado pela unidade avulsa, fora dos pacotes.'
            : value.pricingMode === 'ranges'
              ? 'Usado apenas se nenhuma faixa se aplicar. O preço real vem da tabela de faixas.'
              : 'Valor cobrado por 1 unidade.'}
        </p>

        {value.pricingMode === 'ranges' ? (
          <ProductQuantityRangesField
            basePrice={value.value}
            ranges={value.quantityRanges}
            disabled={disabled}
            onChange={(quantityRanges) => patch({ quantityRanges })}
          />
        ) : null}

        {value.pricingMode === 'packages' ? (
          <ProductPriceTiersField
            basePrice={value.value}
            tiers={value.priceTiers}
            disabled={disabled}
            onChange={(priceTiers) => patch({ priceTiers })}
          />
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={value.freight}
            disabled={disabled}
            onChange={(e) => patch({ freight: e.target.checked })}
            className="rounded border-input"
          />
          <span className="text-sm text-muted-foreground">
            Frete grátis para o cliente
          </span>
        </label>
        <p className="text-xs text-muted-foreground pl-6">
          Ativo: o frete não é cobrado do cliente. Inativo: será cobrado produto + frete.
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-sm text-muted-foreground">Descrição</Label>
        <RichTextEditor
          value={value.description}
          disabled={disabled}
          onChange={(description) => patch({ description })}
        />
      </div>

      <ProductAttributesField
        value={value.attributes}
        disabled={disabled}
        onChange={(attributes) => patch({ attributes })}
      />

      <ProductImagesField
        images={value.product_imgs}
        pendingPreviews={value.pendingPreviews}
        disabled={disabled}
        onAddFiles={addFiles}
        onRemoveImage={(index) =>
          patch({ product_imgs: value.product_imgs.filter((_, i) => i !== index) })
        }
        onRemovePending={removePending}
      />
    </div>
  )
}
