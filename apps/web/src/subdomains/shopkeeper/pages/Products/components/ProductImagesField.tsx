import { useEffect, useRef, useState } from 'react'
import { Plus, Upload, X } from 'lucide-react'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel'
import { resolveStorageUrl } from '@/lib/storage-upload'
import {
  AUTH_UPLOAD_LIMIT_LABEL,
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_FORMATS_LABEL,
} from '@/constants/upload'
import { cn } from '@/lib/utils'

type ProductImagesFieldProps = {
  images: string[]
  pendingPreviews: string[]
  disabled?: boolean
  onAddFiles: (files: FileList | null) => void
  onRemoveImage: (index: number) => void
  onRemovePending: (index: number) => void
}

export function ProductImagesField({
  images,
  pendingPreviews,
  disabled,
  onAddFiles,
  onRemoveImage,
  onRemovePending,
}: ProductImagesFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [carouselApi, setCarouselApi] = useState<CarouselApi>()
  const [activeIndex, setActiveIndex] = useState(0)
  const [dragOver, setDragOver] = useState(false)

  const slides: {
    src: string
    key: string
    onRemove: () => void
    pending?: boolean
  }[] = [
    ...images.map((url, i) => ({
      src: resolveStorageUrl(url),
      key: `img-${url}-${i}`,
      onRemove: () => onRemoveImage(i),
    })),
    ...pendingPreviews.map((url, i) => ({
      src: resolveStorageUrl(url),
      key: `pending-${url}-${i}`,
      onRemove: () => onRemovePending(i),
      pending: true,
    })),
  ]

  const total = slides.length

  useEffect(() => {
    if (!carouselApi) return
    const syncIndex = () => setActiveIndex(carouselApi.selectedScrollSnap())
    syncIndex()
    carouselApi.on('select', syncIndex)
    carouselApi.on('reInit', syncIndex)
    return () => {
      carouselApi.off('select', syncIndex)
      carouselApi.off('reInit', syncIndex)
    }
  }, [carouselApi])

  const openPicker = () => {
    if (!disabled) inputRef.current?.click()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (disabled) return
    onAddFiles(e.dataTransfer.files)
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          'relative rounded-xl overflow-hidden border border-border/60 bg-muted',
          dragOver && 'ring-2 ring-primary ring-inset',
        )}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {total === 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={openPicker}
            className={cn(
              'w-full aspect-square flex flex-col items-center justify-center gap-2 text-muted-foreground transition-colors',
              'hover:text-primary hover:bg-primary/5',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              dragOver && 'bg-primary/10 text-primary',
              disabled && 'opacity-50 cursor-not-allowed',
            )}
          >
            <Upload size={28} strokeWidth={1.5} />
            <span className="text-sm font-medium">Adicionar imagens</span>
            <span className="text-xs">Clique ou arraste imagens para cá</span>
            <span className="text-[11px] text-muted-foreground/80 px-4">
              {IMAGE_UPLOAD_FORMATS_LABEL} · {AUTH_UPLOAD_LIMIT_LABEL}
            </span>
          </button>
        ) : (
          <>
            <Carousel
              setApi={setCarouselApi}
              opts={{ loop: false, align: 'start' }}
              className="w-full"
            >
              <CarouselContent className="ml-0">
                {slides.map((slide) => (
                  <CarouselItem key={slide.key} className="pl-0">
                    <div className="relative w-full aspect-square">
                      <img
                        src={slide.src}
                        alt=""
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                      {slide.pending ? (
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-background/90 text-xs text-muted-foreground">
                          Enviando
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={slide.onRemove}
                        aria-label="Remover imagem"
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-background/90 text-muted-foreground hover:text-destructive shadow-sm"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </CarouselItem>
                ))}

                <CarouselItem className="pl-0">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={openPicker}
                    className={cn(
                      'w-full aspect-square flex flex-col items-center justify-center gap-2 border-l border-dashed border-border text-muted-foreground transition-colors',
                      'hover:text-primary hover:bg-primary/5',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                      disabled && 'opacity-50 cursor-not-allowed',
                    )}
                  >
                    <Plus size={28} strokeWidth={1.5} />
                    <span className="text-sm font-medium">Adicionar</span>
                  </button>
                </CarouselItem>
              </CarouselContent>

              {total > 0 ? (
                <>
                  <CarouselPrevious className="left-2 top-1/2 h-8 w-8 border border-border/60 bg-background/80 backdrop-blur hover:bg-background" />
                  <CarouselNext className="right-2 top-1/2 h-8 w-8 border border-border/60 bg-background/80 backdrop-blur hover:bg-background" />
                </>
              ) : null}
            </Carousel>

            {total > 1 ? (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {slides.map((slide, i) => (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={() => carouselApi?.scrollTo(i)}
                    aria-label={`Imagem ${i + 1}`}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      i === activeIndex
                        ? 'w-5 bg-background'
                        : 'w-1.5 bg-background/60 hover:bg-background/80',
                    )}
                  />
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      {dragOver ? (
        <div className="rounded-xl border-2 border-dashed border-primary bg-primary/10 px-4 py-6 text-center text-sm text-primary">
          Solte as imagens aqui
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Clique em Adicionar ou arraste imagens para cá.{' '}
          {IMAGE_UPLOAD_FORMATS_LABEL} · {AUTH_UPLOAD_LIMIT_LABEL}.
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD_ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          onAddFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}
