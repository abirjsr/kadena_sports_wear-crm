import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { query } from "./db.js";

export const signToken = (user) => {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    config.jwtSecret,
    { expiresIn: "7d" }
  );
};

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Missing authorization token." });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const result = await query(
      "SELECT id, name, email, role, created_at FROM users WHERE id = $1",
      [payload.sub]
    );

    if (!result.rows[0]) {
      return res.status(401).json({ message: "Invalid authorization token." });
    }

    req.user = result.rows[0];
    next();
  } catch {
    return res.status(401).json({ message: "Invalid authorization token." });
  }
};
