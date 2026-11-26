require("./config");
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const db = require("./db");
const authRoutes = require("./routes/auth");
const studentRoutes = require("./routes/student");
const staffRoutes = require("./routes/staff");
const abuseRoutes = require("./routes/abuse");
const leaderboardRoutes = require("./routes/leaderboard");
const profileRoutes = require("./routes/profile");
const migrate = require("./migrate");
const {
  loginLimiter, ratingLimiter, apiLimiter, securityHeaders, checkSecrets,
} = require("./middleware/security");

checkSecrets();

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);  // IP المستخدم الحقيقي ورا Render

const allowed = (process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors(allowed.length ? { origin: allowed } : {}));

app.use(securityHeaders);
app.use(express.json({ limit: "10kb" }));

app.use("/api", apiLimiter);
app.use("/api/auth/login", loginLimiter);
app.post("/api/ratings", ratingLimiter);

// Frontend/dist إذا انبنى، وإلا public القديم
const frontendDist = path.join(__dirname, "..", "..", "Frontend", "dist");
const hasFrontend = fs.existsSync(path.join(frontendDist, "index.html"));
app.use(express.static(hasFrontend ? frontendDist : path.join(__dirname, "..", "public")));

app.get("/hello", (req, res) => {
  res.json({ message: "السيرفر شغال!" });
});

app.get("/api/health/db", async (req, res) => {
  try {
    const users = await db.query("SELECT COUNT(*) FROM users");
    const labels = await db.query("SELECT COUNT(*) FROM labels");
    res.json({
      database: "connected",
      users: Number(users.rows[0].count),
      labels: Number(labels.rows[0].count),
    });
  } catch (err) {
    res.status(500).json({ database: "error", code: err.code, error: err.message, details: String(err.errors || err) });
  }
});

app.use("/api/auth", authRoutes);

// لازم تكون قبل /api/staff
app.use("/api/staff/abuse", abuseRoutes);

app.use("/api/staff", staffRoutes);

app.use("/api", leaderboardRoutes);

app.use("/api", profileRoutes);

app.use("/api", studentRoutes);

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

if (hasFrontend) {
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Request is too large" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const PORT = process.env.PORT || 3000;

migrate()
  .then(() => {
    const server = app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`❌ Port ${PORT} is already used by another program.`);
        console.error("   Set a free port in the project's .env, e.g.  PORT=3001");
      } else {
        console.error("❌ Server failed to start:", err.message);
      }
      process.exit(1);
    });
  })
  .catch((err) => {
    console.error("❌ Database update failed:", err.message);
    if (err.code === "ECONNREFUSED") {
      console.error("   Is the database running? Start it with: docker compose up -d db");
    } else if (err.code === "28P01") {
      console.error("   Wrong database password. POSTGRES_PASSWORD must match the one the database was created with.");
    }
    process.exit(1);
  });
