import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { appConfig } from 'src/config/app.config';
import { FulfillmentMode } from 'src/enums/FulfillmentMode';
import { EmailLog, EmailLogStatus } from './entities/email-log.entity';
import { EmailTemplate } from './entities/email-template.entity';
import {
  findEmailTemplateDefinition,
  type EmailTemplateDefinition,
} from './email-templates.catalog';
import { readMailTemplate } from './mail-template-file';

type TemplateVars = Record<string, string | number>;

type MailMeta = {
  templateKey?: string;
  orderId?: string;
  isTest?: boolean;
  /** Versão segura do HTML (com dados sensíveis mascarados) para o histórico. */
  snapshotHtml?: string;
};

export type TemplatedMailResult = {
  skipped: boolean;
  subject: string;
  status: EmailLogStatus;
  previewUrl: string | null;
};

export type OrderMailItem = {
  name: string;
  quantity: number;
  unitValue: number;
  lineTotal?: number;
};

export type OrderMailPayload = {
  to: string;
  storeName: string;
  customerName: string;
  orderId: string;
  items: OrderMailItem[];
  subtotal: number;
  freightAmount: number;
  freightQuote?: boolean;
  total: number;
  paymentMethod: string;
  cep: string;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @InjectRepository(EmailTemplate)
    private readonly templateRepository: Repository<EmailTemplate>,
    @InjectRepository(EmailLog)
    private readonly logRepository: Repository<EmailLog>,
  ) {}

  private async findTemplate(key: string) {
    return this.templateRepository.findOne({ where: { key } });
  }

  private resolveDriverName(): string {
    return String(process.env.MAIL_DRIVER || 'smtp').toLowerCase();
  }

  private async getTransporter() {
    const driver = this.resolveDriverName();

    if (driver === 'ethereal') {
      const testAccount = await nodemailer.createTestAccount();
      this.logger.log(`Usando driver Ethereal: ${testAccount.user}`);
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
    }

    if (driver === 'console') {
      this.logger.log('Usando driver Console (sem envio, apenas imprime).');
      return nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      });
    }

    const host = process.env.MAIL_HOST;
    const port = Number(process.env.MAIL_PORT || 587);
    const secure = String(process.env.MAIL_SECURE || 'false') === 'true';
    const user = process.env.MAIL_USER;
    const pass = process.env.MAIL_PASS;

    if (!host || !user || !pass) {
      this.logger.error('MAIL_HOST/MAIL_USER/MAIL_PASS não configurados');
      throw new Error('Configuração de SMTP ausente');
    }

    this.logger.log(`Usando driver SMTP: ${host}:${port} secure=${secure}`);
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  private applyVars(raw: string, variables: TemplateVars): string {
    let out = raw.replace(
      /{{#if\s+(\w+)}}([\s\S]*?){{\/?if}}/g,
      (_, key, inner) => {
        const v = variables[key];
        return v ? inner : '';
      },
    );
    out = out.replace(/{{\s*(\w+)\s*}}/g, (_, key) =>
      String(variables[key] ?? ''),
    );

    // Variáveis que expandem para tabelas (ex.: itemsHtml) podem acabar
    // dentro de um <p> depois de editadas no modo visual. Desembrulha para
    // manter o HTML válido nos clientes de email.
    out = out.replace(
      /<p(?:\s[^>]*)?>\s*(<table[\s\S]*?<\/table>)\s*<\/p>/gi,
      '$1',
    );

    return out;
  }

  private renderLayout(body: string, pageTitle: string): string {
    const layout = readMailTemplate('layout.hbs');

    if (!layout) {
      return body;
    }

    return this.applyVars(layout, {
      appName: appConfig.name,
      pageTitle,
      logoUrl: appConfig.logoUrl,
      body,
    });
  }

  /**
   * Renderiza um template (DB-first, arquivo .hbs como fallback) já com o layout.
   * Usado no envio e também no preview do painel de mensageria.
   */
  async renderEmail(
    key: string,
    variables: TemplateVars = {},
    overrides: { subject?: string; body?: string } = {},
  ): Promise<{
    subject: string;
    html: string;
    template: EmailTemplate | null;
    definition?: EmailTemplateDefinition;
  }> {
    const template = await this.findTemplate(key);
    const definition = findEmailTemplateDefinition(key);
    const vars: TemplateVars = { appName: appConfig.name, ...variables };

    const fallbackBody = definition ? readMailTemplate(definition.file) : '';
    const bodyTemplate =
      overrides.body !== undefined
        ? overrides.body
        : template?.body?.trim()
          ? template.body
          : fallbackBody;
    const subjectTemplate =
      overrides.subject !== undefined
        ? overrides.subject
        : template?.subject?.trim() || definition?.subject || appConfig.name;

    const subject = this.applyVars(subjectTemplate, vars);
    const body = bodyTemplate
      ? this.applyVars(bodyTemplate, vars)
      : `<p style="margin:0;font-size:16px;color:#1d1d1f;">${String(
          vars.message ?? vars.code ?? '',
        )}</p>`;

    return {
      subject,
      html: this.renderLayout(body, subject),
      template,
      definition,
    };
  }

  private maskSensitive(
    variables: TemplateVars,
    sensitiveVars: string[],
  ): TemplateVars {
    const masked = { ...variables };
    for (const key of sensitiveVars) {
      if (masked[key]) masked[key] = '••••••';
    }
    return masked;
  }

  private formatMoney(value: number): string {
    return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
  }

  private buildItemsHtml(items: OrderMailItem[]): string {
    const rows = items
      .map((item) => {
        const lineTotal = this.formatMoney(
          item.lineTotal ?? item.unitValue * item.quantity,
        );
        return `<tr>
            <td style="padding:10px 0;font-size:15px;color:#1d1d1f;border-bottom:1px solid #d2d2d7;">${item.quantity}× ${item.name}</td>
            <td style="padding:10px 0;font-size:15px;color:#1d1d1f;text-align:right;border-bottom:1px solid #d2d2d7;">${lineTotal}</td>
          </tr>`;
      })
      .join('');

    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rows}</table>`;
  }

  private orderBaseVars(payload: OrderMailPayload): TemplateVars {
    return {
      storeName: payload.storeName,
      customerName: payload.customerName,
      orderId: payload.orderId.slice(0, 8),
      itemsHtml: this.buildItemsHtml(payload.items),
      subtotal: this.formatMoney(payload.subtotal),
      freight: payload.freightQuote
        ? 'A combinar'
        : this.formatMoney(payload.freightAmount),
      total: this.formatMoney(payload.total),
      paymentMethod: payload.paymentMethod,
      cep: payload.cep,
    };
  }

  private logInfo(
    info: nodemailer.SentMessageInfo,
    drv: string,
    to: string,
    subject: string,
  ) {
    if (drv === 'ethereal') {
      const url = nodemailer.getTestMessageUrl(info);
      this.logger.log(
        `Email (Ethereal) enviado para ${to} — preview: ${url}`,
      );
    } else if (drv === 'console') {
      const raw = info.message?.toString?.() || '';
      this.logger.log(
        `Email (Console) para ${to} — assunto: ${subject}\n${raw}`,
      );
    } else {
      this.logger.log(`Email enviado para ${to} — assunto: ${subject}`);
    }
  }

  private async recordEmailLog(params: {
    to: string;
    subject: string;
    status: EmailLogStatus;
    driver: string;
    error?: string | null;
    previewUrl?: string | null;
    html?: string | null;
    meta?: MailMeta;
  }): Promise<void> {
    try {
      await this.logRepository.save(
        this.logRepository.create({
          recipient: params.to.slice(0, 255),
          subject: params.subject.slice(0, 255),
          templateKey: params.meta?.templateKey ?? null,
          status: params.status,
          driver: params.driver,
          error: params.error ?? null,
          previewUrl: params.previewUrl ?? null,
          html: params.html ?? null,
          orderId: params.meta?.orderId ?? null,
          isTest: params.meta?.isTest ?? false,
        }),
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Não foi possível registrar o histórico do email: ${msg}`);
    }
  }

  async sendMail(
    to: string,
    subject: string,
    html: string,
    meta: MailMeta = {},
  ): Promise<{ status: EmailLogStatus; previewUrl: string | null }> {
    const driver = this.resolveDriverName();
    const from =
      process.env.MAIL_FROM || process.env.MAIL_USER || 'no-reply@localhost';

    let status: EmailLogStatus = 'sent';
    let usedDriver = driver;
    let error: string | null = null;
    let previewUrl: string | null = null;

    try {
      const transporter = await this.getTransporter();
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });
      if (driver === 'ethereal') {
        previewUrl = nodemailer.getTestMessageUrl(info) || null;
      }
      this.logInfo(info, driver, to, subject);
    } catch (err: unknown) {
      const errorInfo = err as { message?: string; code?: string };
      const msg = errorInfo?.message || String(err);
      const code = errorInfo?.code;
      this.logger.error(`Falha ao enviar email (driver=${driver}): ${msg}`);
      const recoverable =
        code === 'EAUTH' ||
        code === 'ETIMEDOUT' ||
        code === 'ECONNRESET' ||
        /Unexpected socket close/i.test(msg);

      if (!recoverable || driver === 'console') {
        await this.recordEmailLog({
          to,
          subject,
          status: 'failed',
          driver,
          error: msg,
          html: meta.snapshotHtml ?? html,
          meta,
        });
        throw err;
      }

      this.logger.warn(
        'Aplicando fallback para driver console (apenas imprime no terminal).',
      );
      const consoleTransporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      });
      const info = await consoleTransporter.sendMail({
        from,
        to,
        subject,
        html,
      });
      this.logInfo(info, 'console', to, subject);
      status = 'fallback';
      usedDriver = 'console';
      error = msg;
    }

    await this.recordEmailLog({
      to,
      subject,
      status,
      driver: usedDriver,
      error,
      previewUrl,
      html: meta.snapshotHtml ?? html,
      meta,
    });

    return { status, previewUrl };
  }

  /**
   * Envia um email a partir de um template do sistema, registrando no histórico.
   */
  async sendTemplated(
    key: string,
    options: {
      to: string;
      variables?: TemplateVars;
      orderId?: string;
      isTest?: boolean;
      /** Envia mesmo com o template desativado (usado no envio de teste). */
      force?: boolean;
    },
  ): Promise<TemplatedMailResult> {
    const { to, orderId, isTest, force } = options;
    const variables: TemplateVars = {
      appName: appConfig.name,
      ...options.variables,
    };
    const definition = findEmailTemplateDefinition(key);
    const template = await this.findTemplate(key);
    const active = template?.active ?? true;
    const subject = this.applyVars(
      template?.subject?.trim() || definition?.subject || appConfig.name,
      variables,
    );

    if (!active && !force) {
      await this.recordEmailLog({
        to,
        subject,
        status: 'skipped',
        driver: this.resolveDriverName(),
        error: 'Template desativado no painel de mensageria.',
        html: null,
        meta: { templateKey: key, orderId, isTest },
      });
      return { skipped: true, subject, status: 'skipped', previewUrl: null };
    }

    const { html } = await this.renderEmail(key, variables);
    const sensitiveVars = definition?.sensitiveVars ?? [];
    const snapshotHtml = sensitiveVars.length
      ? (
          await this.renderEmail(
            key,
            this.maskSensitive(variables, sensitiveVars),
          )
        ).html
      : html;

    const result = await this.sendMail(to, subject, html, {
      templateKey: key,
      orderId,
      isTest,
      snapshotHtml,
    });

    return { skipped: false, subject, ...result };
  }

  async sendPasswordResetMail(email: string, code: string) {
    await this.sendTemplated('password-reset', {
      to: email,
      variables: { code },
    });
  }

  async sendWelcomeMail(to: string, password: string) {
    const frontendUrl = appConfig.frontendUrl.replace(/\/+$/, '');
    await this.sendTemplated('welcome-user', {
      to,
      variables: {
        email: to,
        password,
        loginUrl: `${frontendUrl}/lojista/login`,
      },
    });
  }

  async sendNotificationMail(to: string, title: string, message: string) {
    await this.sendTemplated('notification', {
      to,
      variables: { title, message },
    });
  }

  async sendOrderUpdateMail(
    payload: OrderMailPayload,
    statusLabel: string,
    customMessage?: string,
  ) {
    const trimmed = customMessage?.trim() ?? '';
    await this.sendTemplated('order-update', {
      to: payload.to,
      orderId: payload.orderId,
      variables: {
        ...this.orderBaseVars(payload),
        statusLabel,
        customMessage: trimmed,
        isDefault: trimmed ? '' : '1',
      },
    });
  }

  async sendOrderCreatedMail(payload: OrderMailPayload) {
    await this.sendTemplated('order-created', {
      to: payload.to,
      orderId: payload.orderId,
      variables: this.orderBaseVars(payload),
    });
  }

  async sendOrderInProductionMail(payload: OrderMailPayload) {
    await this.sendTemplated('order-in-production', {
      to: payload.to,
      orderId: payload.orderId,
      variables: this.orderBaseVars(payload),
    });
  }

  async sendOrderFulfillmentMail(
    payload: OrderMailPayload,
    mode: FulfillmentMode,
  ) {
    const isDelivery = mode === FulfillmentMode.Delivery ? '1' : '';
    const isPickup = mode === FulfillmentMode.Pickup ? '1' : '';
    const pageTitle =
      mode === FulfillmentMode.Delivery
        ? 'Pedido enviado'
        : 'Pronto para retirada';
    await this.sendTemplated('order-fulfillment', {
      to: payload.to,
      orderId: payload.orderId,
      variables: {
        ...this.orderBaseVars(payload),
        pageTitle,
        isDelivery,
        isPickup,
      },
    });
  }

  async sendOrderCompletedMail(payload: OrderMailPayload) {
    await this.sendTemplated('order-completed', {
      to: payload.to,
      orderId: payload.orderId,
      variables: this.orderBaseVars(payload),
    });
  }
}
