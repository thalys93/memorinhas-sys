import type { EmailTemplateVariable } from './entities/email-template.entity';

export type EmailTemplateDefinition = {
  key: string;
  name: string;
  description: string;
  /** Arquivo .hbs usado como conteúdo padrão (restaurar padrão / fallback). */
  file: string;
  /** Assunto padrão; aceita {{variáveis}}. */
  subject: string;
  variables: EmailTemplateVariable[];
  sampleVars: Record<string, string>;
  /** Variáveis que não devem ser gravadas no snapshot do histórico. */
  sensitiveVars?: string[];
};

const APP_NAME_VAR: EmailTemplateVariable = {
  key: 'appName',
  label: 'Nome do sistema',
  example: 'Memorinhas',
};

const ORDER_VARIABLES: EmailTemplateVariable[] = [
  { key: 'storeName', label: 'Nome da loja', example: 'Memorinhas' },
  { key: 'customerName', label: 'Nome do cliente', example: 'Maria Silva' },
  {
    key: 'orderId',
    label: 'Nº do pedido (8 primeiros caracteres)',
    example: 'a1b2c3d4',
  },
  {
    key: 'itemsHtml',
    label: 'Tabela de itens (HTML gerado)',
    example: 'Tabela com os itens do pedido',
  },
  { key: 'subtotal', label: 'Subtotal', example: 'R$ 90,00' },
  { key: 'freight', label: 'Frete', example: 'R$ 10,00' },
  { key: 'total', label: 'Total', example: 'R$ 100,00' },
  { key: 'paymentMethod', label: 'Forma de pagamento', example: 'Pix' },
  { key: 'cep', label: 'CEP', example: '92300-000' },
];

const ITEMS_SAMPLE_HTML =
  '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' +
  '<tr><td style="padding:10px 0;font-size:15px;color:#1d1d1f;border-bottom:1px solid #d2d2d7;">2× Ímã com foto</td>' +
  '<td style="padding:10px 0;font-size:15px;color:#1d1d1f;text-align:right;border-bottom:1px solid #d2d2d7;">R$ 90,00</td></tr>' +
  '</table>';

const ORDER_SAMPLE_VARS: Record<string, string> = {
  storeName: 'Memorinhas',
  customerName: 'Maria Silva',
  orderId: 'a1b2c3d4',
  itemsHtml: ITEMS_SAMPLE_HTML,
  subtotal: 'R$ 90,00',
  freight: 'R$ 10,00',
  total: 'R$ 100,00',
  paymentMethod: 'Pix',
  cep: '92300-000',
};

export const EMAIL_TEMPLATE_CATALOG: EmailTemplateDefinition[] = [
  {
    key: 'welcome-user',
    name: 'Boas-vindas ao lojista',
    description:
      'Enviado quando um novo usuário é criado, com as credenciais de primeiro acesso.',
    file: 'welcome-user.hbs',
    subject: 'Bem-vindo(a) ao {{appName}}',
    variables: [
      APP_NAME_VAR,
      { key: 'email', label: 'E-mail do usuário', example: 'lojista@exemplo.com' },
      { key: 'password', label: 'Senha temporária', example: 'Temp@1234' },
      {
        key: 'loginUrl',
        label: 'URL de acesso ao painel',
        example: 'https://app.memorinhas.com/lojista/login',
      },
    ],
    sampleVars: {
      appName: 'Memorinhas',
      email: 'lojista@exemplo.com',
      password: 'Temp@1234',
      loginUrl: 'https://app.memorinhas.com/lojista/login',
    },
    sensitiveVars: ['password'],
  },
  {
    key: 'password-reset',
    name: 'Recuperação de senha',
    description:
      'Enviado quando o usuário solicita a redefinição de senha, com o código de verificação.',
    file: 'password-reset.hbs',
    subject: '{{appName}} — Recuperação de senha',
    variables: [
      APP_NAME_VAR,
      { key: 'code', label: 'Código de verificação', example: '123456' },
    ],
    sampleVars: { appName: 'Memorinhas', code: '123456' },
    sensitiveVars: ['code'],
  },
  {
    key: 'notification',
    name: 'Notificação do sistema',
    description:
      'Aviso pontual enviado ao lojista, como a atribuição a uma loja.',
    file: 'notification.hbs',
    subject: '{{title}}',
    variables: [
      { key: 'title', label: 'Título da notificação', example: 'Você foi atribuído(a) à loja Memorinhas' },
      {
        key: 'message',
        label: 'Mensagem',
        example: 'Olá Maria, você foi atribuído(a) como lojista da loja Memorinhas.',
      },
    ],
    sampleVars: {
      title: 'Você foi atribuído(a) à loja Memorinhas',
      message:
        'Olá Maria, você foi atribuído(a) como lojista da loja Memorinhas.',
    },
  },
  {
    key: 'order-created',
    name: 'Pedido confirmado',
    description: 'Enviado ao cliente quando um pedido é criado.',
    file: 'order-created.hbs',
    subject: 'Pedido confirmado #{{orderId}} — {{storeName}}',
    variables: ORDER_VARIABLES,
    sampleVars: ORDER_SAMPLE_VARS,
  },
  {
    key: 'order-in-production',
    name: 'Pedido em produção',
    description: 'Enviado ao cliente quando o pedido entra em produção.',
    file: 'order-in-production.hbs',
    subject: 'Pedido em produção #{{orderId}} — {{storeName}}',
    variables: ORDER_VARIABLES,
    sampleVars: ORDER_SAMPLE_VARS,
  },
  {
    key: 'order-fulfillment',
    name: 'Pedido enviado / pronto para retirada',
    description:
      'Enviado ao cliente quando o pedido sai para entrega ou fica disponível para retirada.',
    file: 'order-fulfillment.hbs',
    subject: '{{pageTitle}} #{{orderId}} — {{storeName}}',
    variables: [
      ...ORDER_VARIABLES,
      { key: 'pageTitle', label: 'Título (enviado ou retirada)', example: 'Pedido enviado' },
      { key: 'isDelivery', label: 'Bloco de entrega (1 = exibir)', example: '1' },
      { key: 'isPickup', label: 'Bloco de retirada (1 = exibir)', example: '' },
    ],
    sampleVars: {
      ...ORDER_SAMPLE_VARS,
      pageTitle: 'Pedido enviado',
      isDelivery: '1',
      isPickup: '',
    },
  },
  {
    key: 'order-completed',
    name: 'Pedido finalizado',
    description: 'Enviado ao cliente quando o pedido é concluído.',
    file: 'order-completed.hbs',
    subject: 'Pedido finalizado #{{orderId}} — {{storeName}}',
    variables: ORDER_VARIABLES,
    sampleVars: ORDER_SAMPLE_VARS,
  },
  {
    key: 'order-update',
    name: 'Atualização do pedido',
    description:
      'Enviado ao cliente quando o lojista dispara uma atualização manual do pedido.',
    file: 'order-update.hbs',
    subject: 'Atualização do pedido #{{orderId}} — {{storeName}}',
    variables: [
      ...ORDER_VARIABLES,
      { key: 'statusLabel', label: 'Status atual do pedido', example: 'Em produção' },
      {
        key: 'customMessage',
        label: 'Mensagem personalizada do lojista',
        example: 'Estamos preparando seu pedido com carinho!',
      },
      {
        key: 'isDefault',
        label: 'Mensagem padrão (1 = exibir)',
        example: '',
      },
    ],
    sampleVars: {
      ...ORDER_SAMPLE_VARS,
      statusLabel: 'Em produção',
      customMessage: 'Estamos preparando seu pedido com carinho!',
      isDefault: '',
    },
  },
];

export const EMAIL_TEMPLATE_KEYS = EMAIL_TEMPLATE_CATALOG.map(
  (definition) => definition.key,
);

export function findEmailTemplateDefinition(
  key: string,
): EmailTemplateDefinition | undefined {
  return EMAIL_TEMPLATE_CATALOG.find((definition) => definition.key === key);
}
