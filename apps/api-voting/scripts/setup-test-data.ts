import { sql } from "../src/db/client";
import { createHash, randomBytes } from "node:crypto";

async function main() {
  console.log("Seeding test data...");

  // 1. Create Test User
  const userId = crypto.randomUUID();
  const sessionToken = "test-token-123";
  const tokenHash = createHash("sha256").update(sessionToken).digest("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 1 day

  // Insert user if not simple (just minimal fields)
  // Check schema for required fields
  // full_name_ar, password_hash, national_id_hash, national_id_last4, birth_date
  await sql`
    INSERT INTO users (id, full_name_ar, email, password_hash, national_id_hash, national_id_last4, birth_date, role)
    VALUES (
      ${userId}, 
      'Test User', 
      'test@example.com', 
      'hash', 
      ${crypto.randomUUID()}, 
      '1234', 
      '2000-01-01', 
      'user'
    )
    ON CONFLICT DO NOTHING
  `;

  // Create Session
  await sql`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (${userId}, ${tokenHash}, ${expiresAt})
    ON CONFLICT (user_id) DO UPDATE 
    SET token_hash = ${tokenHash}, expires_at = ${expiresAt}
  `;

  console.log(`User created. Cookie: session_token=${sessionToken}`);

  // 2. Create Poll
  const pollId = crypto.randomUUID();
  await sql`
    INSERT INTO polls (id, title, description, vote_type, status, created_by)
    VALUES (${pollId}, 'Test Poll Application', 'Testing the API', 'single_choice', 'open', ${userId})
  `;

  // 3. Create Options
  const opt1 = crypto.randomUUID();
  const opt2 = crypto.randomUUID();
  await sql`
    INSERT INTO poll_options (id, poll_id, label, sort_order)
    VALUES 
    (${opt1}, ${pollId}, 'Option A', 0),
    (${opt2}, ${pollId}, 'Option B', 1)
  `;

  console.log("\nTest Data Created:");
  console.log(`Poll ID: ${pollId}`);
  console.log(`Option A: ${opt1}`);
  console.log(`Option B: ${opt2}`);
  console.log(`Curl Command:`);
  console.log(`curl -X POST http://localhost:3001/api/votes \\
  -H "Cookie: session_token=${sessionToken}" \\
  -H "Content-Type: application/json" \\
  -d '{"pollId": "${pollId}", "voteType": "single_choice", "optionId": "${opt1}"}'`);

  await sql.end();
}

main().catch(console.error);
