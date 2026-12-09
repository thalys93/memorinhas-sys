import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowUpDown, BadgePercent, ImageIcon, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { productTypeLabel } from '@/lib/product-utils'
import { resolveStorageUrl } from '@/lib/storage-upload'
import { cn } from '@/lib/utils'
import type { Product } from '@/types/api'

type ProductsDataTableProps = {
  products: Product[]
  onDelete: (product: Product) => void
  onToggleActive: (product: Product) => void
  deletingId?: string | null
  togglingId?: string | null
}

function OfferBadge({
  product,
  onView,
}: {
  product: Product
  onView: () => void
}) {
  if (!product.offer) return null

  return (
    <button
      type="button"
      onClick={onView}
      title={`Ver oferta: ${product.offer.name}`}
      className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 transition-colors hover:bg-emerald-500/25 dark:text-emerald-400"
    >
      <BadgePercent size={12} />
      {Number(product.offer.discountPercent).toLocaleString('pt-BR', {
        maximumFractionDigits: 2,
      })}
      % OFF
    </button>
  )
}

function ProductPrice({ product }: { product: Product }) {
  const hasOffer =
    Boolean(product.offer) &&
    product.discountedValue !== undefined &&
    product.value != null &&
    Number(product.discountedValue) < Number(product.value)
  const tierCount = product.priceTiers?.length ?? 0
  const rangeCount = product.quantityRanges?.length ?? 0

  return (
    <div className="flex flex-col">
      {hasOffer ? (
        <>
          <span className="text-xs text-muted-foreground line-through">
            {`R$ ${Number(product.value).toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
            })}`}
          </span>
          <span className="text-base font-medium text-emerald-600 dark:text-emerald-400">
            {`R$ ${Number(product.discountedValue).toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
            })}`}
          </span>
        </>
      ) : (
        <span className="text-base">
          {product.value == null
            ? '—'
            : `R$ ${Number(product.value).toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
              })}`}
        </span>
      )}
      {tierCount > 0 ? (
        <span className="text-xs text-muted-foreground">
          {tierCount}{' '}
          {tierCount > 1 ? 'pacotes promocionais' : 'pacote promocional'}
        </span>
      ) : rangeCount > 0 ? (
        <span className="text-xs text-muted-foreground">
          {rangeCount}{' '}
          {rangeCount > 1 ? 'faixas de preço' : 'faixa de preço'}
        </span>
      ) : null}
    </div>
  )
}

function ProductThumb({ urls }: { urls?: string[] }) {
  const src = resolveStorageUrl(urls?.[0])
  if (!src) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border bg-muted text-muted-foreground">
        <ImageIcon size={20} />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt=""
      className="h-12 w-12 shrink-0 rounded-sm border object-cover"
    />
  )
}

export function ProductsDataTable({ products, onDelete, onToggleActive, deletingId, togglingId }: ProductsDataTableProps) {
  const navigate = useNavigate()
  const [sorting, setSorting] = useState<SortingState>([])

  const columns = useMemo<ColumnDef<Product>[]>(
    () => [
      {
        id: 'product',
        accessorKey: 'name',
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 rounded-sm text-sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Produto
            <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-3 py-1">
            <ProductThumb urls={row.original.product_imgs} />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-medium leading-snug">
                  {row.original.name}
                </span>
                {!row.original.active ? (
                  <Badge variant="secondary">Inativo</Badge>
                ) : null}
                <OfferBadge
                  product={row.original}
                  onView={() =>
                    navigate(
                      `/lojista/ofertas?offer=${row.original.offer!.id}`,
                    )
                  }
                />
              </div>
              {row.original.offer ? (
                <p className="text-xs text-muted-foreground">
                  {row.original.offer.name}
                </p>
              ) : null}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'productType',
        sortingFn: (a, b) =>
          (a.original.productType?.name ?? '').localeCompare(
            b.original.productType?.name ?? '',
          ),
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 rounded-sm text-sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Tipo
            <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <span className="text-base">{productTypeLabel(row.original.productType?.name)}</span>
        ),
      },
      {
        accessorKey: 'value',
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 rounded-sm text-sm"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Preço
            <ArrowUpDown className="ml-2 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => <ProductPrice product={row.original} />,
      },
      {
        accessorKey: 'freight',
        header: 'Frete grátis',
        cell: ({ row }) => (
          <span className="text-base">{row.original.freight ? 'Sim' : 'Não'}</span>
        ),
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Switch
              checked={row.original.active}
              disabled={togglingId === row.original.id}
              onCheckedChange={() => onToggleActive(row.original)}
              aria-label={row.original.active ? 'Desativar produto' : 'Ativar produto'}
            />
            <span
              className={cn(
                'text-sm',
                row.original.active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {row.original.active ? 'Ativo' : 'Inativo'}
            </span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Ações</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {row.original.offer ? (
              <Button
                variant="ghost"
                size="icon"
                className="rounded-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                title={`Ver oferta: ${row.original.offer.name}`}
                onClick={() =>
                  navigate(`/lojista/ofertas?offer=${row.original.offer!.id}`)
                }
              >
                <BadgePercent size={16} />
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-sm"
              onClick={() => navigate(`/lojista/produtos/${row.original.id}`)}
            >
              <Pencil size={16} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-sm text-muted-foreground hover:text-destructive"
              disabled={deletingId === row.original.id}
              isLoading={deletingId === row.original.id}
              onClick={() => onDelete(row.original)}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        ),
      },
    ],
    [navigate, onDelete, onToggleActive, deletingId, togglingId],
  )

  const table = useReactTable({
    data: products,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {products.length ? (
          products.map((product) => (
            <div
              key={product.id}
              className={cn(
                'rounded-sm border bg-card p-4 flex gap-3',
                !product.active && 'opacity-60',
              )}
            >
              <ProductThumb urls={product.product_imgs} />
              <div className="grow min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-medium leading-snug truncate">
                    {product.name}
                  </p>
                  {!product.active ? (
                    <Badge variant="secondary" className="shrink-0">
                      Inativo
                    </Badge>
                  ) : null}
                  <OfferBadge
                    product={product}
                    onView={() =>
                      navigate(`/lojista/ofertas?offer=${product.offer!.id}`)
                    }
                  />
                </div>
                {product.offer ? (
                  <p className="text-xs text-muted-foreground">
                    {product.offer.name}
                  </p>
                ) : null}
                <p className="text-sm text-muted-foreground">
                  {productTypeLabel(product.productType?.name)}
                </p>
                <ProductPrice product={product} />
                <p className="text-xs text-muted-foreground">
                  Frete grátis: {product.freight ? 'Sim' : 'Não'}
                </p>
              </div>
              <div className="flex flex-col items-center gap-1 shrink-0">
                <Switch
                  checked={product.active}
                  disabled={togglingId === product.id}
                  onCheckedChange={() => onToggleActive(product)}
                  aria-label={product.active ? 'Desativar produto' : 'Ativar produto'}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-sm"
                  onClick={() => navigate(`/lojista/produtos/${product.id}`)}
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-sm text-muted-foreground hover:text-destructive"
                  disabled={deletingId === product.id}
                  isLoading={deletingId === product.id}
                  onClick={() => onDelete(product)}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-sm border bg-card p-8 text-center text-muted-foreground text-sm">
            Nenhum produto cadastrado.
          </div>
        )}
      </div>

      <div className="hidden md:block rounded-sm border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="rounded-none text-sm h-12 px-3">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(!row.original.active && 'opacity-60')}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="px-3 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  Nenhum produto cadastrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
