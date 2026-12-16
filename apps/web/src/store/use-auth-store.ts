import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { clearShopkeeperSitePreview } from '@/lib/shopkeeper-preview'

interface AuthUser {
  id: string
  email: string
  roles: string[]
  name?: string
  mustChangePassword?: boolean
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  setSession: (token: string, user: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      logout: () => {
        set({ token: null, user: null })
        localStorage.removeItem('auth-storage')
        clearShopkeeperSitePreview()
      },
    }),
    {
      name: 'auth-storage',
      // Só token/usuário são persistidos; descarta chaves legadas como `activeStoreId`.
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
)
