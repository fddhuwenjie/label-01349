import { Request, Response, NextFunction } from 'express';
import winston from 'winston';

const { combine, timestamp, printf, colorize } = winston.format;

const isProduction = process.env.NODE_ENV === 'production';
const LOG_LEVEL = process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug');

const logFormat = printf(({ level, message, timestamp: ts, ...meta }) => {
  const category = meta.category || 'APP';
  const metaStr = Object.keys(meta).length > 1 ? ` ${JSON.stringify(meta)}` : '';
  return `[${ts}] [${level.toUpperCase()}] [${category}] ${message}${metaStr}`;
});

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: combine(
      ...(isProduction ? [] : [colorize()]),
      logFormat,
    ),
  }),
];

if (isProduction) {
  transports.push(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 10 * 1024 * 1024,     // 10MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10 * 1024 * 1024,
      maxFiles: 10,
    }),
  );
}

const winstonLogger = winston.createLogger({
  level: LOG_LEVEL,
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), logFormat),
  transports,
});

export const logger = {
  info(category: string, message: string, meta?: Record<string, any>) {
    winstonLogger.info(message, { category, ...meta });
  },
  warn(category: string, message: string, meta?: Record<string, any>) {
    winstonLogger.warn(message, { category, ...meta });
  },
  error(category: string, message: string, meta?: Record<string, any>) {
    winstonLogger.error(message, { category, ...meta });
  },
  debug(category: string, message: string, meta?: Record<string, any>) {
    winstonLogger.debug(message, { category, ...meta });
  },
};

function sanitizeBody(body: any): any {
  if (!body) return undefined;
  const sanitized = { ...body };
  const sensitiveKeys = ['password', 'token', 'secret', 'apiKey', 'code'];
  for (const key of sensitiveKeys) {
    if (sanitized[key]) sanitized[key] = '***';
  }
  return sanitized;
}

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, originalUrl, ip } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const msg = `${method} ${originalUrl} ${statusCode} ${duration}ms`;
    const meta: Record<string, any> = { ip, duration, statusCode };

    if (method === 'POST' || method === 'PUT') {
      meta.body = sanitizeBody(req.body);
    }

    if (statusCode >= 500) {
      logger.error('REQUEST', msg, meta);
    } else if (statusCode >= 400) {
      logger.warn('REQUEST', msg, meta);
    } else {
      logger.info('REQUEST', msg, meta);
    }
  });

  next();
}
