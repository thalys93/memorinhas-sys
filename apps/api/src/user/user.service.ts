import { Role } from 'src/roles/entities/role.entity';
import { Roles } from 'src/enums/Roles';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { generatePass } from 'src/helpers/generateToken';
import { hashSync } from 'bcrypt';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class UserService {
  private logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly rolesRepository: Repository<Role>,

    private readonly emailService: MailService,
  ) {}

  async paginate(options: IPaginationOptions) {
    const queryBuilder = this.usersRepository.createQueryBuilder('user');
    queryBuilder.leftJoinAndSelect('user.roles', 'roles');
    queryBuilder.orderBy('user.name', 'ASC');
    const result = await paginate<User>(queryBuilder, options);
    result.items.forEach((user) => this.stripSensitiveFields(user));
    return result;
  }

  async resolveRoles(roleNames?: string[]): Promise<Role[]> {
    const names = roleNames?.length ? roleNames : [Roles.User];

    const roles = await this.rolesRepository.find({
      where: { name: In(names) },
    });

    if (roles.length !== names.length) {
      const found = new Set(roles.map((r) => r.name));
      const missing = names.filter((n) => !found.has(n as Roles));
      throw new NotFoundException(`api.role.not.found: ${missing.join(', ')}`);
    }

    return roles;
  }

  async create(createUserDto: CreateUserDto) {
    const roles = await this.resolveRoles(createUserDto.roles);
    const plainPassword = createUserDto.password ?? generatePass(6);

    const user = this.usersRepository.create({
      name: createUserDto.name,
      email: createUserDto.email,
      password: plainPassword,
      recoverToken: createUserDto.recoverToken,
      avatar_url: createUserDto.avatar_url,
      roles,
      mustChangePassword: true,
      settings: createUserDto.settings ?? {},
    });

    await this.usersRepository.save(user);
    await this.emailService.sendWelcomeMail(user.email, plainPassword);

    this.stripSensitiveFields(user);
    return { message: 'api.user.created', user };
  }

  async findByIdWithRoles(id: string): Promise<User | null> {
    return await this.usersRepository.findOne({
      where: { id },
      relations: ['roles'],
    });
  }

  async findAll() {
    const allUsers = await this.usersRepository.find({
      relations: ['roles'],
      select: ['id', 'name', 'email', 'avatar_url'],
    });

    if (allUsers.length === 0) {
      throw new NotFoundException('api.users.not.found');
    }

    return { found: allUsers };
  }

  async findOne(id: string) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['roles'],
    });
    if (!user) {
      throw new NotFoundException('api.user.not.found');
    }

    this.stripSensitiveFields(user);
    return { found: user };
  }

  /**
   * Retorna o usuário com o hash da senha. Uso interno apenas (login/verificação).
   */
  async findByEmail(email: string) {
    try {
      return await this.usersRepository.findOneOrFail({
        where: { email },
        relations: ['roles'],
      });
    } catch (e) {
      this.logger.error(e);
      throw new NotFoundException('api.user.email.not_found');
    }
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    authUser?: AuthUser,
    isAdmin = false,
  ) {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['roles'],
    });
    if (!user) {
      throw new NotFoundException('api.user.not.found');
    }

    const isSelf = authUser?.id === id;
    const allowedFields = ['name', 'email', 'avatar_url', 'settings'] as const;
    const dtoRecord = updateUserDto as Record<string, unknown>;
    const filteredUpdateData: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (dtoRecord[field] !== undefined) {
        filteredUpdateData[field] = dtoRecord[field];
      }
    }

    Object.assign(user, filteredUpdateData);

    if (isAdmin && !isSelf && updateUserDto.roles?.length) {
      user.roles = await this.resolveRoles(updateUserDto.roles);
    }

    await this.usersRepository.save(user);
    this.stripSensitiveFields(user);
    return { message: 'api.user.updated', user };
  }

  async setResetCode(id: string, tokenHash: string, expiresAt: Date) {
    await this.usersRepository.update(id, {
      recoverToken: tokenHash,
      recoverTokenExpiresAt: expiresAt,
      recoverTokenAttempts: 0,
    });
    return { message: 'api.user.token.updated', userId: id };
  }

  async incrementResetAttempts(id: string, attempts: number) {
    await this.usersRepository.update(id, { recoverTokenAttempts: attempts });
    return { message: 'api.user.token.updated', userId: id };
  }

  async clearResetCode(id: string) {
    await this.usersRepository.update(id, {
      recoverToken: null,
      recoverTokenExpiresAt: null,
      recoverTokenAttempts: 0,
    });
    return { message: 'api.user.token.updated', userId: id };
  }

  async updatePassword(id: string, newPassword: string) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('api.user.not.found');
    }

    const hashed = hashSync(newPassword, 10);

    await this.usersRepository.update(id, {
      password: hashed,
      recoverToken: null,
      recoverTokenExpiresAt: null,
      recoverTokenAttempts: 0,
      mustChangePassword: false,
    });

    return { message: 'api.user.password.updated', userId: id };
  }

  async remove(id: string) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('api.user.not.found');
    }

    await this.usersRepository.delete(id);
    return { message: 'api.user.deleted', userID: id };
  }

  private stripSensitiveFields(user: User) {
    delete user.password;
    delete user.recoverToken;
    delete user.recoverTokenExpiresAt;
    delete user.recoverTokenAttempts;
    return user;
  }
}
