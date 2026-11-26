import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./errors";

export function success(data, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function failure(error) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { success: false, error: "Validation failed", details: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) },
      { status: 400 }
    );
  }
  const status = error instanceof HttpError ? error.status : 500;
  if (status === 500) console.error("API error:", error);
  return NextResponse.json(
    { success: false, error: status === 500 ? "An unexpected server error occurred" : error.message },
    { status }
  );
}

export function withApi(handler) {
  return async function apiRoute(request, context) {
    try {
      return await handler(request, context);
    } catch (error) {
      return failure(error);
    }
  };
}

export async function readJson(request, schema) {
  let body;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON");
  }
  return schema.parse(body);
}
