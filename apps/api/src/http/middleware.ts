import type { ErrorRequestHandler, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { AppError, errors } from '../domain/errors.js';
import type { Role, User } from '../domain/types.js';
import type { AuthService } from '../services/auth-service.js';

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw errors.validation(result.error.issues[0]?.message ?? 'Nieprawidłowe dane.');
}

export const currentUser = (res: Response): User => res.locals['user'] as User;

export function requireAuth(auth: AuthService): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw errors.unauthorized();
    res.locals['user'] = auth.authenticate(token);
    next();
  };
}

export function requireRole(role: Role): RequestHandler {
  return (_req, res, next) => {
    if (currentUser(res).role !== role) throw errors.forbidden();
    next();
  };
}

export const notFoundHandler: RequestHandler = () => {
  throw errors.notFound();
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ code: err.code, message: err.message });
    return;
  }
  // body-parser zgłasza niepoprawny JSON jako błąd 4xx.
  if (err?.status >= 400 && err?.status < 500) {
    res.status(err.status).json({ code: 'VALIDATION_ERROR', message: 'Nieprawidłowe żądanie.' });
    return;
  }
  console.error(err);
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Wystąpił błąd serwera.' });
};
