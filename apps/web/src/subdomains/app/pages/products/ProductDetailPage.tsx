import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DOMPurify from 'dompurify'
import { ArrowLeft, Camera, Minus, Plus, Share2, Star, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel'
import { StoreNotConfigured } from '@/components/store-not-configured'
import { useStoreBranding } from '@/hooks/use-store-branding'
import { usePublicProduct } from '@/hooks/queries'
import { formatMoney } from '@/lib/freight'
import { productTypeLabel } from '@/lib/product-utils'
import {
  applyDiscountPercent,
  computePackagePricing,
  computeRangePricing,
  packageLabel,
  quantityRangeLabel,
  sortPriceTiers,
  sortQuantityRanges,
  type CartPricing,
} from '@/lib/product-pricing'
import { resolveStorageUrl } from '@/lib/storage-upload'
import { useCartStore } from '@/store/use-cart-store'
import { colorLabelFromHex } from '@/components/color-picker'
import { cn } from '@/lib/utils'
import { productShareUrl, shareProduct } from '@/lib/share'
import { env } from '@/constants/env'
import { usePageMetaOverride } from '@/hooks/use-page-meta'
import type { PageMeta } from '@/constants/page-meta'
import type {
  Product,
  ProductAttribute,
  ProductPriceTier,
  ProductPricingMode,
  ProductQuantityRange,
} from '@/types/api'

function resolveProductPricingMode(product: Product): ProductPricingMode {
  if (product.pricingMode) return product.pricingMode
  if (product.priceTiers?.length) return 'packages'
  if (product.quantityRanges?.length) return 'ranges'
  return 'unit'
}

function buildCartItemPayload(
  product: Product,
  tier: ProductPriceTier | null,
  quantity: number,
) {
  const baseUnitPrice = Number(product.value)
  const discountPercent = product.offer
    ? Number(product.offer.discountPercent)
    : null
  const pricingMode = resolveProductPricingMode(product)
  const unitsPerItem = Math.max(1, Number(product.unitsPerItem) || 1)
  const quantityRanges =
    pricingMode === 'ranges' ? sortQuantityRanges(product.quantityRanges) : null
  const pricing: CartPricing = {
    baseUnitPrice,
    packageQuantity: tier ? Number(tier.quantity) : null,
    packageTotalPrice: tier ? Number(tier.totalPrice) : null,
    unitsPerItem,
    quantityRanges,
    discountPercent,
  }

  const rangePricing = quantityRanges?.length
    ? computeRangePricing({
        quantity,
        unitsPerItem,
        baseUnitPrice,
        quantityRanges,
        discountPercent,
      })
    : null
  const packagePricing = rangePricing
    ? null
    : computePackagePricing({ ...pricing, quantity })
  const lineTotal = rangePricing?.total ?? packagePricing!.total
  const rawLineTotal = rangePricing
    ? rangePricing.rawTotal
    : computePackagePricing({
        ...pricing,
        quantity,
        discountPercent: null,
      }).total

  return {
    productId: product.id,
    name: product.name,
    value: quantity ? lineTotal / quantity : lineTotal,
    originalValue: quantity ? rawLineTotal / quantity : rawLineTotal,
    offerName: product.offer?.name ?? null,
    discountPercent,
    quantity,
    priceTierId: tier?.id ?? null,
    packageQuantity: tier ? Number(tier.quantity) : 1,
    packageLabel: tier ? packageLabel(tier) : null,
    pricing,
    freight: product.freight,
    isCustomizable: Boolean(product.productType?.isCustomizable),
    imageUrl: resolveStorageUrl(product.product_imgs?.[0]),
  }
}

function ProductAttributeValueDisplay({
  attribute,
}: {
  attribute: ProductAttribute
}) {
  if (attribute.type === 'boolean') {
    return <>{attribute.value ? 'Sim' : 'Não'}</>
  }

  if (attribute.type === 'number') {
    return <>{attribute.value}</>
  }

  if (attribute.type === 'select' && Array.isArray(attribute.value)) {
    return <>{attribute.value.join(', ')}</>
  }

  if (attribute.type === 'color_list' && Array.isArray(attribute.value)) {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-2">
        {attribute.value.map((color, index) => (
          <span
            key={`${color}-${index}`}
            className="inline-flex items-center gap-2"
          >
            <span
              className="inline-block h-4 w-4 rounded-full border border-border/70"
              style={{ backgroundColor: String(color) }}
              aria-hidden
            />
            <span className="text-sm">{colorLabelFromHex(String(color))}</span>
          </span>
        ))}
      </span>
    )
  }

  return <>{String(attribute.value ?? '')}</>
}

export function ProductDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    store,
    location: storeLocation,
    isLoading: storeLoading,
    isConfigured,
  } = useStoreBranding()
  const { data: product, isLoading, isError } = usePublicProduct(id)
  const addItem = useCartStore((s) => s.addItem)
  const setStoreId = useCartStore((s) => s.setStoreId)
  const [activeImage, setActiveImage] = useState(0)
  const [brokenImages, setBrokenImages] = useState<Set<number>>(new Set())
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()
  const [quantity, setQuantity] = useState(1)
  const [selectedTierId, setSelectedTierId] = useState<string | null>(null)

  useEffect(() => {
    setActiveImage(0)
    setBrokenImages(new Set())
    setQuantity(1)
    setSelectedTierId(null)
  }, [id])

  // Mantém o índice da imagem ativa sincronizado com o carousel (swipe/setas).
  useEffect(() => {
    if (!carouselApi) return
    const syncIndex = () => setActiveImage(carouselApi.selectedScrollSnap())
    syncIndex()
    carouselApi.on('select', syncIndex)
    carouselApi.on('reInit', syncIndex)
    return () => {
      carouselApi.off('select', syncIndex)
      carouselApi.off('reInit', syncIndex)
    }
  }, [carouselApi])

  useEffect(() => {
    carouselApi?.scrollTo(0, true)
  }, [id, carouselApi])

  const markImageBroken = (index: number) => {
    setBrokenImages((prev) => {
      const next = new Set(prev)
      next.add(index)
      return next
    })
  }

  // Produto vendido somente em pacotes (sem unidade avulsa):
  // pré-seleciona o primeiro pacote e garante quantidade mínima.
  useEffect(() => {
    if (!product) return
    const sortedTiers = sortPriceTiers(product.priceTiers)
    const onlyPackages = product.value == null && sortedTiers.length > 0
    if (!onlyPackages) return
    const first = sortedTiers[0]
    if (!first) return
    setSelectedTierId((prev) => prev ?? first.id ?? null)
    setQuantity((q) => Math.max(q, Number(first.quantity)))
  }, [product])

  const pageMeta = useMemo<PageMeta | null>(() => {
    if (!product) return null
    const rawDescription = (product.description ?? '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const description =
      rawDescription.length > 160
        ? `${rawDescription.slice(0, 157).trimEnd()}...`
        : rawDescription || `Confira ${product.name} na ${env.appName}.`
    const image = resolveStorageUrl(product.product_imgs?.[0])

    return {
      title: `${product.name} | ${env.appName}`,
      description,
      image: image || undefined,
      ogType: 'product',
    }
  }, [product])

  usePageMetaOverride(pageMeta)

  if (storeLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-muted-foreground text-sm pt-24">
        Carregando...
      </div>
    )
  }

  if (!isConfigured || !store) {
    return (
      <div className="pt-24">
        <StoreNotConfigured />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="pt-16 min-h-screen bg-surface-alt pb-20">
        <div className="mx-4 md:mx-12 py-8 md:py-12">
          <div className="bg-background rounded-lg p-5 md:p-8">
            <div className="grid grid-cols-1 gap-8 items-start lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10">
              <div className="w-full max-w-[380px] aspect-square rounded-lg bg-muted animate-pulse mx-auto lg:mx-0" />
              <div className="min-w-0 w-full space-y-4">
                <div className="h-7 w-3/4 rounded bg-muted animate-pulse" />
                <div className="h-14 w-full rounded bg-muted animate-pulse" />
                <div className="h-10 w-1/2 rounded bg-muted animate-pulse" />
                <div className="h-12 w-full rounded bg-muted animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isError || !product) {
    return (
      <div className="pt-24 viewport-content space-y-4">
        <p className="text-muted-foreground text-sm">Produto não encontrado.</p>
        <Link to="/produtos" className="text-primary text-sm underline">
          Voltar ao catálogo
        </Link>
      </div>
    )
  }

  const images = (product.product_imgs ?? []).map((img) =>
    resolveStorageUrl(img),
  )
  const attributes = (product.attributes ?? [])
    .filter((row) => {
      if (!row.label?.trim()) return false
      if (row.type === 'boolean') return typeof row.value === 'boolean'
      if (Array.isArray(row.value)) return row.value.length > 0
      if (typeof row.value === 'number') return Number.isFinite(row.value)
      return String(row.value ?? '').trim().length > 0
    })
    // O atributo "Destacado" aparece sempre primeiro, independente da ordem
    // em que foi salvo. A ordenação é estável dentro de cada grupo.
    .sort(
      (a, b) => Number(Boolean(b.highlight)) - Number(Boolean(a.highlight)),
    )
  const descriptionHtml = product.description
    ? DOMPurify.sanitize(product.description)
    : ''
  const isCustomizable = Boolean(product.productType?.isCustomizable)
  const pricingMode = resolveProductPricingMode(product)
  const tiers = sortPriceTiers(product.priceTiers)
  const hasTiers = tiers.length > 0
  const quantityRanges = sortQuantityRanges(product.quantityRanges)
  const isRangePricing = pricingMode === 'ranges' && quantityRanges.length > 0
  const unitsPerItem = Math.max(1, Number(product.unitsPerItem) || 1)
  const hasUnitPrice = product.value != null
  const packagesOnly = !hasUnitPrice && hasTiers
  const baseValue = Number(product.value ?? 0)
  const discountPercent = product.offer
    ? Number(product.offer.discountPercent)
    : null
  const effectiveTierId =
    selectedTierId ?? (packagesOnly ? (tiers[0]?.id ?? null) : null)
  const selectedTier = effectiveTierId
    ? (tiers.find((tier) => tier.id === effectiveTierId) ?? null)
    : null
  const packageQuantity = selectedTier ? Number(selectedTier.quantity) : 1
  const qtyStep = packagesOnly && selectedTier ? packageQuantity : 1
  const pricingInput = {
    baseUnitPrice: baseValue,
    packageQuantity: selectedTier ? packageQuantity : null,
    packageTotalPrice: selectedTier ? Number(selectedTier.totalPrice) : null,
    discountPercent,
  }
  const purchaseQuantity =
    packagesOnly && selectedTier
      ? Math.max(
          packageQuantity,
          Math.ceil(quantity / packageQuantity) * packageQuantity,
        )
      : quantity
  const rangeComputed = isRangePricing
    ? computeRangePricing({
        quantity: purchaseQuantity,
        unitsPerItem,
        baseUnitPrice: baseValue,
        quantityRanges,
        discountPercent,
      })
    : null
  const computed = rangeComputed
    ? null
    : computePackagePricing({
        ...pricingInput,
        quantity: purchaseQuantity,
      })
  const totalPrice = rangeComputed?.total ?? computed!.total
  const rawTotal = rangeComputed?.rawTotal ?? computed!.rawTotal
  const hasOffer = totalPrice < rawTotal
  const minQuantity =
    !isRangePricing && selectedTier ? packageQuantity : 1
  const unitPriceLabel = purchaseQuantity
    ? totalPrice / purchaseQuantity
    : 0
  const rangeUnitPrice = rangeComputed?.unitPrice ?? 0
  const purchaseUnits =
    rangeComputed?.totalUnits ??
    (selectedTier ? purchaseQuantity * packageQuantity : purchaseQuantity)
  const currentRange = isRangePricing
    ? (quantityRanges.find((range) => {
        const min = Number(range.minQuantity)
        const max =
          range.maxQuantity === null || range.maxQuantity === undefined
            ? null
            : Number(range.maxQuantity)
        return purchaseUnits >= min && (max === null || purchaseUnits <= max)
      }) ?? null)
    : null

  const breakdownParts: string[] = []
  if (computed && selectedTier) {
    if (computed.packageCount > 0) {
      breakdownParts.push(
        `${computed.packageCount} ${
          computed.packageCount > 1 ? 'pacotes' : 'pacote'
        } de ${packageQuantity} un`,
      )
    }
    if (computed.looseQuantity > 0) {
      breakdownParts.push(
        `${computed.looseQuantity} un ${
          computed.looseQuantity > 1 ? 'avulsas' : 'avulsa'
        }`,
      )
    }
  }
  const breakdown = breakdownParts.join(' + ')

  const selectTier = (tier: ProductPriceTier | null) => {
    setSelectedTierId(tier?.id ?? null)
    // A quantidade acompanha o pacote: 1 un → 1, pacote de 14 → 14.
    // O cliente só aumenta depois, se quiser.
    setQuantity(tier ? Number(tier.quantity) : 1)
  }

  const selectRange = (range: ProductQuantityRange) => {
    const minItems = Math.max(
      1,
      Math.ceil(Number(range.minQuantity) / unitsPerItem),
    )
    setQuantity(minItems)
  }

  const handleAdd = () => {
    if (packagesOnly && !selectedTier) return
    setStoreId(store.id)
    addItem(buildCartItemPayload(product, selectedTier, purchaseQuantity))
  }

  const handleShare = () => {
    void shareProduct({
      title: product.name,
      text: `${product.name} — R$ ${formatMoney(totalPrice)}`,
      url: productShareUrl(product.id),
    })
  }

  const handleCustomize = () => {
    if (packagesOnly && !selectedTier) return
    setStoreId(store.id)
    const cartItemId = addItem(
      buildCartItemPayload(product, selectedTier, purchaseQuantity),
    )
    navigate(`/customizar?cartItemId=${cartItemId}&productId=${product.id}`)
  }

  return (
    <div className="pt-16 min-h-screen bg-surface-alt pb-20">
      <div className="mx-4 md:mx-12 py-8 md:py-12 space-y-4">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground px-1">
          <Link
            to="/produtos"
            className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} />
            Catálogo
          </Link>
          <span aria-hidden>/</span>
          <span className="text-foreground truncate">{product.name}</span>
        </nav>

        <div className="bg-background rounded-lg p-5 md:p-8">
          <div className="grid grid-cols-1 gap-8 items-start lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10">
            <div className="w-full max-w-[380px] mx-auto lg:mx-0 space-y-3">
              <Carousel
                setApi={setCarouselApi}
                opts={{ loop: images.length > 1, align: 'start' }}
                className="w-full"
              >
                <CarouselContent className="ml-0">
                  {images.length > 0 ? (
                    images.map((url, index) => (
                      <CarouselItem key={`${url}-${index}`} className="pl-0">
                        <div className="aspect-square rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                          {brokenImages.has(index) ? (
                            <Camera
                              size={44}
                              strokeWidth={1.5}
                              className="text-primary"
                            />
                          ) : (
                            <img
                              src={url}
                              alt={`${product.name} — imagem ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={() => markImageBroken(index)}
                            />
                          )}
                        </div>
                      </CarouselItem>
                    ))
                  ) : (
                    <CarouselItem className="pl-0">
                      <div className="aspect-square rounded-lg bg-muted flex items-center justify-center">
                        <Camera
                          size={44}
                          strokeWidth={1.5}
                          className="text-primary"
                        />
                      </div>
                    </CarouselItem>
                  )}
                </CarouselContent>
                {images.length > 1 ? (
                  <>
                    <CarouselPrevious className="left-2 top-1/2 h-8 w-8 border border-border/60 bg-background/80 backdrop-blur hover:bg-background" />
                    <CarouselNext className="right-2 top-1/2 h-8 w-8 border border-border/60 bg-background/80 backdrop-blur hover:bg-background" />
                  </>
                ) : null}
              </Carousel>
              {images.length > 1 ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((url, index) => (
                    <button
                      key={`${url}-${index}`}
                      type="button"
                      onClick={() => carouselApi?.scrollTo(index)}
                      className={cn(
                        'shrink-0 w-14 h-14 rounded-md overflow-hidden border-2 transition-colors',
                        index === activeImage
                          ? 'border-primary'
                          : 'border-transparent opacity-70 hover:opacity-100',
                      )}
                    >
                      <img
                        src={url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-w-0 w-full space-y-5">
              <div className="space-y-2">
                <p className="text-label text-muted-foreground uppercase tracking-wider">
                  {productTypeLabel(product.productType?.name)}
                </p>
                <h1 className="text-section-title text-foreground leading-snug">
                  {product.name}
                </h1>
              </div>

              {descriptionHtml ? (
                <section className="space-y-2">
                  <h2 className="text-card-title text-foreground">Descrição</h2>
                  <div
                    className="prose-product text-body text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                  />
                </section>
              ) : null}

              {attributes.length > 0 ? (
                <section className="space-y-2">
                  <h2 className="text-card-title text-foreground">Detalhes</h2>
                  <dl className="divide-y divide-border/60 border-y border-border/60">
                    {attributes.map((row, index) => (
                      <div
                        key={`${row.fieldId ?? row.label}-${index}`}
                        className={cn(
                          'flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-8 py-3',
                          row.highlight &&
                            'my-5 rounded-lg border border-primary/30 bg-primary/5 px-3',
                        )}
                      >
                        <dt className={cn("sm:w-40 shrink-0 text-sm font-medium text-foreground", row.highlight && "text-lg")}>
                          {row.label}                          
                        </dt>
                        <dd
                          className={cn(
                            'text-sm',
                            row.highlight
                              ? 'font-medium text-lg text-primary'
                              : 'text-muted-foreground',
                          )}
                        >
                          <ProductAttributeValueDisplay attribute={row} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ) : null}

              <div className="rounded-lg bg-muted/70 px-4 py-3 space-y-2">
                {hasOffer ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {Number(product.offer?.discountPercent ?? 0).toLocaleString(
                        'pt-BR',
                        { maximumFractionDigits: 2 },
                      )}
                      % OFF
                    </span>
                    <span className="text-sm text-muted-foreground line-through">
                      R$ {formatMoney(rawTotal)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {product.offer?.name}
                    </span>
                  </div>
                ) : null}
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <p className="text-2xl md:text-3xl font-semibold text-primary tracking-tight">
                    R$ {formatMoney(totalPrice)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isRangePricing ? (
                      <>
                        {unitsPerItem > 1
                          ? `${purchaseQuantity} ${
                              purchaseQuantity > 1 ? 'itens' : 'item'
                            } · `
                          : ''}
                        {purchaseUnits} un · R${' '}
                        {formatMoney(rangeUnitPrice)}/un
                      </>
                    ) : (
                      <>
                        {selectedTier
                          ? breakdown
                            ? `${breakdown} · `
                            : ''
                          : purchaseQuantity > 1
                            ? `${purchaseQuantity} un · `
                            : ''}
                        R$ {formatMoney(unitPriceLabel)}/un
                      </>
                    )}
                  </p>
                </div>
              </div>

              {hasTiers && pricingMode === 'packages' ? (
                <section className="space-y-2">
                  <h2 className="text-card-title text-foreground">
                    Pacotes promocionais
                  </h2>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {hasUnitPrice ? (
                    <button
                      type="button"
                      onClick={() => selectTier(null)}
                      className={cn(
                        'rounded-lg border p-3 text-left transition-colors',
                        effectiveTierId === null
                          ? 'border-primary bg-primary/5'
                          : 'border-border/60 bg-card hover:border-primary/40',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">Unidade</span>
                        <span className="text-sm font-semibold text-primary">
                          R${' '}
                          {formatMoney(
                            applyDiscountPercent(baseValue, discountPercent),
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        1 un · R${' '}
                        {formatMoney(
                          applyDiscountPercent(baseValue, discountPercent),
                        )}
                        /un
                      </p>
                    </button>
                    ) : null}

                    {tiers.map((tier) => {
                      const tierPrice = applyDiscountPercent(
                        tier.totalPrice,
                        discountPercent,
                      )
                      const tierQuantity = Number(tier.quantity)
                      const fullPrice = baseValue * tierQuantity
                      const saving = fullPrice
                        ? Math.max(
                            0,
                            Math.round(
                              (1 - Number(tier.totalPrice) / fullPrice) * 100,
                            ),
                          )
                        : 0
                      const active = effectiveTierId === tier.id

                      return (
                        <button
                          key={tier.id ?? tierQuantity}
                          type="button"
                          onClick={() => selectTier(tier)}
                          className={cn(
                            'rounded-lg border p-3 text-left transition-colors',
                            active
                              ? 'border-primary bg-primary/5'
                              : 'border-border/60 bg-card hover:border-primary/40',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">
                              {packageLabel(tier)}
                            </span>
                            <span className="text-sm font-semibold text-primary">
                              R$ {formatMoney(tierPrice)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {tierQuantity} un · R${' '}
                            {formatMoney(tierPrice / tierQuantity)}/un
                          </p>
                          {saving > 0 ? (
                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              {saving}% de economia
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {packagesOnly
                      ? 'Produto vendido somente em pacotes: a quantidade é sempre múltipla do pacote escolhido.'
                      : 'O preço do pacote é fechado. Se a quantidade não fechar um pacote, as unidades restantes são cobradas pelo preço avulso.'}
                  </p>
                </section>
              ) : null}

              {isRangePricing ? (
                <section className="space-y-2">
                  <h2 className="text-card-title text-foreground">
                    Preço por quantidade
                  </h2>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {quantityRanges.map((range) => {
                      const active = currentRange === range
                      const rangePrice = applyDiscountPercent(
                        Number(range.unitPrice),
                        discountPercent,
                      )

                      return (
                        <button
                          key={range.id ?? range.minQuantity}
                          type="button"
                          onClick={() => selectRange(range)}
                          className={cn(
                            'rounded-lg border p-3 text-left transition-colors',
                            active
                              ? 'border-primary bg-primary/5'
                              : 'border-border/60 bg-card hover:border-primary/40',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">
                              {quantityRangeLabel(range)}
                            </span>
                            <span className="text-sm font-semibold text-primary">
                              R$ {formatMoney(rangePrice)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            por unidade
                          </p>
                        </button>
                      )
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    O preço por unidade é aplicado automaticamente conforme a
                    quantidade total.
                    {unitsPerItem > 1
                      ? ` Cada item contém ${unitsPerItem} unidades.`
                      : ''}
                  </p>
                </section>
              ) : null}

              <div className="flex gap-3 items-start">
                <Truck
                  size={20}
                  strokeWidth={1.75}
                  className="text-primary shrink-0 mt-0.5"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm text-muted-foreground">
                    Enviado de{' '}
                    <span className="font-medium text-foreground">
                      {storeLocation}
                    </span>
                  </p>
                  {product.freight ? (
                    <p className="text-sm font-medium text-green-600 dark:text-green-400">
                      Frete grátis
                    </p>
                  ) : store.settings?.shipping?.quoteOnDemand ? (
                    <p className="text-sm text-muted-foreground">
                      Frete a combinar com a loja
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border border-border/60 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">
                    {unitsPerItem > 1 ? 'Itens' : 'Unidades'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total: R$ {formatMoney(totalPrice)} · {purchaseQuantity}{' '}
                    {unitsPerItem > 1 ? 'itens' : 'un'}
                    {unitsPerItem > 1
                      ? ` (${purchaseUnits} un · ${unitsPerItem} un por item)`
                      : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    disabled={purchaseQuantity <= minQuantity}
                    onClick={() =>
                      setQuantity(
                        Math.max(minQuantity, purchaseQuantity - qtyStep),
                      )
                    }
                  >
                    <Minus size={14} />
                  </Button>
                  <span className="w-10 text-center text-sm font-semibold">
                    {purchaseQuantity}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => setQuantity(purchaseQuantity + qtyStep)}
                  >
                    <Plus size={14} />
                  </Button>
                </div>
              </div>

              {isCustomizable ? (
                <p className="text-xs text-muted-foreground">
                  Você poderá enviar {purchaseUnits}{' '}
                  {purchaseUnits > 1 ? 'fotos' : 'foto'} (
                  {unitsPerItem > 1
                    ? `1 por unidade, ${unitsPerItem} un por item`
                    : '1 por unidade'}
                  ).
                </p>
              ) : null}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  size="lg"
                  variant="outline"
                  onClick={handleShare}
                  className="w-full sm:w-auto h-11 sm:h-10 text-[15px] sm:text-[14px] rounded-full"
                >
                  <Share2 size={16} className="mr-2" />
                  Compartilhar
                </Button>
                {isCustomizable ? (
                  <>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={handleAdd}
                      className="w-full sm:flex-1 h-11 sm:h-10 text-[15px] sm:text-[14px] rounded-full border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      Adicionar ao carrinho
                    </Button>
                    <Button
                      size="lg"
                      onClick={handleCustomize}
                      className="w-full sm:flex-1 h-11 sm:h-10 text-[15px] sm:text-[14px] rounded-full"
                    >
                      Personalizar aqui
                    </Button>
                  </>
                ) : (
                  <Button
                    size="lg"
                    onClick={handleAdd}
                    className="w-full sm:max-w-xs h-11 sm:h-10 text-[15px] sm:text-[14px] rounded-full"
                  >
                    Adicionar ao carrinho
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
