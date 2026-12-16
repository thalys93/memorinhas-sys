import { CircleDollarSign, Package, Tag , Info, List} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { RichTextEditor } from '@/components/rich-text-editor'
import { useActiveProductTypes } from '@/hooks/queries'
import { uploadSizeError } from '@/constants/upload'
import { toast } from '@/lib/toast'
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

const accordionItemClassName =
  'rounded-xl border border-border/60 bg-card px-4'

export function ProductForm({ value, onChange, disabled }: ProductFormProps) {
  const { data: types = [] } = useActiveProductTypes(true)

  const patch = (partial: Partial<ProductFormState>) => onChange({ ...value, ...partial })

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const nextFiles = Array.from(files).filter((file) => {
      const error = uploadSizeError(file, 'authenticated')
      if (error) toast(error)
      return !error
    })
    if (!nextFiles.length) return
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

  const attributesCount = value.attributes.length

  return (
    <div className="grid grid-cols-1 gap-6 items-start lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-8">
      <div className="w-full max-w-[380px] mx-auto lg:mx-0">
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

      <div className="min-w-0 w-full space-y-4 max-h-[calc(100dvh-16rem)] overflow-y-auto lg:sticky lg:top-6 lg:max-h-[calc(100vh-20rem)] lg:overscroll-contain lg:pr-2">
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

        <Accordion type="multiple" className="space-y-3">
          <AccordionItem value="basic" className={accordionItemClassName}>
            <AccordionTrigger className="hover:no-underline">
              <span className="flex items-center gap-2">
                <Tag size={16} className="text-primary" />
                Informações básicas
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Tipo <span className="text-destructive">*</span>
                </Label>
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
                <Label className="text-sm text-muted-foreground">
                  Nome <span className="text-destructive">*</span>
                </Label>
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
                  value={value.unitsPerItem > 0 ? value.unitsPerItem : ''}
                  placeholder=""
                  onChange={(e) =>
                    patch({ unitsPerItem: parseInt(e.target.value, 10) || 0 })
                  }
                  className="rounded mt-2 h-12 font-bold bg-muted/30"
                  icon={<Package size={16} />}
                />
                <p className="text-xs text-muted-foreground">
                  Para kits: quantas unidades vêm em 1 item (ex.: kit calendário
                  com 12 unidades). Deixe em branco para vender unidade avulsa.
                </p>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="pricing" className={accordionItemClassName}>
            <AccordionTrigger className="hover:no-underline">
              <span className="flex items-center gap-2">
                <CircleDollarSign size={16} className="text-emerald-500" />
                Preço e pacotes
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Como o preço é definido
                </Label>
                <Select
                  value={value.pricingMode}
                  disabled={disabled}
                  onChange={(e) => {
                    const pricingMode = e.target.value as ProductPricingMode
                    if (
                      pricingMode === 'ranges' &&
                      value.quantityRanges.length === 0
                    ) {
                      const baseUnit = Number(value.value) || 0
                      patch({
                        pricingMode,
                        quantityRanges: [
                          {
                            minQuantity: 1,
                            maxQuantity: 10,
                            unitPrice: baseUnit,
                          },
                          {
                            minQuantity: 11,
                            maxQuantity: null,
                            unitPrice: baseUnit,
                          },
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
                      ? 'Preço avulso (1 unidade, opcional)'
                      : 'Preço por unidade'}
                    {value.pricingMode !== 'packages' ? (
                      <span className="text-destructive"> *</span>
                    ) : null}
                  </Label>
                </div>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  disabled={disabled}
                  value={value.value ?? ''}
                  onChange={(e) =>
                    patch({
                      value:
                        e.target.value === ''
                          ? null
                          : parseFloat(e.target.value) || 0,
                    })
                  }
                  className="rounded mt-2 h-12 pl-12 font-bold bg-muted/30"
                  icon={
                    <span className="text-sm font-bold text-muted-foreground">
                      R$
                    </span>
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {value.pricingMode === 'packages'
                    ? value.value == null
                      ? 'Sem preço avulso: o produto será vendido somente nos pacotes abaixo.'
                      : 'Valor cobrado pela unidade avulsa, fora dos pacotes. Deixe em branco para vender somente pacotes.'
                    : value.pricingMode === 'ranges'
                      ? 'Usado apenas se nenhuma faixa se aplicar. O preço real vem da tabela de faixas.'
                      : 'Valor cobrado por 1 unidade.'}
                </p>

                {value.pricingMode === 'ranges' ? (
                  <ProductQuantityRangesField
                    basePrice={value.value ?? 0}
                    ranges={value.quantityRanges}
                    disabled={disabled}
                    onChange={(quantityRanges) => patch({ quantityRanges })}
                  />
                ) : null}

                {value.pricingMode === 'packages' ? (
                  <ProductPriceTiersField
                    basePrice={value.value ?? 0}
                    tiers={value.priceTiers}
                    required={value.value == null}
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
                  Ativo: o frete não é cobrado do cliente. Inativo: será cobrado
                  produto + frete.
                </p>
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="description" className={accordionItemClassName}>
            <AccordionTrigger className="hover:no-underline">
              <span className="flex items-center gap-2">
              <List size={16} className="text-purple-700 dark:text-purple-500"/>
              Descrição
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <RichTextEditor
                value={value.description}
                disabled={disabled}
                onChange={(description) => patch({ description })}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="attributes" className={accordionItemClassName}>
            <AccordionTrigger className="hover:no-underline">
              <span className="flex items-center gap-2">
                <Info size={16} className="text-yellow-700 dark:text-yellow-500"/>
                Informações extras
                {attributesCount > 0 ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {attributesCount}
                  </span>
                ) : null}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ProductAttributesField
                value={value.attributes}
                disabled={disabled}
                showLabel={false}
                onChange={(attributes) => patch({ attributes })}
              />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}
