import type { FlagRule, SetFlagInput } from '@repo/shared';
import { responseHandler } from '../helpers/responseHandler';

export function listFlags(applicationId: string) {
  return responseHandler<Record<string, FlagRule>>(
    `/flags?applicationId=${encodeURIComponent(applicationId)}`,
    { method: 'GET' },
  );
}

export function setFlag(input: SetFlagInput) {
  return responseHandler<{ ok: true }>('/flags', {
    method: 'POST',
    body: input,
  });
}
