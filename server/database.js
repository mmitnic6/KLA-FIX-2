const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "kampala-fix.db");

const db = new sqlite3.Database(dbPath, (error) => {
  if (error) {
    console.error("Database connection error:", error.message);
  } else {
    console.log("🗄️ Kampala Fix database connected!");
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      issue TEXT NOT NULL,
      location TEXT NOT NULL,
      division TEXT DEFAULT 'Central',
      status TEXT DEFAULT 'Pending',
      officerId TEXT,
      createdAt TEXT NOT NULL
    )
  `);
});

module.exports = db;
module.exports = db;
db.run(`
  CREATE TABLE IF NOT EXISTS officers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    phone TEXT,
    status TEXT DEFAULT 'Available'
  )
`);
db.get(
  "SELECT COUNT(*) AS count FROM officers",
  (error, result) => {
    if (error) {
      console.error("Failed to check officers:", error.message);
      return;
    }

    if (result.count === 0) {
      const insertOfficer = db.prepare(`
        INSERT INTO officers (name, role, phone, status)
        VALUES (?, ?, ?, ?)
      `);

      insertOfficer.run(
        "John Ssenyonga",
        "Roads Officer",
        "+256700000001",
        "Available"
      );

      insertOfficer.run(
        "Sarah Namusoke",
        "Drainage Officer",
        "+256700000002",
        "Available"
      );

      insertOfficer.run(
        "David Okello",
        "Field Officer",
        "+256700000003",
        "Available"
      );

      insertOfficer.finalize();

      console.log("👮 Default officers created!");
    }
  }
);