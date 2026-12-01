import { Elysia } from "elysia";
import { AppError } from "../errors/app-error";

export const errorPlugin = new Elysia({ name: "error-handler" })
  .error({ AppError })
  .onError({ as: "global" }, ({ code, error, set }) => {
    set.headers["content-type"] = "application/json";

    if (error instanceof AppError) {
      set.status = error.statusCode;
      return {
        error: error.code,
        message: error.message,
        statusCode: error.statusCode,
      };
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        error: "VALIDATION_ERROR",
        message: error instanceof Error ? error.message : "Validation error",
        statusCode: 400,
      };
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        error: "NOT_FOUND",
        message: "Endpoint tidak ditemukan",
        statusCode: 404,
      };
    }

    console.error(
      "[error]",
      code,
      error instanceof Error ? error.message : error,
    );
    set.status = 500;
    const isProd = process.env.NODE_ENV === "production";
    return {
      error: "INTERNAL_ERROR",
      message: isProd
        ? "Terjadi kesalahan server"
        : error instanceof Error
          ? error.message
          : "Terjadi kesalahan server",
      statusCode: 500,
      ...(!isProd && {
        details: error instanceof Error ? error.stack : String(error),
      }),
    };
  });
