import dotenv from "dotenv";

// Load environment variables
dotenv.config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  MONGO_URI: string;

  // OAuth
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;

  // JWT & Session
  JWT_SECRET: string;
  SESSION_SECRET: string;

  // URLs
  BACKEND_URL: string;
  FRONTEND_URL: string;

  // Email (optional)
  SMTP_HOST?: string;
  SMTP_PORT?: number;
  SMTP_SECURE?: boolean;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  EMAIL_FROM?: string;
}

const getEnvVariable = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (!value && !defaultValue) {
    throw new Error(`Environment variable ${key} is not set`);
  }
  return value || defaultValue!;
};

export const env: EnvConfig = {
  PORT: parseInt(process.env.PORT || "4000", 10),
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGO_URI: getEnvVariable("MONGO_URI"),

  // OAuth
  GITHUB_CLIENT_ID: getEnvVariable("GITHUB_CLIENT_ID"),
  GITHUB_CLIENT_SECRET: getEnvVariable("GITHUB_CLIENT_SECRET"),
  GOOGLE_CLIENT_ID: getEnvVariable("GOOGLE_CLIENT_ID"),
  GOOGLE_CLIENT_SECRET: getEnvVariable("GOOGLE_CLIENT_SECRET"),

  // JWT & Session
  JWT_SECRET: getEnvVariable("JWT_SECRET"),
  SESSION_SECRET: getEnvVariable("SESSION_SECRET"),

  // URLs
  BACKEND_URL: getEnvVariable("BACKEND_URL", "http://localhost:4000"),
  FRONTEND_URL: getEnvVariable("FRONTEND_URL", "http://localhost:3000"),

  // Email (optional)
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  EMAIL_FROM: process.env.EMAIL_FROM,
};
