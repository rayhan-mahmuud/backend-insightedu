import { buildApp } from './app';
import env from '@/config/env';
import { logger } from '@/utils/logger';

async function start() {
  try {
    const app = await buildApp();

    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    app.log.info(`Server is running on http://${env.HOST}:${env.PORT}`);
    app.log.info(`API Documentation: http://${env.HOST}:${env.PORT}/docs`);
    app.log.info(`Health Check: http://${env.HOST}:${env.PORT}/health`);
    app.log.info(`Environment: ${env.NODE_ENV}`);

    // Graceful shutdown
    const signals = ['SIGINT', 'SIGTERM'];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        app.log.info(`${signal} received, closing server gracefully...`);
        await app.close();
        process.exit(0);
      });
    });
  } catch (error) {
    logger.error(error, 'Error starting server:');
    process.exit(1);
  }
}

start();
