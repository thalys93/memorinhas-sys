import { In, MigrationInterface, QueryRunner } from 'typeorm';
import { appConfig } from '../../config/app.config';
import { ProductAttributeFieldType } from '../../enums/ProductAttributeFieldType';
import { Roles } from '../../enums/Roles';
import { ProductAttributeField } from '../../product-attribute-fields/entities/product-attribute-field.entity';
import { ProductType } from '../../product-types/entities/product-type.entity';
import { Role } from '../../roles/entities/role.entity';
import { Store } from '../../store/entities/store.entity';
import { User } from '../../user/entities/user.entity';

const SYSTEM_ADMIN_ROLES = [Roles.Admin, Roles.Developer];

const PRODUCT_TYPES_SEED = [
  { name: 'Kit', isCustomizable: true },
  { name: 'Acessório', isCustomizable: false },
  { name: 'Mateiras', isCustomizable: false },
  { name: 'Bolsas', isCustomizable: false },
  { name: 'Outros', isCustomizable: false },
];

const PRODUCT_ATTRIBUTE_FIELDS_SEED: Array<{
  name: string;
  type: ProductAttributeFieldType;
  options?: string[];
  sortOrder: number;
}> = [
  {
    name: 'Material',
    type: ProductAttributeFieldType.Text,
    sortOrder: 1,
  },
  {
    name: 'Cores',
    type: ProductAttributeFieldType.ColorList,
    sortOrder: 2,
  },
  {
    name: 'Resistente à água',
    type: ProductAttributeFieldType.Boolean,
    sortOrder: 3,
  },
  {
    name: 'Medida (cm)',
    type: ProductAttributeFieldType.Number,
    sortOrder: 4,
  },
  {
    name: 'Observação',
    type: ProductAttributeFieldType.Text,
    sortOrder: 5,
  },
  {
    name: 'Tamanhos',
    type: ProductAttributeFieldType.Select,
    options: ['P', 'M', 'G', 'GG'],
    sortOrder: 6,
  },
  {
    name: 'Quantidade',
    type: ProductAttributeFieldType.Number,
    sortOrder: 7,
  },
];

export class SeedInitialData1796580000000 implements MigrationInterface {
  name = 'SeedInitialData1796580000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.seedRoles(queryRunner);
    await this.seedSystemAdmin(queryRunner);
    await this.seedCanonicalStore(queryRunner);
    await this.seedProductTypes(queryRunner);
    await this.seedProductAttributeFields(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const attributeFieldsRepo = queryRunner.manager.getRepository(
      ProductAttributeField,
    );
    for (const seed of PRODUCT_ATTRIBUTE_FIELDS_SEED) {
      await attributeFieldsRepo.delete({ name: seed.name });
    }

    const productTypesRepo = queryRunner.manager.getRepository(ProductType);
    for (const seed of PRODUCT_TYPES_SEED) {
      await productTypesRepo.delete({ name: seed.name });
    }

    const storeRepo = queryRunner.manager.getRepository(Store);
    await storeRepo.delete({ brand_url: appConfig.storeBrandUrl });

    const adminEmail = process.env.SYSTEM_ADMIN_EMAIL?.trim();
    if (adminEmail) {
      const usersRepo = queryRunner.manager.getRepository(User);
      await usersRepo.delete({ email: adminEmail });
    }

    const rolesRepo = queryRunner.manager.getRepository(Role);
    for (const role of Object.values(Roles)) {
      await rolesRepo.delete({ name: role });
    }
  }

  private async seedRoles(queryRunner: QueryRunner): Promise<void> {
    const rolesRepository = queryRunner.manager.getRepository(Role);

    for (const role of Object.values(Roles)) {
      const existingRole = await rolesRepository.findOneBy({
        name: role,
      });
      if (!existingRole) {
        await rolesRepository.insert({ name: role });
      }
    }
  }

  private async seedSystemAdmin(queryRunner: QueryRunner): Promise<void> {
    const email = process.env.SYSTEM_ADMIN_EMAIL?.trim();
    const password = process.env.SYSTEM_ADMIN_PASSWORD;
    const name = process.env.SYSTEM_ADMIN_NAME?.trim() || 'Admin Memorinhas';

    if (!email || !password) {
      return;
    }

    const usersRepository = queryRunner.manager.getRepository(User);
    const rolesRepository = queryRunner.manager.getRepository(Role);

    const adminRoles = await rolesRepository.find({
      where: { name: In(SYSTEM_ADMIN_ROLES) },
    });

    if (adminRoles.length !== SYSTEM_ADMIN_ROLES.length) {
      throw new Error(
        `Roles ${SYSTEM_ADMIN_ROLES.join(', ')} not found for system admin seed`,
      );
    }

    const existingUser = await usersRepository.findOne({
      where: { email },
      relations: ['roles'],
    });

    if (existingUser) {
      existingUser.roles = adminRoles;
      await usersRepository.save(existingUser);
      return;
    }

    const admin = usersRepository.create({
      name,
      email,
      password,
      roles: adminRoles,
      settings: {},
    });

    await usersRepository.save(admin);
  }

  private async seedCanonicalStore(queryRunner: QueryRunner): Promise<void> {
    const storeRepository = queryRunner.manager.getRepository(Store);
    const count = await storeRepository.count();

    if (count > 0) {
      return;
    }

    await storeRepository.insert({
      name: appConfig.storeName,
      brand_url: appConfig.storeBrandUrl,
      settings: {},
      sales: 0,
    });
  }

  private async seedProductTypes(queryRunner: QueryRunner): Promise<void> {
    const repository = queryRunner.manager.getRepository(ProductType);

    for (const seed of PRODUCT_TYPES_SEED) {
      const existing = await repository.findOneBy({ name: seed.name });
      if (!existing) {
        await repository.insert({
          name: seed.name,
          isCustomizable: seed.isCustomizable,
          active: true,
        });
      }
    }
  }

  private async seedProductAttributeFields(
    queryRunner: QueryRunner,
  ): Promise<void> {
    const repository = queryRunner.manager.getRepository(ProductAttributeField);

    for (const seed of PRODUCT_ATTRIBUTE_FIELDS_SEED) {
      const existing = await repository.findOneBy({ name: seed.name });
      if (!existing) {
        await repository.insert({
          name: seed.name,
          type: seed.type,
          options: seed.options ?? [],
          active: true,
          sortOrder: seed.sortOrder,
        });
      }
    }
  }
}
