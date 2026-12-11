import { useEffect, useRef, useState } from 'react'
import { Bell, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  useNotificationsFeed,
  useMarkAllNotificationsRead,
} from '@/hooks/queries'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Shimmer } from '@shimmer-from-structure/react'
import type { NotificationFeedItem } from '@/types/api'

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function NotificationCard({
  notification,
  isNew,
}: {
  notification: NotificationFeedItem
  isNew: boolean
}) {
  return (
    <Card
      className={cn(
        'p-5 md:p-6 rounded-2xl transition-colors',
        isNew && 'border-primary/40 bg-primary/5',
      )}
    >
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
            isNew ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
          )}
        >
          <Bell size={18} />
        </div>
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="font-semibold text-foreground">{notification.title}</h2>
            {isNew ? <Badge variant="default">Nova</Badge> : null}
            <span className="text-xs text-muted-foreground sm:ml-auto">
              {formatDate(notification.createdAt)}
            </span>
          </div>
          <div
            className="prose-product text-body text-muted-foreground"
            dangerouslySetInnerHTML={{ __html: notification.body }}
          />
        </div>
      </div>
    </Card>
  )
}

export function NotificationsPage() {
  const { data, isLoading } = useNotificationsFeed({ refetchInterval: 60000 })
  const markAllRead = useMarkAllNotificationsRead()

  // Snapshot dos IDs não lidos na primeira carga: o destaque "Nova" permanece
  // durante a sessão mesmo após marcar tudo como lido.
  const [unreadSnapshot, setUnreadSnapshot] = useState<Set<string> | null>(null)
  const didInitRef = useRef(false)

  useEffect(() => {
    if (!data || didInitRef.current) return
    didInitRef.current = true
    const unreadIds = data.items.filter((i) => !i.read).map((i) => i.id)
    setUnreadSnapshot(new Set(unreadIds))
    if (unreadIds.length > 0) {
      markAllRead.mutate()
    }
  }, [data, markAllRead])

  const items = data?.items ?? []
  const hasUnread = (unreadSnapshot?.size ?? 0) > 0

  const isNew = (item: NotificationFeedItem) =>
    unreadSnapshot ? unreadSnapshot.has(item.id) : !item.read

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-8">
        <div>
          <h1 className="text-section-title mb-1">Novidades</h1>
          <p className="text-muted-foreground text-sm">
            Correções de bugs e melhorias feitas no sistema.
            {hasUnread ? ' Você tem novidades não lidas.' : ''}
          </p>
        </div>

        {items.length === 0 ? (
          <Card className="p-10 rounded-2xl text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground">
              <Sparkles size={22} />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-foreground">Tudo em dia</p>
              <p className="text-muted-foreground text-sm">
                Nenhuma novidade por aqui ainda. Avisaremos quando houver
                correções ou melhorias.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                isNew={isNew(notification)}
              />
            ))}
          </div>
        )}
      </div>
    </Shimmer>
  )
}
