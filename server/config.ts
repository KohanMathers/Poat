import path from 'node:path';

const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3000),
  dataDir: path.resolve(env.DATA_DIR ?? './data'),
  allowSignup: env.ALLOW_SIGNUP !== 'false',
  secureCookies: env.SECURE_COOKIES === 'true',
  maxUploadBytes: Number(env.MAX_UPLOAD_MB ?? 25) * 1024 * 1024,
  production: env.NODE_ENV === 'production',
};

export const paths = {
  db: path.join(config.dataDir, 'poat.db'),
  uploads: path.join(config.dataDir, 'uploads'),
  fonts: path.join(config.dataDir, 'fonts'),
  client: path.resolve(import.meta.dirname, '../dist'),
  templates: path.resolve(import.meta.dirname, 'templates'),
};
