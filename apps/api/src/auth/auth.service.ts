import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compareSync, hashSync } from 'bcrypt';
import { UserService } from '../user/user.service';
import { loginDto } from './dto/login.dto';
import { AuthUser } from './interfaces/auth-user.interface';
import { MailService } from '../mail/mail.service';
import { generatePass } from '../helpers/generateToken';
import { User } from '../user/entities/user.entity';
import { resolveUserRoles } from '../helpers/utils';

const RESET_CODE_TTL_MINUTES = 15;
const MAX_RESET_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  private logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  async login(user: User, Login: loginDto) {
    this.logger.log('Realizando Login...');
    const session = this.buildSession(user, Login.email);
    this.logger.log('Login realizado com sucesso!!');
    return session;
  }

  async me(user: AuthUser) {
    const { found } = await this.userService.findOne(user.id);
    return found;
  }

  async validateUser(email: string, password: string) {
    let user: any;
    this.logger.log('Validando Usuário...');
    try {
      user = await this.userService.findByEmail(email);
    } catch (e) {
      return null;
    }

    if (!user.password) {
      if (password === '') {
        this.logger.log('Login social efetuado com sucesso!!');
        return user;
      }
      return null;
    }

    const isPassWordValid = compareSync(password, user.password);
    if (!isPassWordValid) return null;

    this.logger.log('Login efetuado com sucesso!!');
    return user;
  }

  async requestPasswordReset(email: string) {
    const user = await this.userService.findByEmail(email).catch(() => null);

    // Resposta genérica: não revela se o e-mail está cadastrado.
    if (!user) {
      return { message: 'api.password.reset.email.sent' };
    }

    const code = generatePass(6);
    const codeHash = hashSync(code, 10);
    const expiresAt = new Date(
      Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000,
    );

    await this.mailService.sendPasswordResetMail(email, code);
    await this.userService.setResetCode(user.id, codeHash, expiresAt);

    return { message: 'api.password.reset.email.sent' };
  }

  async verifyResetCode(email: string, code: string) {
    const user = await this.getUserWithValidResetCode(email);
    const isValid = compareSync(code, user.recoverToken as string);

    if (!isValid) {
      await this.registerInvalidResetAttempt(user);
      throw new UnauthorizedException('api.user.token.invalid');
    }

    return { message: 'api.password.reset.code.valid' };
  }

  async resetPassword(email: string, code: string, password: string) {
    const user = await this.getUserWithValidResetCode(email);
    const isValid = compareSync(code, user.recoverToken as string);

    if (!isValid) {
      await this.registerInvalidResetAttempt(user);
      throw new UnauthorizedException('api.user.token.invalid');
    }

    await this.userService.updatePassword(user.id, password);
    user.mustChangePassword = false;

    this.logger.log('Senha redefinida com sucesso!!');
    return this.buildSession(user, email);
  }

  async changePassword(
    authUser: AuthUser,
    currentPassword: string | undefined,
    newPassword: string,
  ) {
    const user = await this.userService.findByIdWithRoles(authUser.id);
    if (!user) {
      throw new NotFoundException('api.user.not.found');
    }

    if (!user.mustChangePassword) {
      if (
        !currentPassword ||
        !user.password ||
        !compareSync(currentPassword, user.password)
      ) {
        throw new UnauthorizedException('api.password.current.invalid');
      }

      if (compareSync(newPassword, user.password)) {
        throw new BadRequestException('api.password.same');
      }
    }

    await this.userService.updatePassword(user.id, newPassword);
    user.mustChangePassword = false;

    this.logger.log('Senha alterada com sucesso!!');
    return this.buildSession(user, user.email);
  }

  private buildSession(user: User, email: string) {
    const roleNames = resolveUserRoles(user.roles);
    if (!roleNames.length) {
      this.logger.warn('Cargos do usuário não definidos');
      throw new UnauthorizedException('api.user.role.not.defined');
    }

    const mustChangePassword = Boolean(user.mustChangePassword);

    const payload = {
      sub: user.id,
      email,
      name: user.name,
      roles: roleNames,
      mustChangePassword,
    };

    return {
      token: this.jwtService.sign(payload),
      userData: {
        id: user.id,
        email,
        name: user.name,
        roles: roleNames,
        mustChangePassword,
      },
    };
  }

  private async getUserWithValidResetCode(email: string) {
    const user = await this.userService.findByEmail(email);

    if (!user.recoverToken || !user.recoverTokenExpiresAt) {
      throw new UnauthorizedException('api.user.token.invalid');
    }

    const expiresAt = new Date(user.recoverTokenExpiresAt).getTime();
    if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
      await this.userService.clearResetCode(user.id);
      throw new UnauthorizedException('api.user.token.expired');
    }

    return user;
  }

  private async registerInvalidResetAttempt(user: User) {
    const attempts = (user.recoverTokenAttempts ?? 0) + 1;

    if (attempts >= MAX_RESET_ATTEMPTS) {
      await this.userService.clearResetCode(user.id);
      this.logger.warn(
        `Código de recuperação bloqueado por excesso de tentativas: ${user.email}`,
      );
      return;
    }

    await this.userService.incrementResetAttempts(user.id, attempts);
  }
}
