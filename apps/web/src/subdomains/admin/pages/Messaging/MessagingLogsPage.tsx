import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  Search,
  X,
} from 'lucide-react';
import { Shimmer } from '@shimmer-from-structure/react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  useEmailLog,
  useEmailLogs,
  useEmailLogsSummary,
  useEmailTemplates,
} from '@/hooks/queries';
import { formatDateTime } from '@/lib/format-date';
import { cn } from '@/lib/utils';
import type { EmailLog, EmailLogStatus } from '@/types/api';
import { MessagingTabs } from './MessagingTabs';

const PAGE_SIZE = 20;

const STATUS_META: Record<
  EmailLogStatus,
  { label: string; className: string }
> = {
  sent: {
    label: 'Enviado',
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300',
  },
  fallback: {
    label: 'Fallback console',
    className:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200',
  },
  failed: {
    label: 'Falhou',
    className:
      'border-red-200 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300',
  },
  skipped: {
    label: 'Ignorado',
    className:
      'border-border bg-muted text-muted-foreground dark:bg-muted/40',
  },
};

const DRIVER_LABEL: Record<string, string> = {
  smtp: 'SMTP',
  ethereal: 'Ethereal',
  console: 'Console',
};

function StatusBadge({ status }: { status: EmailLogStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.sent;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function EmailLogDetailModal({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data: log, isLoading } = useEmailLog(id);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 rounded-2xl space-y-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold tracking-tight">
              Detalhe do email
            </h3>
            <p className="text-sm text-muted-foreground break-words">
              {log?.subject ?? 'Carregando...'}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X size={18} />
          </Button>
        </div>

        {isLoading || !log ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={log.status} />
              {log.isTest ? (
                <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  Envio de teste
                </span>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Destinatário
                </p>
                <p className="text-sm break-words">{log.recipient}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Data
                </p>
                <p className="text-sm">{formatDateTime(log.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Template
                </p>
                <p className="text-sm">
                  {log.templateKey ? (
                    <code className="text-xs bg-muted px-2 py-0.5 rounded">
                      {log.templateKey}
                    </code>
                  ) : (
                    '—'
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Driver
                </p>
                <p className="text-sm">
                  {DRIVER_LABEL[log.driver] ?? (log.driver || '—')}
                </p>
              </div>
              {log.orderId ? (
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Pedido
                  </p>
                  <p className="text-sm">#{log.orderId.slice(0, 8)}</p>
                </div>
              ) : null}
              {log.previewUrl ? (
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Preview
                  </p>
                  <a
                    href={log.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    Abrir no Ethereal <ExternalLink size={14} />
                  </a>
                </div>
              ) : null}
            </div>

            {log.error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
                <p className="font-medium mb-1">Detalhe do erro</p>
                <p className="break-words whitespace-pre-wrap">{log.error}</p>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Conteúdo enviado
              </p>
              {log.html ? (
                <iframe
                  title="Conteúdo do email"
                  className="w-full h-[420px] rounded-xl border bg-white"
                  sandbox=""
                  srcDoc={log.html}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Conteúdo não registrado para este envio.
                </p>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export function MessagingLogsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<EmailLogStatus | ''>('');
  const [templateKey, setTemplateKey] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filters = {
    page,
    limit: PAGE_SIZE,
    status: status || undefined,
    templateKey: templateKey || undefined,
    search: search || undefined,
  };

  const { data, isLoading, isError } = useEmailLogs(filters);
  const { data: summary } = useEmailLogsSummary();
  const { data: templates } = useEmailTemplates();

  const items = data?.items ?? [];
  const meta = data?.meta;
  const hasFilters = Boolean(status || templateKey || searchInput);

  const summaryCards = [
    {
      label: 'Total registrado',
      value: summary?.total ?? 0,
      icon: <Mail size={16} />,
    },
    {
      label: 'Últimas 24h',
      value: summary?.last24h ?? 0,
      icon: <Clock size={16} />,
    },
    {
      label: 'Enviados',
      value: summary?.sent ?? 0,
      icon: <CheckCircle2 size={16} />,
    },
    {
      label: 'Falhas',
      value: (summary?.failed ?? 0) + (summary?.fallback ?? 0),
      icon: <AlertTriangle size={16} />,
    },
  ];

  return (
    <Shimmer loading={isLoading}>
      <div className="space-y-6">
        <div>
          <h1 className="text-section-title mb-1">Mensageria</h1>
          <p className="text-muted-foreground text-sm">
            Histórico dos emails enviados pelo sistema.
          </p>
        </div>

        <MessagingTabs />

        {isError ? (
          <Card className="p-6 rounded-2xl space-y-2">
            <p className="text-sm font-medium">
              Não foi possível carregar o histórico.
            </p>
            <p className="text-sm text-muted-foreground">
              A API em uso ainda não tem o módulo de mensageria. Em
              desenvolvimento, aponte <code>VITE_API_URL</code> para a API local;
              em produção, faça o deploy da API.
            </p>
          </Card>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <Card key={card.label} className="p-4 rounded-2xl">
              <div className="flex items-center gap-2 text-muted-foreground">
                {card.icon}
                <p className="text-xs uppercase tracking-wide">{card.label}</p>
              </div>
              <p className="text-2xl font-semibold mt-2">{card.value}</p>
            </Card>
          ))}
        </div>

        <Card className="p-4 rounded-2xl">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="grow">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Buscar por destinatário ou assunto"
                className="rounded"
                icon={<Search size={16} />}
              />
            </div>
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as EmailLogStatus | '');
                setPage(1);
              }}
              className="rounded lg:w-52"
            >
              <option value="">Todos os status</option>
              <option value="sent">Enviado</option>
              <option value="fallback">Fallback console</option>
              <option value="failed">Falhou</option>
              <option value="skipped">Ignorado</option>
            </Select>
            <Select
              value={templateKey}
              onChange={(event) => {
                setTemplateKey(event.target.value);
                setPage(1);
              }}
              className="rounded lg:w-60"
            >
              <option value="">Todos os templates</option>
              {(templates ?? []).map((template) => (
                <option key={template.key} value={template.key}>
                  {template.name}
                </option>
              ))}
            </Select>
            {hasFilters ? (
              <Button
                variant="ghost"
                className="rounded-xl"
                onClick={() => {
                  setStatus('');
                  setTemplateKey('');
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                <X size={14} className="mr-2" /> Limpar
              </Button>
            ) : null}
          </div>
        </Card>

        <Card className="rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Data
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Destinatário
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Assunto
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Template
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">
                    Driver
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((log: EmailLog) => (
                  <tr
                    key={log.id}
                    className="hover:bg-muted/20 cursor-pointer"
                    onClick={() => setSelectedId(log.id)}
                  >
                    <td className="px-6 py-3 text-sm text-muted-foreground whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-6 py-3 text-sm break-words">
                      {log.recipient}
                    </td>
                    <td className="px-6 py-3 text-sm max-w-xs">
                      <span className="line-clamp-1">{log.subject}</span>
                      {log.isTest ? (
                        <span className="text-xs text-muted-foreground">
                          teste
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-3">
                      {log.templateKey ? (
                        <code className="text-xs text-muted-foreground">
                          {log.templateKey}
                        </code>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {DRIVER_LABEL[log.driver] ?? (log.driver || '—')}
                    </td>
                  </tr>
                ))}
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-sm text-muted-foreground"
                    >
                      Nenhum email registrado com esses filtros.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t px-6 py-4">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={meta.currentPage <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                {meta.currentPage} / {meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={meta.currentPage >= meta.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Próxima
              </Button>
            </div>
          ) : null}
        </Card>
      </div>

      {selectedId ? (
        <EmailLogDetailModal
          id={selectedId}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </Shimmer>
  );
}
