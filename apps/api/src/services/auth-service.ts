import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Db } from '../db.js';
import { errors } from '../domain/errors.js';
import type { User } from '../domain/types.js';

const TOKEN_TTL = '8h';

export class AuthService {
  readonly #db: Db;
  readonly #secret: string;

  constructor(db: Db, secret: string) {
    this.#db = db;
    this.#secret = secret;
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const row = this.#db
      .prepare('SELECT id, email, name, role, password_hash AS hash FROM users WHERE email = ?')
      .get(email.toLowerCase()) as (User & { hash: string }) | undefined;

    // Ten sam błąd dla złego e-maila i złego hasła: nie zdradzamy, które konta istnieją.
    if (!row || !(await bcrypt.compare(password, row.hash))) throw errors.invalidCredentials();

    const user: User = { id: row.id, email: row.email, name: row.name, role: row.role };
    const token = jwt.sign({}, this.#secret, { subject: String(user.id), expiresIn: TOKEN_TTL });
    return { token, user };
  }

  /** Rola pochodzi z bazy, a nie z tokenu, więc jej zmiana działa od razu. */
  authenticate(token: string): User {
    let userId: number;
    try {
      userId = Number(jwt.verify(token, this.#secret, { algorithms: ['HS256'] }).sub);
    } catch {
      throw errors.unauthorized();
    }
    const user = this.#db
      .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
      .get(userId) as User | undefined;
    if (!user) throw errors.unauthorized();
    return user;
  }
}
