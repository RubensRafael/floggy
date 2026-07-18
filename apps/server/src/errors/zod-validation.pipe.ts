import type { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
import z from 'zod';
import { FromZodErr, SimpleErr } from './err';

export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodType) {}

  transform(value: unknown) {
    try {
      return this.schema.parse(value);
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        throw FromZodErr(error);
      }
      throw SimpleErr('Validation failed');
    }
  }
}
