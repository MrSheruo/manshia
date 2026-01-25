import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { voteRoutes } from "./routes/votes";
import { adminRoutes } from "./routes/admin";
import { logger } from "./logger";

const corsClientOrigin =
  process.env.CORS_CLIENT_ORIGIN || "http://localhost:3000";
const corsOrigins = corsClientOrigin
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const app = new Elysia()
  .use(cors({ origin: corsOrigins, credentials: true }))
  .onError(({ code, error, set }) => {
    logger.error(error, `Error caught: ${code}`);

    if (code === "VALIDATION") {
      return {
        success: false,
        error: { code: "INVALID_INPUT", message: "Validation error" },
      };
    }

    // If it's a known error shape (thrown by us)
    if (typeof error === "object" && error !== null && "success" in error) {
      return error;
    }

    return {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message:
          process.env.NODE_ENV === "production"
            ? "Internal Server Error"
            : (error as any).message,
      },
    };
  })
  .get("/health", () => ({ status: "ok" }))
  .group("/api", (app) => app.use(voteRoutes).use(adminRoutes));
