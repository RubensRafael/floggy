import { HttpStatus } from '@nestjs/common';
import z from 'zod';

export class Err extends Error {
  details: string[];
  fields: Record<string, string[]>;
  status: HttpStatus;

  constructor(
    details: string[] = [],
    fields: Record<string, string[]> = {},
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super('Validation error');
    this.details = details;
    this.fields = fields;
    this.status = status;
  }

  toString(): string {
    const fieldParts = Object.entries(this.fields).map(
      ([key, msgs]) => `${key}: ${msgs.join(', ')}`,
    );
    return [...this.details, ...fieldParts].join('; ') || this.message;
  }
}

export function FromZodErr(error: z.ZodError): Err {
  const flattened = z.flattenError(error);
  return new Err(flattened.formErrors, flattened.fieldErrors);
}

export function SimpleErr(
  mainError: string,
  status: HttpStatus = HttpStatus.BAD_REQUEST,
): Err {
  return new Err([mainError], {}, status);
}
