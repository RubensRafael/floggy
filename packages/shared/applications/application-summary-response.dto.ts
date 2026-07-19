export class ApplicationSummaryResponseDto {
  applicationId: string;
  flagCount: number;

  constructor(data: { applicationId: string; flagCount: number }) {
    this.applicationId = data.applicationId;
    this.flagCount = data.flagCount;
  }
}
