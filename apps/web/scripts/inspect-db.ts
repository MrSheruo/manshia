import { sql } from "@/lib/db";

async function inspect() {
  try {
    console.log("--- Tables ---");
    const tables =
      await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`;
    console.log(tables.map((t) => t.table_name).join("\n"));

    console.log("\n--- Votes Columns ---");
    const columns = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'votes';
    `;
    columns.forEach((c) => console.log(`${c.column_name} (${c.data_type})`));
    console.log("\n--- Vote Single Choice Columns ---");
    const vsc = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vote_single_choice';
    `;
    vsc.forEach((c) => console.log(`${c.column_name} (${c.data_type})`));

    console.log("\n--- Vote Point Allocations Columns ---");
    const vpa = await sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vote_point_allocations';
    `;
    vpa.forEach((c) => console.log(`${c.column_name} (${c.data_type})`));
  } catch (err) {
    console.error("Error inspecting DB:", err);
  }
  process.exit(0);
}

inspect();
