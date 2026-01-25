import { Elysia } from "elysia";
import { authPlugin } from "../middleware/auth";
import { resetDatabase } from "../db/reset";
import { logger } from "../logger";

type ResetRequestBody = {
  reason?: string;
};

export const adminRoutes = new Elysia({ prefix: "/admin" })
  .use(authPlugin)
  .post("/reset-database", async ({ user, body, set }) => {
    logger.info(
      { userId: user?.id ?? null, role: user?.role ?? null },
      "Reset database request received",
    );
    if (!user) {
      set.status = 401;
      return { success: false, error: { code: "UNAUTHORIZED", message: "Login required" } };
    }

    if (user.role !== "super_admin") {
      set.status = 403;
      return {
        success: false,
        error: { code: "FORBIDDEN", message: "Super admin required" },
      };
    }

    try {
      const reason =
        body && typeof (body as ResetRequestBody).reason === "string"
          ? (body as ResetRequestBody).reason
          : "manual reset";

      logger.info(
        { userId: user.id, reason },
        "Reset database authorized",
      );

      await resetDatabase({ actorId: user.id, reason });

      return {
        success: true,
        message: "Database reset completed",
      };
    } catch (error) {
      logger.error(error, "Reset database failed");
      set.status = 500;
      return {
        success: false,
        error: { code: "RESET_FAILED", message: "Reset failed" },
      };
    }
  });
