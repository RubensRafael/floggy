export class ApplicationResponseDto {
  applicationId: string;
  secretKey: string;

  constructor(data: { applicationId: string; secretKey: string }) {
    this.applicationId = data.applicationId;
    this.secretKey = data.secretKey;
  }
}
