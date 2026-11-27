import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "SLOT_CLOSED"
  | "SLOT_TAKEN"
  | "SLOT_CLOSED_TO_JOINERS"
  | "SLOT_FULL"
  | "PHONE_ALREADY_BOOKED_GAME"
  | "PHONE_TIME_CONFLICT"
  | "RATE_LIMITED"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "SERVER_ERROR";

export const ERROR_HTTP_STATUS: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  SLOT_CLOSED: 409,
  SLOT_TAKEN: 409,
  SLOT_CLOSED_TO_JOINERS: 409,
  SLOT_FULL: 409,
  PHONE_ALREADY_BOOKED_GAME: 409,
  PHONE_TIME_CONFLICT: 409,
  RATE_LIMITED: 429,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  SERVER_ERROR: 500,
};

export interface ApiErrorPayload {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string>,
  extraHeaders?: Record<string, string>,
): NextResponse<ApiErrorPayload> {
  const status = ERROR_HTTP_STATUS[code] ?? 500;
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    },
  );
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
