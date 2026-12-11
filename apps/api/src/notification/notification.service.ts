import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationRead } from './entities/notification-read.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { User } from 'src/user/entities/user.entity';

const FEED_LIMIT = 50;

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(NotificationRead)
    private readonly readRepository: Repository<NotificationRead>,
  ) {}

  async paginate(options: IPaginationOptions) {
    const queryBuilder = this.notificationRepository
      .createQueryBuilder('notification')
      .orderBy('notification.createdAt', 'DESC');

    return paginate<Notification>(queryBuilder, options);
  }

  async findOne(id: string) {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('api.notification.not.found');
    }

    return { found: notification };
  }

  async findFeed(userId: string) {
    const [notifications, reads] = await Promise.all([
      this.notificationRepository.find({
        where: { active: true },
        order: { createdAt: 'DESC' },
        take: FEED_LIMIT,
      }),
      this.readRepository.find({
        where: { user: { id: userId } },
        relations: { notification: true },
      }),
    ]);

    const readIds = new Set(reads.map((r) => r.notification.id));
    const items = notifications.map((n) => ({
      ...n,
      read: readIds.has(n.id),
    }));

    return {
      items,
      unreadCount: items.filter((i) => !i.read).length,
    };
  }

  async create(dto: CreateNotificationDto) {
    const notification = this.notificationRepository.create({
      title: dto.title,
      body: dto.body ?? '',
      active: dto.active ?? true,
    });

    await this.notificationRepository.save(notification);
    return { message: 'api.notification.created', notification };
  }

  async update(id: string, dto: UpdateNotificationDto) {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('api.notification.not.found');
    }

    Object.assign(notification, dto);
    await this.notificationRepository.save(notification);
    return { message: 'api.notification.updated', notification };
  }

  async softDelete(id: string) {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException('api.notification.not.found');
    }

    notification.active = false;
    await this.notificationRepository.save(notification);
    return { message: 'api.notification.deactivated', notification };
  }

  async markRead(userId: string, notificationId: string) {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, active: true },
    });

    if (!notification) {
      throw new NotFoundException('api.notification.not.found');
    }

    const existing = await this.readRepository.findOne({
      where: {
        user: { id: userId },
        notification: { id: notificationId },
      },
    });

    if (!existing) {
      await this.readRepository.save(
        this.readRepository.create({
          user: { id: userId } as User,
          notification: { id: notificationId } as Notification,
        }),
      );
    }

    return { message: 'api.notification.marked.read' };
  }

  async markAllRead(userId: string) {
    const notifications = await this.notificationRepository.find({
      where: { active: true },
      select: { id: true },
    });

    if (notifications.length) {
      const existing = await this.readRepository.find({
        where: { user: { id: userId } },
        relations: { notification: true },
      });
      const readIds = new Set(existing.map((r) => r.notification.id));
      const missing = notifications.filter((n) => !readIds.has(n.id));

      if (missing.length) {
        await this.readRepository.save(
          missing.map((n) =>
            this.readRepository.create({
              user: { id: userId } as User,
              notification: { id: n.id } as Notification,
            }),
          ),
        );
      }
    }

    return { message: 'api.notification.all.marked.read' };
  }
}
