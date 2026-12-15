import { useNavigate } from 'react-router-dom';
import { Mail, Pencil, Send } from 'lucide-react';
import { Shimmer } from '@shimmer-from-structure/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useEmailTemplates, useUpdateEmailTemplate } from '@/hooks/queries';
import { toast } from '@/lib/toast';
import { formatDateTime } from '@/lib/format-date';
import type { EmailTemplateSummary } from '@/types/api';
import { MessagingTabs } from './MessagingTabs';

export function MessagingTemplatesPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useEmailTemplates();
  const updateTemplate = useUpdateEmailTemplate();

  const templates = data ?? [];

  const handleToggleActive = async (template: EmailTemplateSummary) => {
    try {
      await updateTemplate.mutateAsync({
        key: template.key,
        payload: { active: !template.active },
      });
      toast(
        template.active
          ? 'Template desativado — os envios serão ignorados'
          : 'Template ativado',
      );
    } catch {
      toast('Não foi possível atualizar o template');
    }
  };

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-6">
        <div>
          <h1 className="text-section-title mb-1">Mensageria</h1>
          <p className="text-muted-foreground text-sm">
            Templates de email enviados pelo sistema aos clientes e lojistas.
          </p>
        </div>

        <MessagingTabs />

        {isError ? (
          <Card className="p-6 rounded-2xl space-y-2">
            <p className="text-sm font-medium">
              Não foi possível carregar os templates.
            </p>
            <p className="text-sm text-muted-foreground">
              A API em uso ainda não tem o módulo de mensageria. Em
              desenvolvimento, aponte <code>VITE_API_URL</code> para a API local
              (com a migration aplicada); em produção, faça o deploy da API.
            </p>
          </Card>
        ) : (
          <Card className="rounded-2xl overflow-hidden">
            <table className="w-full text-left">
            <thead className="bg-muted/50 border-b">
              <tr>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Template
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Chave
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Assunto
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Status
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                  Atualizado
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground text-right">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {templates.map((template) => (
                <tr
                  key={template.key}
                  className="hover:bg-muted/20 cursor-pointer"
                  onClick={() =>
                    navigate(`/admin/mensageria/templates/${template.key}`)
                  }
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 font-medium">
                      <Mail
                        size={14}
                        className="text-muted-foreground shrink-0"
                      />
                      <div>
                        <p className={template.active ? '' : 'text-muted-foreground'}>
                          {template.name}
                        </p>
                        <p className="text-xs font-normal text-muted-foreground line-clamp-1">
                          {template.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-xs text-muted-foreground">
                      {template.key}
                    </code>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground max-w-xs">
                    <span className="line-clamp-1">{template.subject}</span>
                  </td>
                  <td
                    className="px-6 py-4"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={template.active}
                        onCheckedChange={() => handleToggleActive(template)}
                        disabled={updateTemplate.isPending}
                      />
                      <span className="text-xs text-muted-foreground">
                        {template.active ? 'Ativo' : 'Desativado'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {formatDateTime(template.updatedAt)}
                  </td>
                  <td
                    className="px-6 py-4 text-right"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Enviar teste"
                        onClick={() =>
                          navigate(
                            `/admin/mensageria/templates/${template.key}?teste=1`,
                          )
                        }
                      >
                        <Send size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar"
                        onClick={() =>
                          navigate(
                            `/admin/mensageria/templates/${template.key}`,
                          )
                        }
                      >
                        <Pencil size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {templates.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-muted-foreground"
                  >
                    Nenhum template encontrado.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
          </Card>
        )}

        {!isError ? (
          <p className="text-xs text-muted-foreground">
            Templates desativados não são enviados: o disparo é ignorado e fica
            registrado como “ignorado” no histórico.
          </p>
        ) : null}
      </div>
    </Shimmer>
  );
}
