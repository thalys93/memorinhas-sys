import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bell, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { RichTextEditor } from '@/components/rich-text-editor';
import {
  useNotification,
  useCreateNotification,
  useUpdateNotification,
} from '@/hooks/queries';
import { toast } from '@/lib/toast';
import { Shimmer } from '@shimmer-from-structure/react';

type FormState = {
  title: string;
  body: string;
  active: boolean;
};

const emptyForm: FormState = { title: '', body: '', active: true };

export function NotificationFormPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();

  const { data: notification, isLoading } = useNotification(id ?? '', !isNew);
  const createNotification = useCreateNotification();
  const updateNotification = useUpdateNotification();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const hydratedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (isNew) {
      hydratedIdRef.current = null;
      setForm(emptyForm);
      return;
    }
    if (!notification || hydratedIdRef.current === id) return;
    hydratedIdRef.current = id;
    setForm({
      title: notification.title,
      body: notification.body,
      active: notification.active,
    });
  }, [id, isNew, notification]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast('Informe o título da notificação');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body,
        active: form.active,
      };
      if (isNew) {
        await createNotification.mutateAsync(payload);
        toast('Notificação criada');
      } else if (id) {
        await updateNotification.mutateAsync({ id, payload });
        toast('Notificação atualizada');
      }
      navigate('/admin/notificacoes', { replace: true });
    } catch {
      toast('Não foi possível salvar a notificação');
    } finally {
      setSaving(false);
    }
  };

  if (!isNew && !isLoading && !notification) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">Notificação não encontrada.</p>
        <Link
          to="/admin/notificacoes"
          className="text-primary text-sm underline"
        >
          Voltar para notificações
        </Link>
      </div>
    );
  }

  return (
    <Shimmer loading={!isNew && isLoading}>
      <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="space-y-2">
          <Link
            to="/admin/notificacoes"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} /> Notificações
          </Link>
          <h1 className="text-section-title text-foreground">
            {isNew ? 'Nova notificação' : 'Editar notificação'}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isNew
              ? 'Avise os lojistas sobre correções de bugs e melhorias do sistema.'
              : 'Atualize o conteúdo da notificação.'}
          </p>
        </div>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-lg">Conteúdo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Título</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Correção no cálculo de frete"
                className="rounded mt-2"
                icon={<Bell size={16} />}
                disabled={saving}
              />
            </div>

            <div className="space-y-2">
              <Label>Mensagem</Label>
              <RichTextEditor
                value={form.body}
                onChange={(body) => setForm((f) => ({ ...f, body }))}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                Use os botões de título para organizar seções da mensagem.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={form.active}
                onCheckedChange={(active) => setForm({ ...form, active })}
                disabled={saving}
              />
              <Label className="cursor-pointer">
                Ativa (visível para os lojistas)
              </Label>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2 justify-end">
          <Button
            variant="outline"
            onClick={() => navigate('/admin/notificacoes')}
            className="rounded-xl"
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            className="rounded-xl"
            disabled={saving || !form.title.trim()}
            isLoading={saving}
          >
            {saving ? 'Salvando...' : (
              <>
                <Save size={16} className="mr-2" /> Salvar
              </>
            )}
          </Button>
        </div>
      </div>
    </Shimmer>
  );
}
