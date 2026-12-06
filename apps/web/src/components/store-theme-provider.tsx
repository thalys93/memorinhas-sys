import { useEffect } from 'react'
import { DEFAULT_STORE_PRIMARY, applyStorePrimaryColor } from '@/lib/theme-color'

export function StoreThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyStorePrimaryColor(DEFAULT_STORE_PRIMARY)
  }, [])

  return children
}
