import type { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
}

export interface ReqWithAuthUser extends Request {
  user: AuthUser;
}
