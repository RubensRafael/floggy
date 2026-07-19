import { responseHandler } from '../helpers/responseHandler';

export function login(password: string) {
  return responseHandler<{ ok: true }>('/auth/login', {
    method: 'POST',
    body: { password },
  });
}

export function logout() {
  return responseHandler<{ ok: true }>('/auth/logout', { method: 'POST' });
}
