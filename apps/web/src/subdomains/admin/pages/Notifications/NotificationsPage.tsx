import { useNavigate } from 'react-router-dom';
import { Bell, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  useNotifications,
  useUpdateNotification,
  useDeleteNotification,
} from '@/hooks/queries';
import { toast } from '@/lib/toast';
import type { NotificationEntity } from '@/types/api';
import { Shimmer } from '@shimmer-from-structure/react';

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useNotifications();
  const updateNotification = useUpdateNotification();
  const deleteNotification = useDeleteNotification();

  const handleToggleActive = async (notification: NotificationEntity) => {
    try {
      await updateNotification.mutateAsync({
        id: notification.id,
        payload: { active: !notification.active },
      });
      toast(notification.active ? 'Notificação desativada' : 'Notificação ativada');
    } catch {
      toast('Não foi possível atualizar a notificação');
    }
  };

  const handleDelete = async (notification: NotificationEntity) => {
    try {
      await deleteNotification.mutateAsync(notification.id);
      toast('Notificação removida');
    } catch {
      toast('Não foi possível remover a notificação');
    }
  };

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-section-title mb-1">Notificações</h1>
            <p className="text-muted-foreground text-sm">
              Avise os lojistas sobre correções de bugs e melhorias do sistema.
            </p>
          </div>
          <Button
            onClick={() => navigate('/admin/notificacoes/nova')}
            className="rounded-xl shrink-0"
          >
            <Plus size={16} className="mr-2" /> Nova notificação
          </Button>
        </div>

        <Card className="rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Título
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Data
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Status
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground text-right">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(data?.items ?? []).map((notification) => (
                <tr
                  key={notification.id}
                  className="hover:bg-muted/20 cursor-pointer"
                  onClick={() => navigate(`/admin/notificacoes/${notification.id}`)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 font-medium">
                      <Bell size={14} className="text-muted-foreground shrink-0" />
                      {notification.title}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {formatDate(notification.createdAt)}
                  </td>
                  <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                    <Switch
                      checked={notification.active}
                      onCheckedChange={() => handleToggleActive(notification)}
                      disabled={updateNotification.isPending}
                    />
                  </td>
                  <td
                    className="px-6 py-4 text-right space-x-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        navigate(`/admin/notificacoes/${notification.id}`)
                      }
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive"
                      disabled={deleteNotification.isPending}
                      onClick={() => handleDelete(notification)}
                      isLoading={deleteNotification.isPending}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
              {(data?.items ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nenhuma notificação cadastrada.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Card>
      </div>
    </Shimmer>
  );
}
