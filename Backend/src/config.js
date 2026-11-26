// Backend/.env أول، بعدين .env الرئيسي (dotenv ما بيكتب فوق قيمة موجودة)
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });
dotenv.config({ path: path.join(__dirname, "..", "..", ".env"), quiet: true });

// افتراضياً: داتابيس docker compose المحلية
if (!process.env.DATABASE_URL) {
  const password = encodeURIComponent(process.env.POSTGRES_PASSWORD || "rank");
  const port = process.env.DB_PORT || 5432;
  process.env.DATABASE_URL = `postgres://rank:${password}@localhost:${port}/rank`;
}
