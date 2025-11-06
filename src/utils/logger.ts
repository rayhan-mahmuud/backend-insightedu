import env from '@/config/env';

// Export the logger configuration object for Fastify
export const loggerConfig = {
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  formatters: {
    level: (label: string) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: () => `,"time":"${new Date().toISOString()}"`,
};

// For places where you need a standalone logger instance (outside Fastify)
import pino from 'pino';
export const logger = pino(loggerConfig);

export default logger;
