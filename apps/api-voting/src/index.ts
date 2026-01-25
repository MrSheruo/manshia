import { app } from "./app";
import { logger } from "./logger";
import { sql } from "./db/client";

const port = process.env.PORT || 3010;
const hostname = process.env.HOST || "0.0.0.0";

app.listen({ port, hostname });

logger.info(
  `🦊 Voting Service is running at ${app.server?.hostname}:${app.server?.port}`,
);

// Graceful Shutdown
process.on("SIGINT", async () => {
  logger.info("Shutting down...");
  await sql.end();
  process.exit(0);
});
