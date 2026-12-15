import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Mail,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { Shimmer } from '@shimmer-from-structure/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  useEmailTemplate,
  useEmailTemplatePreview,
  useMe,
  useResetEmailTemplate,
  useSendTestEmail,
  useUpdateEmailTemplate,
} from '@/hooks/queries';
import { toast } from '@/lib/toast';
import { MessagingTabs } from './MessagingTabs';
import { EmailBodyEditor } from './EmailBodyEditor';

type FormState = {
  subject: string;
  body: string;
  active: boolean;
};

type PreviewDraft = {
  subject: string;
  body: string;
};

const emptyForm: FormState = { subject: '', body: '', active: true };

export function EmailTemplateEditorPage() {
  const { key = '' } = useParams<{ key: string }>();
  const [searchParams] = useSearchParams();
  const { data: template, isLoading, isError } = useEmailTemplate(key);
  const { data: me } = useMe();
  const updateTemplate = useUpdateEmailTemplate();
  const resetTemplate = useResetEmailTemplate();
  const sendTestEmail = useSendTestEmail();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<PreviewDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const testAutoOpened = useRef(false);
  const testPrefilled = useRef(false);

  useEffect(() => {
    if (!template || hydratedKey === template.key) return;
    setHydratedKey(template.key);
    setForm({
      subject: template.subject,
      body: template.body,
      active: template.active,
    });
    setDraft({ subject: template.subject, body: template.body });
  }, [template, hydratedKey]);

  useEffect(() => {
    if (hydratedKey !== key) return;
    const timer = setTimeout(() => {
      setDraft({ subject: form.subject, body: form.body });
    }, 500);
    return () => clearTimeout(timer);
  }, [form.subject, form.body, hydratedKey, key]);

  useEffect(() => {
    if (testAutoOpened.current) return;
    if (searchParams.get('teste') !== '1') return;
    testAutoOpened.current = true;
    setTestOpen(true);
  }, [searchParams]);

  useEffect(() => {
    if (!testOpen) {
      testPrefilled.current = false;
      return;
    }
    if (testPrefilled.current) return;
    if (me?.email) {
      setTestEmail(me.email);
      testPrefilled.current = true;
    }
  }, [testOpen, me?.email]);

  const preview = useEmailTemplatePreview(
    key,
    { subject: draft?.subject, body: draft?.body },
    Boolean(key) && Boolean(draft) && hydratedKey === key,
  );

  const handleSave = async () => {
    if (!key) return;

    if (!form.subject.trim()) {
      toast('Informe o assunto do email');
      return;
    }

    if (!form.body.trim()) {
      toast('Informe o corpo do email');
      return;
    }

    setSaving(true);
    try {
      await updateTemplate.mutateAsync({
        key,
        payload: {
          subject: form.subject.trim(),
          body: form.body,
          active: form.active,
        },
      });
      setDraft({ subject: form.subject, body: form.body });
      toast('Template atualizado');
    } catch {
      toast('Não foi possível salvar o template');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      const updated = await resetTemplate.mutateAsync(key);
      setForm({
        subject: updated.subject,
        body: updated.body,
        active: updated.active,
      });
      setDraft({ subject: updated.subject, body: updated.body });
      setConfirmReset(false);
      toast('Template restaurado para o padrão');
    } catch {
      toast('Não foi possível restaurar o template');
    }
  };

  const handleSendTest = async () => {
    if (!testEmail.trim()) {
      toast('Informe o email de destino');
      return;
    }

    try {
      const result = await sendTestEmail.mutateAsync({
        key,
        payload: { to: testEmail.trim() },
      });

      if (result.skipped) {
        toast('Template desativado — envio ignorado');
      } else if (result.previewUrl) {
        toast('Email de teste enviado (preview do Ethereal aberto)');
        window.open(result.previewUrl, '_blank', 'noopener');
      } else {
        toast('Email de teste enviado');
      }

      setTestOpen(false);
    } catch {
      toast('Não foi possível enviar o email de teste');
    }
  };

  if (!isLoading && !template) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground text-sm">
          {isError
            ? 'Não foi possível carregar este template. Verifique se a API em uso já tem o módulo de mensageria.'
            : 'Template não encontrado.'}
        </p>
        <Link
          to="/admin/mensageria"
          className="text-primary text-sm underline"
        >
          Voltar para a mensageria
        </Link>
      </div>
    );
  }

  const variables = template?.variables ?? [];

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-6">
        <div className="space-y-3">
          <Link
            to="/admin/mensageria"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} /> Mensageria
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-section-title mb-1">
                {template?.name ?? 'Template'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <code className="text-xs bg-muted px-2 py-0.5 rounded">
                  {key}
                </code>
                <span>{template?.description}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => setConfirmReset(true)}
                disabled={saving || resetTemplate.isPending}
              >
                <RotateCcw size={16} className="mr-2" /> Restaurar padrão
              </Button>
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => setTestOpen(true)}
                disabled={saving}
              >
                <Send size={16} className="mr-2" /> Enviar teste
              </Button>
              <Button
                className="rounded-xl"
                onClick={handleSave}
                isLoading={saving}
                disabled={saving}
              >
                {saving ? (
                  'Salvando...'
                ) : (
                  <>
                    <Save size={16} className="mr-2" /> Salvar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <MessagingTabs />

        <div className="grid gap-6 xl:grid-cols-2">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-lg">Conteúdo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between gap-4 rounded-xl border p-4">
                <div>
                  <p className="text-sm font-medium">Template ativo</p>
                  <p className="text-xs text-muted-foreground">
                    Quando desativado, os envios são ignorados e registrados no
                    histórico.
                  </p>
                </div>
                <Switch
                  checked={form.active}
                  onCheckedChange={(active) =>
                    setForm((current) => ({ ...current, active }))
                  }
                  disabled={saving}
                />
              </div>

              {!form.active ? (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <p className="text-xs">
                    Este template está desativado. Nenhum email será enviado
                    até que ele seja reativado.
                  </p>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label>Assunto</Label>
                <Input
                  value={form.subject}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      subject: event.target.value,
                    }))
                  }
                  placeholder="Pedido confirmado #{{orderId}} — {{storeName}}"
                  className="rounded mt-2"
                  icon={<Mail size={16} />}
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground">
                  Aceita variáveis, como <code>{'{{orderId}}'}</code>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Conteúdo do email</Label>
                  <span className="text-xs text-muted-foreground">
                    {form.body.length.toLocaleString('pt-BR')} caracteres
                  </span>
                </div>
                <EmailBodyEditor
                  value={form.body}
                  onChange={(body) =>
                    setForm((current) => ({ ...current, body }))
                  }
                  variables={variables}
                  disabled={saving}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl xl:sticky xl:top-6 xl:self-start">
            <CardHeader>
              <CardTitle className="text-lg">Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Assunto
                </p>
                <p className="text-sm font-medium break-words">
                  {preview.data?.subject ?? form.subject ?? '—'}
                </p>
              </div>
              {preview.isError ? (
                <p className="text-xs text-destructive">
                  Não foi possível gerar o preview.
                </p>
              ) : null}
              <iframe
                title="Preview do email"
                className="w-full h-[560px] rounded-xl border bg-white"
                sandbox=""
                srcDoc={preview.data?.html ?? ''}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {testOpen ? (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md p-6 rounded-2xl space-y-4">
            <h3 className="text-xl font-semibold tracking-tight">
              Enviar email de teste
            </h3>
            <p className="text-sm text-muted-foreground">
              O envio usa o conteúdo <strong>salvo</strong> do template com
              variáveis de exemplo. Salve antes de testar.
            </p>
            <div className="space-y-2">
              <Label>Destinatário</Label>
              <Input
                type="email"
                value={testEmail}
                onChange={(event) => setTestEmail(event.target.value)}
                placeholder="voce@exemplo.com"
                className="rounded mt-2"
                icon={<Mail size={16} />}
                disabled={sendTestEmail.isPending}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setTestOpen(false)}
                disabled={sendTestEmail.isPending}
                className="rounded-xl"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSendTest}
                className="rounded-xl"
                isLoading={sendTestEmail.isPending}
              >
                Enviar
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {confirmReset ? (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md p-6 rounded-2xl space-y-4">
            <h3 className="text-xl font-semibold tracking-tight">
              Restaurar template padrão
            </h3>
            <p className="text-sm text-muted-foreground">
              O assunto e o corpo voltarão ao conteúdo original do sistema.
              Alterações feitas no painel serão perdidas.
            </p>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setConfirmReset(false)}
                disabled={resetTemplate.isPending}
                className="rounded-xl"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleReset}
                className="rounded-xl"
                isLoading={resetTemplate.isPending}
              >
                Restaurar
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </Shimmer>
  );
}
