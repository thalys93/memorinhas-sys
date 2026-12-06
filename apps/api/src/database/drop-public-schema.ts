import dataSource from '../../database/ormconfig';

async function main(): Promise<void> {
  try {
    if (process.env.NODE_ENV && process.env.NODE_ENV !== 'development') {
      console.error('db:drop is only allowed when NODE_ENV is development');
      process.exitCode = 1;
      return;
    }

    await dataSource.initialize();
    await dataSource.query('DROP SCHEMA IF EXISTS public CASCADE');
    await dataSource.query('CREATE SCHEMA public');
    await dataSource.query('GRANT ALL ON SCHEMA public TO CURRENT_USER');
    await dataSource.query('GRANT ALL ON SCHEMA public TO public');
    console.log('Public schema dropped');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

void main();
