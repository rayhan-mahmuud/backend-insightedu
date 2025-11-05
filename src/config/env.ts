import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.string().transform(Number).default(3000),
  HOST: z.string().default("0.0.0.0"),

  DB_HOST: z.string(),
  DB_PORT: z.string().transform(Number).default(5432),
  DB_NAME: z.string(),
  DB_USER: z.string(),
  DB_PASSWORD: z.string(),
  DB_SSL: z
    .string()
    .transform((val) => val === "true")
    .default(false),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("24h"),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

  SMTP_HOST: z.string(),
  SMTP_PORT: z.string().transform(Number),
  SMTP_SECURE: z
    .string()
    .transform((val) => val === "true")
    .default(false),
  SMTP_USER: z.string().email(),
  SMTP_PASSWORD: z.string(),
  SMTP_FROM: z.string().email(),

  UPLOAD_DIR: z.string().default("./uploads"),
  MAX_FILE_SIZE: z.string().transform(Number).default(10485760),
  ALLOWED_FILE_TYPES: z.string().default("pdf,doc,docx,xls,xlsx,jpg,jpeg,png"),

  RATE_LIMIT_MAX: z.string().transform(Number).default(100),
  RATE_LIMIT_TIMEWINDOW: z.string().transform(Number).default(60000),

  CORS_ORIGIN: z.string(),
  CORS_CREDENTIALS: z
    .string()
    .transform((val) => val === "true")
    .default(true),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),
});

export const env = envSchema.parse(process.env);

export type Env = z.infer<typeof envSchema>;
