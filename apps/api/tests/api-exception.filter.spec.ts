import { ArgumentsHost, BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { ApiExceptionFilter } from "../src/common/filters/api-exception.filter";

function createMockHost(requestId?: string) {
  const jsonSpy = vi.fn();
  const statusSpy = vi.fn().mockReturnValue({ json: jsonSpy });
  const setHeaderSpy = vi.fn();

  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status: statusSpy, setHeader: setHeaderSpy }),
      getRequest: () => ({ headers: requestId ? { "x-request-id": requestId } : {} }),
    }),
  } as unknown as ArgumentsHost;

  return { host, statusSpy, jsonSpy, setHeaderSpy };
}

describe("ApiExceptionFilter", () => {
  const filter = new ApiExceptionFilter();

  it("formats ZodError into uniform VALIDATION_ERROR envelope", () => {
    const { host, statusSpy, jsonSpy } = createMockHost("req_abc");
    const err = new ZodError([]);
    filter.catch(err, host);

    expect(statusSpy).toHaveBeenCalledWith(400);
    expect(jsonSpy).toHaveBeenCalledWith({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request payload failed schema validation.",
        details: { issues: [] },
        requestId: "req_abc",
        retryable: false,
      },
    });
  });

  it("preserves custom HttpException error codes cleanly", () => {
    const { host, statusSpy, jsonSpy } = createMockHost();
    filter.catch(
      new BadRequestException({ code: "INVALID_CONTEXT", message: "Unknown learning context." }),
      host
    );

    expect(statusSpy).toHaveBeenCalledWith(400);
    expect(jsonSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          code: "INVALID_CONTEXT",
          message: "Unknown learning context.",
          retryable: false,
        }),
      })
    );
  });
});
