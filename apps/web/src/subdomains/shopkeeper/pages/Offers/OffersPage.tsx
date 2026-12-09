import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BadgePercent,
  CalendarDays,
  Check,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  useCreateOffer,
  useDeleteOffer,
  useOffers,
  useProducts,
  useUpdateOffer,
} from '@/hooks/queries'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import type { Offer, Product } from '@/types/api'
import { Shimmer } from '@shimmer-from-structure/react'

type OfferFormState = {
  id?: string
  name: string
  discountPercent: string
  startsAt: string
  endsAt: string
  active: boolean
  productIds: string[]
}

const emptyForm: OfferFormState = {
  name: '',
  discountPercent: '',
  startsAt: '',
  endsAt: '',
  active: true,
  productIds: [],
}

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatDate(value: string | null | undefined) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatPercent(value: number) {
  return `${Number(value).toLocaleString('pt-BR', {
    maximumFractionDigits: 2,
  })}%`
}

function periodLabel(offer: Offer) {
  if (!offer.startsAt && !offer.endsAt) return 'Sem prazo definido'
  if (offer.startsAt && offer.endsAt) {
    return `${formatDate(offer.startsAt)} — ${formatDate(offer.endsAt)}`
  }
  if (offer.startsAt) return `A partir de ${formatDate(offer.startsAt)}`
  return `Até ${formatDate(offer.endsAt)}`
}

function offerStatus(offer: Offer) {
  if (!offer.active) {
    return { label: 'Inativa', className: 'bg-muted text-muted-foreground' }
  }
  const now = Date.now()
  if (offer.startsAt && new Date(offer.startsAt).getTime() > now) {
    return { label: 'Agendada', className: 'bg-amber-500/15 text-amber-600' }
  }
  if (offer.endsAt && new Date(offer.endsAt).getTime() < now) {
    return { label: 'Expirada', className: 'bg-destructive/10 text-destructive' }
  }
  return { label: 'Vigente', className: 'bg-emerald-500/15 text-emerald-600' }
}

export function OffersPage() {
  const [searchParams] = useSearchParams()
  const handledOfferParam = useRef<string | null>(null)
  const { data, isLoading } = useOffers()
  const { data: productsData, isLoading: productsLoading } = useProducts()
  const createOffer = useCreateOffer()
  const updateOffer = useUpdateOffer()
  const deleteOffer = useDeleteOffer()

  const offers = data?.items ?? []
  const products = productsData?.items ?? []

  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<OfferFormState>(emptyForm)
  const [productSearch, setProductSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Offer | null>(null)

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase()
    if (!term) return products
    return products.filter((product) =>
      product.name.toLowerCase().includes(term),
    )
  }, [products, productSearch])

  const selectedIds = useMemo(() => new Set(form.productIds), [form.productIds])
  const visibleSelectedCount = filteredProducts.filter((product) =>
    selectedIds.has(product.id),
  ).length
  const allVisibleSelected =
    filteredProducts.length > 0 &&
    visibleSelectedCount === filteredProducts.length

  const patch = (partial: Partial<OfferFormState>) =>
    setForm((current) => ({ ...current, ...partial }))

  const openCreate = () => {
    setForm(emptyForm)
    setProductSearch('')
    setDialogOpen(true)
  }

  const openEdit = (offer: Offer) => {
    setForm({
      id: offer.id,
      name: offer.name,
      discountPercent: String(offer.discountPercent),
      startsAt: toDateTimeLocal(offer.startsAt),
      endsAt: toDateTimeLocal(offer.endsAt),
      active: offer.active,
      productIds: (offer.products ?? []).map((product) => product.id),
    })
    setProductSearch('')
    setDialogOpen(true)
  }

  useEffect(() => {
    const offerId = searchParams.get('offer')
    if (!offerId || handledOfferParam.current === offerId) return

    const offer = offers.find((item) => item.id === offerId)
    if (!offer) return

    handledOfferParam.current = offerId
    openEdit(offer)
    // openEdit é estável o suficiente para esta deep link; evita reabrir ao fechar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, offers])

  const toggleProduct = (product: Product) => {
    setForm((current) => {
      const selected = new Set(current.productIds)
      if (selected.has(product.id)) selected.delete(product.id)
      else selected.add(product.id)
      return { ...current, productIds: Array.from(selected) }
    })
  }

  const toggleAllVisible = () => {
    setForm((current) => {
      const selected = new Set(current.productIds)
      if (allVisibleSelected) {
        for (const product of filteredProducts) selected.delete(product.id)
      } else {
        for (const product of filteredProducts) selected.add(product.id)
      }
      return { ...current, productIds: Array.from(selected) }
    })
  }

  const handleSave = async () => {
    const name = form.name.trim()
    const discountPercent = Number(form.discountPercent)

    if (!name) {
      toast('Informe o nome da oferta')
      return
    }
    if (
      !Number.isFinite(discountPercent) ||
      discountPercent <= 0 ||
      discountPercent > 100
    ) {
      toast('Informe um desconto entre 0,01% e 100%')
      return
    }
    if (form.productIds.length === 0) {
      toast('Selecione pelo menos um produto')
      return
    }
    if (
      form.startsAt &&
      form.endsAt &&
      new Date(form.endsAt).getTime() <= new Date(form.startsAt).getTime()
    ) {
      toast('A data final precisa ser depois da inicial')
      return
    }

    const payload = {
      name,
      discountPercent,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      active: form.active,
      productIds: form.productIds,
    }

    setSaving(true)
    try {
      if (form.id) {
        await updateOffer.mutateAsync({ id: form.id, payload })
        toast('Oferta atualizada')
      } else {
        await createOffer.mutateAsync(payload)
        toast('Oferta criada')
      }
      setDialogOpen(false)
    } catch {
      toast(
        'Não foi possível salvar a oferta. Verifique conflitos de período/produtos.',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (offer: Offer) => {
    try {
      await updateOffer.mutateAsync({
        id: offer.id,
        payload: { active: !offer.active },
      })
      toast(offer.active ? 'Oferta desativada' : 'Oferta ativada')
    } catch {
      toast(
        'Não foi possível alterar o status. Verifique conflitos com outras ofertas.',
      )
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    try {
      await deleteOffer.mutateAsync(deleting.id)
      toast('Oferta removida')
    } catch {
      toast('Não foi possível remover a oferta')
    } finally {
      setDeleting(null)
    }
  }  

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-6 md:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-section-title text-foreground mb-1">Ofertas</h1>
            <p className="text-muted-foreground text-sm">
              Crie descontos por percentual e aplique em vários produtos.
            </p>
          </div>
          <Button className="rounded-xl" onClick={openCreate}>
            <Plus size={16} className="mr-2" /> Nova oferta
          </Button>
        </div>

        {offers.length === 0 ? (
          <Card className="rounded-2xl p-10 text-center space-y-3">
            <BadgePercent className="mx-auto text-muted-foreground" size={36} />
            <p className="text-foreground font-medium">Nenhuma oferta criada</p>
            <p className="text-muted-foreground text-sm">
              Crie uma oferta para aplicar desconto em um ou mais produtos.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {offers.map((offer) => {
              const status = offerStatus(offer)
              const offerProducts = offer.products ?? []
              return (
                <Card
                  key={offer.id}
                  className={cn(
                    'rounded-2xl p-5 space-y-4',
                    !offer.active && 'opacity-70',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <BadgePercent size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-base font-medium truncate">
                            {offer.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {offerProducts.length} produto
                            {offerProducts.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-xl"
                        onClick={() => openEdit(offer)}
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-xl text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleting(offer)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="text-sm">
                      {formatPercent(offer.discountPercent)} OFF
                    </Badge>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold',
                        status.className,
                      )}
                    >
                      {status.label}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays size={13} /> {periodLabel(offer)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Produtos
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {offerProducts.slice(0, 6).map((product) => (
                        <span
                          key={product.id}
                          className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-1 text-xs"
                        >
                          <Tag size={11} className="text-muted-foreground" />
                          {product.name}
                        </span>
                      ))}
                      {offerProducts.length > 6 ? (
                        <span className="text-xs text-muted-foreground self-center">
                          +{offerProducts.length - 6}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-3">
                    <span className="text-sm text-muted-foreground">
                      Oferta ativa
                    </span>
                    <Switch
                      checked={offer.active}
                      disabled={updateOffer.isPending}
                      onCheckedChange={() => handleToggleActive(offer)}
                      aria-label={
                        offer.active ? 'Desativar oferta' : 'Ativar oferta'
                      }
                    />
                  </div>
                </Card>
              )
            })}
          </div>
        )}

        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            if (!open && !saving) setDialogOpen(false)
          }}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>
                {form.id ? 'Editar oferta' : 'Nova oferta'}
              </DialogTitle>
              <DialogDescription>
                Defina o percentual, o período e os produtos que receberão o
                desconto.
              </DialogDescription>
            </DialogHeader>

            <div className="grow overflow-y-auto pr-1 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4">
                <div className="space-y-2">
                  <Label>Nome da oferta</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => patch({ name: e.target.value })}
                    placeholder="Ex: Oferta de encerramento"
                    className="rounded mt-2"
                    icon={<Tag size={16} />}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Desconto (%)</Label>
                  <Input
                    type="number"
                    min={0.01}
                    max={100}
                    step="0.01"
                    value={form.discountPercent}
                    onChange={(e) => patch({ discountPercent: e.target.value })}
                    placeholder="25"
                    className="rounded mt-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Início (opcional)</Label>
                  <Input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => patch({ startsAt: e.target.value })}
                    className="rounded mt-2"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fim (opcional)</Label>
                  <Input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(e) => patch({ endsAt: e.target.value })}
                    className="rounded mt-2"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">Oferta ativa</p>
                  <p className="text-xs text-muted-foreground">
                    Inativas não aplicam desconto aos clientes.
                  </p>
                </div>
                <Switch
                  checked={form.active}
                  onCheckedChange={(active) => patch({ active })}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label>Produtos da oferta</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {form.productIds.length} selecionado
                      {form.productIds.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-xl"
                    disabled={filteredProducts.length === 0}
                    onClick={toggleAllVisible}
                  >
                    {allVisibleSelected ? (
                      'Limpar seleção'
                    ) : (
                      <>
                        <Check size={14} className="mr-1.5" />
                        Selecionar todos
                      </>
                    )}
                  </Button>
                </div>

                <Input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar produto..."
                  className="rounded"
                  icon={<Search size={16} className="text-muted-foreground" />}
                />

                <div className="max-h-64 overflow-y-auto rounded border border-border/60 divide-y divide-border/60">
                  {productsLoading ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      Carregando produtos...
                    </p>
                  ) : filteredProducts.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      Nenhum produto encontrado.
                    </p>
                  ) : (
                    filteredProducts.map((product) => {
                      const checked = selectedIds.has(product.id)
                      return (
                        <label
                          key={product.id}
                          className={cn(
                            'flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors',
                            checked ? 'bg-primary/5' : 'hover:bg-muted/40',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProduct(product)}
                            className="rounded border-input accent-primary"
                          />
                          <span className="grow min-w-0 text-sm truncate">
                            {product.name}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {product.value == null
                              ? '—'
                              : `R$ ${Number(product.value).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                })}`}
                          </span>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>
            </div>

            <DialogFooter className="border-t pt-4">
              <Button
                variant="outline"
                className="rounded-xl"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                className="rounded-xl min-w-28"
                isLoading={saving}
                onClick={handleSave}
              >
                {form.id ? 'Salvar' : 'Criar oferta'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog
          open={Boolean(deleting)}
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remover oferta?</AlertDialogTitle>
              <AlertDialogDescription>
                A oferta "{deleting?.name}" será removida. Os produtos voltam ao
                preço normal.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={handleDelete}
              >
                Remover
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Shimmer>
  )
}
