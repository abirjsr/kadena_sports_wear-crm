import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

export const config = {
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || "change-this-local-dev-secret",
  port: Number(process.env.API_PORT || 5000),
  seedUser: {
    name: process.env.SEED_USER_NAME || "Admin",
    email: process.env.SEED_USER_EMAIL,
    password: process.env.SEED_USER_PASSWORD,
    role: process.env.SEED_USER_ROLE || "Admin",
  },
};

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required.");
}
