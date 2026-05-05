import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import { requireAuth, signToken } from "./auth.js";
import { config } from "./config.js";
import { query } from "./db.js";
import { syncDatabase } from "./schema.js";
import inventoryRoutes from './routes/inventory.js';
import projectRoutes from './routes/projects.js';
import customerRoutes from './routes/customers.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const result = await query(
    "SELECT id, name, email, password_hash, role FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);

  if (!passwordMatches) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken(user);

  res.json({
    message: "Login successful",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

app.get("/api/user", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post("/api/logout", requireAuth, (req, res) => {
  res.json({ message: "Logged out!" });
});

// Mount resource routes
app.use('/api', inventoryRoutes);
app.use('/api', projectRoutes);
app.use('/api', customerRoutes);

syncDatabase()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`API server running at http://127.0.0.1:${config.port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start API server:", error);
    process.exit(1);
  });
