const { Client } = require("pg");

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    const result = await client.query(
      "SELECT current_database() AS database, current_user AS username"
    );
    console.log("PostgreSQL bağlantısı başarılı!");
    console.log(result.rows[0]);

    const tables = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    console.log("Tablolar:", tables.rows.map(row => row.table_name));
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch(error => {
  console.error("Bağlantı başarısız:", error.message);
  process.exitCode = 1;
});
