import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { cartLineTotal, type CartPricing } from '@/lib/product-pricing';

export type CartCustomization = {
  imageUrls: string[];
};

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  value: number;
  originalValue?: number;
  offerName?: string | null;
  discountPercent?: number | null;
  quantity: number;
  freight: boolean;
  isCustomizable: boolean;
  priceTierId?: string | null;
  packageQuantity?: number;
  packageLabel?: string | null;
  pricing?: CartPricing | null;
  imageUrl?: string;
  customization?: CartCustomization;
};

type CartState = {
  storeId: string | null;
  items: CartItem[];
  isOpen: boolean;
  setStoreId: (storeId: string) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (
    item: Omit<CartItem, 'id' | 'quantity'> & { quantity?: number },
  ) => string;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  updateCustomization: (id: string, customization: CartCustomization) => void;
  clear: () => void;
  itemCount: () => number;
  subtotal: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      storeId: null,
      items: [],
      isOpen: false,
      setStoreId: (storeId) => {
        const current = get().storeId;
        if (current && current !== storeId) {
          set({ storeId, items: [] });
          return;
        }
        set({ storeId });
      },
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
      addItem: (item) => {
        const id = crypto.randomUUID();
        set((s) => ({
          items: [
            ...s.items,
            {
              ...item,
              id,
              quantity: item.quantity ?? 1,
            },
          ],
        }));
        return id;
      },
      removeItem: (id) =>
        set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      setQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeItem(id);
          return;
        }
        set((s) => ({
          items: s.items.map((i) => {
            if (i.id !== id) return i;

            const packageSize =
              i.pricing?.packageQuantity && i.pricing.packageQuantity > 1
                ? i.pricing.packageQuantity
                : null;

            // Sem preço avulso (baseUnitPrice = 0), a quantidade precisa
            // fechar pacotes inteiros — unidade solta custaria R$ 0.
            const packagesOnly =
              packageSize != null &&
              !(Number(i.pricing?.baseUnitPrice) > 0);

            const min = packageSize ?? 1;
            let next = Math.max(min, quantity);
            if (packagesOnly && packageSize) {
              next = Math.max(
                packageSize,
                Math.round(next / packageSize) * packageSize,
              );
            }

            return { ...i, quantity: next };
          }),
        }));
      },
      updateCustomization: (id, customization) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.id === id ? { ...i, customization } : i,
          ),
        })),
      clear: () => set({ items: [] }),
      itemCount: () =>
        get().items.reduce((sum, i) => {
          const pack =
            i.pricing?.packageQuantity && i.pricing.packageQuantity > 1
              ? i.pricing.packageQuantity
              : 0;
          // Pacote conta como 1 item; unidades avulsas contam individualmente.
          return (
            sum +
            (pack ? Math.floor(i.quantity / pack) + (i.quantity % pack) : i.quantity)
          );
        }, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + cartLineTotal(i), 0),
    }),
    {
      name: 'cart-storage',
      partialize: (s) => ({ storeId: s.storeId, items: s.items }),
    },
  ),
);
