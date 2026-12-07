import { Camera, Share2 } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { productTypeLabel } from '@/lib/product-utils';
import { productShareUrl, shareProduct } from '@/lib/share';

interface ProductCardProps {
  name: string;
  typeName: string;
  price: number;
  originalPrice?: number;
  offerName?: string | null;
  discountPercent?: number | null;
  imageUrl?: string;
  freight?: boolean;
  to?: string;
  shareId?: string;
  onAdd?: () => void;
}

function ProductCard({
  name,
  typeName,
  price,
  originalPrice,
  offerName,
  discountPercent,
  imageUrl,
  freight,
  to,
  shareId,
  onAdd,
}: ProductCardProps) {
  const hasOffer =
    originalPrice !== undefined &&
    offerName !== undefined &&
    Number.isFinite(originalPrice) &&
    originalPrice > price;
  const [imageBroken, setImageBroken] = useState(false);
  const showImage = !!imageUrl && !imageBroken;

  const media = (
    <div className="w-full aspect-square rounded-lg overflow-hidden mb-6 bg-muted flex items-center justify-center">
      {showImage ? (
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0,0,0.5,1)] group-hover:scale-105"
          onError={() => setImageBroken(true)}
        />
      ) : (
        <Camera
          size={40}
          strokeWidth={1.5}
          className="text-primary transition-transform duration-300 group-hover:scale-110"
        />
      )}
    </div>
  );

  const title = <h4 className="text-card-title text-foreground mb-2">{name}</h4>;

  return (
    <div className="group bg-card border border-border/60 p-8 rounded-lg tile-hover flex flex-col items-center text-center">
      {to ? (
        <Link to={to} className="w-full block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
          {media}
          {title}
        </Link>
      ) : (
        <>
          {media}
          {title}
        </>
      )}
      <p className="text-muted-foreground text-label font-normal mb-2 uppercase tracking-wider">
        {productTypeLabel(typeName)}
      </p>
      {freight ? (
        <p className="text-xs text-green-600 dark:text-green-400 mb-4">Frete grátis</p>
      ) : (
        <div className="mb-4" />
      )}
      <div className="mt-auto w-full">
        {hasOffer ? (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {discountPercent != null
                ? `${Number(discountPercent).toLocaleString('pt-BR', {
                    maximumFractionDigits: 2,
                  })}% OFF`
                : 'Oferta'}{' '}
              · {offerName}
            </p>
            <span className="text-sm text-muted-foreground line-through">
              R$ {originalPrice!.toFixed(2).replace('.', ',')}
            </span>
          </div>
        ) : null}
        <span className="block text-card-title text-primary">
          R$ {price.toFixed(2).replace('.', ',')}
        </span>
        {shareId ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void shareProduct({
                title: name,
                text: `${name} — R$ ${price.toFixed(2).replace('.', ',')}`,
                url: productShareUrl(shareId),
              });
            }}
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <Share2 size={13} />
            Compartilhar
          </button>
        ) : null}
        {onAdd ? (
          <Button
            variant="outline"
            onClick={onAdd}
            className="w-full mt-6 border-primary text-primary hover:bg-primary hover:text-primary-foreground"
          >
            Adicionar
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export default ProductCard;
