import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { ApiErrorEnvelope } from "@simex/types";
import type { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const headerReqId = req.headers["x-request-id"];
    const requestId =
      typeof headerReqId === "string" && headerReqId.trim().length > 0
        ? headerReqId
        : `req_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = "INTERNAL_SERVER_ERROR";
    let message = "An unexpected error occurred.";
    let details: Record<string, unknown> | undefined;
    let retryable = false;

    if (exception instanceof ZodError) {
      status = HttpStatus.BAD_REQUEST;
      code = "VALIDATION_ERROR";
      message = "Request payload failed schema validation.";
      details = { issues: exception.issues };
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "string") {
        message = body;
      } else if (body && typeof body === "object") {
        const obj = body as Record<string, unknown>;
        if (typeof obj.code === "string") code = obj.code;
        if (typeof obj.message === "string") message = obj.message;
        else if (Array.isArray(obj.message)) message = obj.message.join("; ");
        if (obj.details && typeof obj.details === "object") {
          details = obj.details as Record<string, unknown>;
        }
      }
      if (code === "INTERNAL_SERVER_ERROR") {
        code = status === HttpStatus.NOT_FOUND ? "NOT_FOUND" : `HTTP_${status}`;
      }
      retryable = status >= 500;
    } else {
      retryable = true;
    }

    const envelope: ApiErrorEnvelope = {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
        requestId,
        retryable,
      },
    };

    res.setHeader("x-request-id", requestId);
    res.status(status).json(envelope);
  }
}
