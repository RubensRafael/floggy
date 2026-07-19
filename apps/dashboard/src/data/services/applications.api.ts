import type {
  ApplicationResponseDto,
  ApplicationSummaryResponseDto,
} from '@repo/shared';
import { responseHandler } from '../helpers/responseHandler';

export function listApplications() {
  return responseHandler<ApplicationSummaryResponseDto[]>('/applications', {
    method: 'GET',
  });
}

// Upsert: calling this again for an existing applicationId rotates its secret.
export function createApplication(applicationId: string) {
  return responseHandler<ApplicationResponseDto>('/applications', {
    method: 'POST',
    body: { applicationId },
  });
}
