import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { MoreThan, Repository } from 'typeorm';
import { EmailLog, EmailLogStatus } from './entities/email-log.entity';
import { EmailTemplate } from './entities/email-template.entity';
import {
  EMAIL_TEMPLATE_CATALOG,
  findEmailTemplateDefinition,
} from './email-templates.catalog';
import { readMailTemplate } from './mail-template-file';
import { MailService } from './mail.service';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';

const EMAIL_LOG_STATUSES: EmailLogStatus[] = [
  'sent',
  'fallback',
  'failed',
  'skipped',
];

export type EmailTemplateSummary = {
  id: string;
  key: string;
  name: string;
  description: string;
  subject: string;
  active: boolean;
  variables: EmailTemplate['variables'];
  createdAt: Date;
  updatedAt: Date;
};

export type ListEmailLogsOptions = IPaginationOptions & {
  status?: string;
  templateKey?: string;
  search?: string;
};

@Injectable()
export class MessagingService implements OnModuleInit {
  private readonly logger = new Logger(MessagingService.name);

  constructor(
    @InjectRepository(EmailTemplate)
    private readonly templateRepository: Repository<EmailTemplate>,
    @InjectRepository(EmailLog)
    private readonly logRepository: Repository<EmailLog>,
    private readonly mailService: MailService,
  ) {}

  async onModuleInit() {
    try {
      await this.seedTemplates();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(`Falha ao preparar templates de email: ${msg}`);
    }
  }

  /**
   * Garante que os templates do sistema existam no banco. Templates existentes
   * não são sobrescritos — o painel é a fonte de verdade depois do primeiro seed.
   */
  private async seedTemplates() {
    for (const definition of EMAIL_TEMPLATE_CATALOG) {
      const existing = await this.templateRepository.findOne({
        where: { key: definition.key },
        select: { id: true },
      });

      if (existing) continue;

      const body = readMailTemplate(definition.file);

      if (!body) {
        this.logger.warn(
          `Template padrão ${definition.file} não encontrado; "${definition.key}" não foi criado.`,
        );
        continue;
      }

      await this.templateRepository.save(
        this.templateRepository.create({
          key: definition.key,
          name: definition.name,
          description: definition.description,
          subject: definition.subject,
          body,
          variables: definition.variables,
          active: true,
        }),
      );

      this.logger.log(
        `Template de email "${definition.key}" criado a partir de ${definition.file}.`,
      );
    }
  }

  private sortByCatalog(templates: EmailTemplate[]): EmailTemplate[] {
    const order = new Map(
      EMAIL_TEMPLATE_CATALOG.map((definition, index) => [definition.key, index]),
    );

    return [...templates].sort(
      (a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99),
    );
  }

  private toSummary(template: EmailTemplate): EmailTemplateSummary {
    const { body: _body, ...summary } = template;
    return summary;
  }

  async listTemplates() {
    const templates = await this.templateRepository.find();
    return { items: this.sortByCatalog(templates).map((t) => this.toSummary(t)) };
  }

  async findTemplate(key: string) {
    const template = await this.templateRepository.findOne({ where: { key } });

    if (!template) {
      throw new NotFoundException('api.messaging.template.not_found');
    }

    return { template };
  }

  async updateTemplate(key: string, dto: UpdateEmailTemplateDto) {
    const { template } = await this.findTemplate(key);

    if (dto.body !== undefined && !dto.body.trim()) {
      throw new BadRequestException('api.messaging.template.empty_body');
    }

    Object.assign(template, dto);
    await this.templateRepository.save(template);

    return { message: 'api.messaging.template.updated', template };
  }

  async resetTemplate(key: string) {
    const definition = findEmailTemplateDefinition(key);

    if (!definition) {
      throw new NotFoundException('api.messaging.template.not_found');
    }

    const { template } = await this.findTemplate(key);
    const body = readMailTemplate(definition.file);

    if (!body) {
      throw new NotFoundException('api.messaging.template.file_not_found');
    }

    template.name = definition.name;
    template.description = definition.description;
    template.subject = definition.subject;
    template.body = body;
    template.variables = definition.variables;
    await this.templateRepository.save(template);

    return { message: 'api.messaging.template.reset', template };
  }

  async previewTemplate(
    key: string,
    dto: { vars?: Record<string, string>; subject?: string; body?: string },
  ) {
    const definition = findEmailTemplateDefinition(key);
    const template = await this.templateRepository.findOne({ where: { key } });

    if (!definition && !template) {
      throw new NotFoundException('api.messaging.template.not_found');
    }

    const variables = { ...(definition?.sampleVars ?? {}), ...(dto.vars ?? {}) };
    const { subject, html } = await this.mailService.renderEmail(
      key,
      variables,
      { subject: dto.subject, body: dto.body },
    );

    return { subject, html };
  }

  async sendTestEmail(
    key: string,
    dto: { to: string; vars?: Record<string, string> },
  ) {
    const definition = findEmailTemplateDefinition(key);
    const template = await this.templateRepository.findOne({ where: { key } });

    if (!definition && !template) {
      throw new NotFoundException('api.messaging.template.not_found');
    }

    const variables = { ...(definition?.sampleVars ?? {}), ...(dto.vars ?? {}) };

    return this.mailService.sendTemplated(key, {
      to: dto.to,
      variables,
      isTest: true,
      force: true,
    });
  }

  async paginateLogs(options: ListEmailLogsOptions) {
    const queryBuilder = this.logRepository
      .createQueryBuilder('log')
      .select([
        'log.id',
        'log.recipient',
        'log.subject',
        'log.templateKey',
        'log.status',
        'log.driver',
        'log.error',
        'log.previewUrl',
        'log.orderId',
        'log.isTest',
        'log.createdAt',
      ])
      .orderBy('log.createdAt', 'DESC');

    const status = options.status?.trim();
    if (status && EMAIL_LOG_STATUSES.includes(status as EmailLogStatus)) {
      queryBuilder.andWhere('log.status = :status', { status });
    }

    const templateKey = options.templateKey?.trim();
    if (templateKey) {
      queryBuilder.andWhere('log.templateKey = :templateKey', { templateKey });
    }

    const search = options.search?.trim();
    if (search) {
      queryBuilder.andWhere(
        '(log.recipient ILIKE :search OR log.subject ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    return paginate<EmailLog>(queryBuilder, {
      page: options.page,
      limit: options.limit,
    });
  }

  async findLog(id: string) {
    const log = await this.logRepository.findOne({ where: { id } });

    if (!log) {
      throw new NotFoundException('api.messaging.log.not_found');
    }

    return { log };
  }

  async logsSummary() {
    const raw: Array<{ status: EmailLogStatus; count: string }> =
      await this.logRepository
        .createQueryBuilder('log')
        .select('log.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('log.status')
        .getRawMany();

    const counts = {
      sent: 0,
      fallback: 0,
      failed: 0,
      skipped: 0,
    } as Record<EmailLogStatus, number>;

    for (const row of raw) {
      if (row.status in counts) {
        counts[row.status] = Number(row.count);
      }
    }

    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const last24h = await this.logRepository.count({
      where: { createdAt: MoreThan(since) },
    });

    return { total, last24h, ...counts };
  }
}
