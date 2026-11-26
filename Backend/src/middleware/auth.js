const jwt = require("jsonwebtoken");

function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "You must be logged in" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function requireStaff(req, res, next) {
  if (req.user.role !== "STAFF") {
    return res.status(403).json({ error: "Staff only" });
  }
  next();
}

function requireStudent(req, res, next) {
  if (req.user.role !== "STUDENT") {
    return res.status(403).json({ error: "Students only" });
  }
  next();
}

module.exports = { requireLogin, requireStaff, requireStudent };
