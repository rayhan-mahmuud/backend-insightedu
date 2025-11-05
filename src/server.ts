import { buildApp } from "./app";
// import { connectDatabase } from './config/database';
import { env } from "./config/env";
import { logger } from "./utils/logger";

async function start() {
  try {
    // Connect to database
    // await connectDatabase();

    // Build Fastify app
    const app = await buildApp();

    // Start server
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    app.log.info(`
    ==================================================
    |                                                |
    |   Insight EDU ERP Server Started               |
    |                                                |
    |   Environment: ${env.NODE_ENV.padEnd(32)}|
    |   Port: ${String(env.PORT).padEnd(39)}|
    |   Host: ${env.HOST.padEnd(39)}|
    |                                                |
    |   API Docs: http://${env.HOST}:${env.PORT}/docs${" ".repeat(11)}|
    |   Health: http://${env.HOST}:${env.PORT}/health${" ".repeat(11)}|
    |                                                |
    ==================================================
    `);
  } catch (error) {
    logger.error({ error }, "Failed to start server");
    process.exit(1);
  }

  process.on("uncaughtException", (error) => {
    logger.error({ error }, "Uncaught Exception");
    process.exit(1);
  });

  process.on("unhandledRejection", (reason, promise) => {
    logger.error(
      {
        reason: reason instanceof Error ? reason.message : reason,
        promise: String(promise),
      },
      "Unhandled Rejection"
    );
    process.exit(1);
  });
}

start();
