import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import type { Response } from 'express';
import { ZodError } from 'zod';
import { FromZodErr, Err } from './err';
import { appEnv } from '../config/env';

@Catch(ZodError)
export class ZodErrorFilter implements ExceptionFilter {
  catch(error: ZodError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const err = FromZodErr(error);
    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      details: err.details,
      fields: err.fields,
    });
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof Err) {
      response.status(exception.status).json({
        statusCode: exception.status,
        details: exception.details,
        fields: exception.fields,
      });
    } else if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json({
        statusCode: exception.getStatus(),
        details: [exception.message],
        fields: {},
      });
    } else if (exception instanceof ZodError) {
      const err = FromZodErr(exception);
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        details: err.details,
        fields: err.fields,
      });
    } else {
      console.error('Unhandled exception:', exception);
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        details: [
          appEnv.NODE_ENV === 'development'
            ? exception.message
            : 'Internal server error',
        ],
        fields: {},
      });
    }
  }
}
