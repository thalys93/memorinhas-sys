import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '@/components/product-card';
import { usePublicProducts } from '@/hooks/queries';
import { resolveStorageUrl } from '@/lib/storage-upload';
import { useCartStore } from '@/store/use-cart-store';
import { quickAddPricing } from '@/lib/product-pricing';
import type { Product, Store } from '@/types/api';

interface ProductsProps {
  store: Store;
}

export const LandingProducts = ({ store }: ProductsProps) => {
  const { data } = usePublicProducts({ page: 1, limit: 50 });
  const products = useMemo(() => {
    const all = data?.items ?? [];
    const shuffled = [...all];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 4);
  }, [data?.items]);
  const regions = store.settings?.shipping?.regions ?? '';
  const addItem = useCartStore((s) => s.addItem);
  const setStoreId = useCartStore((s) => s.setStoreId);

  if (products.length === 0) return null;

  const handleAdd = (product: Product) => {
    setStoreId(store.id);
    const pricing = quickAddPricing(product);
    addItem({
      productId: product.id,
      name: product.name,
      value: pricing.value,
      originalValue: pricing.originalValue,
      offerName: product.offer?.name ?? null,
      discountPercent: product.offer?.discountPercent ?? null,
      pricing: pricing.pricing,
      quantity: pricing.quantity,
      priceTierId: pricing.priceTierId,
      packageQuantity: pricing.packageQuantity,
      packageLabel: pricing.packageLabel,
      freight: product.freight,
      isCustomizable: Boolean(product.productType?.isCustomizable),
      imageUrl: resolveStorageUrl(product.product_imgs?.[0]),
    });
  };

  return (
    <section id="produtos" className="section-pad bg-surface-alt">
      <div className="viewport-content">
        <div className="text-center mb-16">
          <p className="text-label text-primary uppercase tracking-widest mb-4">
            Nossas opções
          </p>
          <h2 className="text-section-title text-foreground mb-4">
            Escolha o tamanho da sua saudade
          </h2>
          <p className="text-body text-muted-foreground max-w-xl mx-auto">
            Kits e ímãs avulsos para personalizar com as fotos que importam.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const cardPricing = quickAddPricing(product)

            return (
              <ProductCard
                key={product.id}
                name={product.name}
                typeName={product.productType?.name ?? ''}
                price={cardPricing.displayValue ?? cardPricing.value}
                originalPrice={
                  cardPricing.displayOriginalValue ??
                  cardPricing.originalValue
                }
                offerName={product.offer?.name}
                discountPercent={product.offer?.discountPercent}
                imageUrl={resolveStorageUrl(product.product_imgs?.[0])}
                freight={product.freight}
                to={`/produtos/${product.id}`}
                onAdd={() => handleAdd(product)}
              />
            )
          })}
        </div>

        <div className="text-center mt-10">
          <Link
            to="/produtos"
            className="inline-flex items-center justify-center h-9 px-4 text-[14px] rounded-full border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-all"
          >
            Ver catálogo completo
          </Link>
        </div>

        <p className="text-center mt-12 text-muted-foreground text-body">
          Entregamos com carinho em:{' '}
          {regions || 'Canoas e Região Metropolitana'}.
        </p>
      </div>
    </section>
  );
};
