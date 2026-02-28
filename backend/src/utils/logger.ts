import { Request, Response, NextFunction } from 'express';

enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

function timestamp(): string {
  return new Date().toISOString();
}

function formatLog(level: LogLevel, category: string, message: string, meta?: Record<string, any>): string {
  const base = `[${timestamp()}] [${level}] [${category}] ${message}`;
  return meta ? `${base} ${JSON.stringify(meta)}` : base;
}

export const logger = {
  info(category: string, message: string, meta?: Record<string, any>) {
    console.log(formatLog(LogLevel.INFO, category, message, meta));
  },
  warn(category: string, message: string, meta?: Record<string, any>) {
    console.warn(formatLog(LogLevel.WARN, category, message, meta));
  },
  error(category: string, message: string, meta?: Record<string, any>) {
    console.error(formatLog(LogLevel.ERROR, category, message, meta));
  },
};

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, originalUrl, ip } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const level = statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO;
    const msg = `${method} ${originalUrl} ${statusCode} ${duration}ms`;
    const meta: Record<string, any> = { ip, duration, statusCode };

    if (method === 'POST' || method === 'PUT') {
      meta.body = sanitizeBody(req.body);
    }

    if (statusCode >= 400) {
      console.warn(formatLog(level, 'REQUEST', msg, meta));
    } else {
      console.log(formatLog(level, 'REQUEST', msg, meta));
    }
  });

  next();
}

function sanitizeBody(body: any): any {
  if (!body) return undefined;
  const sanitized = { ...body };
  const sensitiveKeys = ['password', 'token', 'secret', 'apiKey'];
  for (const key of sensitiveKeys) {
    if (sanitized[key]) sanitized[key] = '***';
  }
  return sanitized;
}
