import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailService } from './mail.service';
import { MessagingService } from './messaging.service';
import { MessagingController } from './messaging.controller';
import { EmailTemplate } from './entities/email-template.entity';
import { EmailLog } from './entities/email-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EmailTemplate, EmailLog])],
  providers: [MailService, MessagingService],
  controllers: [MessagingController],
  exports: [MailService, MessagingService],
})
export class MailModule {}
