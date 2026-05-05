import bcrypt from "bcryptjs";
import { config } from "./config.js";
import { query } from "./db.js";

export const syncDatabase = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(80) NOT NULL DEFAULT 'Admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS project_state (
      id SERIAL PRIMARY KEY,
      state_name VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS project (
      id SERIAL PRIMARY KEY,
      project_name VARCHAR(255) NOT NULL,
      total_floor INTEGER DEFAULT 0,
      total_unit INTEGER DEFAULT 0,
      per_floor_unit INTEGER DEFAULT 0,
      total_shop INTEGER DEFAULT 0,
      per_floor_shop INTEGER DEFAULT 0,
      address TEXT,
      state_id INTEGER REFERENCES project_state(id) ON DELETE SET NULL,
      budget NUMERIC DEFAULT 0,
      balance NUMERIC DEFAULT 0,
      is_completed BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS project_info (
      id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES project(id) ON DELETE CASCADE,
      info JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS inventory_category (
      id SERIAL PRIMARY KEY,
      category_name VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS inventory (
      id SERIAL PRIMARY KEY,
      product_name VARCHAR(255) NOT NULL,
      category_id INTEGER REFERENCES inventory_category(id) ON DELETE SET NULL,
      quantity INTEGER DEFAULT 0,
      price NUMERIC DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS inventory_purchase (
      id SERIAL PRIMARY KEY,
      vendor_id INTEGER,
      sub_total NUMERIC DEFAULT 0,
      discount NUMERIC DEFAULT 0,
      total NUMERIC DEFAULT 0,
      date DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS inventory_purchase_items (
      id SERIAL PRIMARY KEY,
      purchase_id INTEGER REFERENCES inventory_purchase(id) ON DELETE CASCADE,
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE SET NULL,
      quantity INTEGER DEFAULT 0,
      price NUMERIC DEFAULT 0
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS supply_inventory_project (
      id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES project(id) ON DELETE CASCADE,
      date DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS supply_inventory_project_items (
      id SERIAL PRIMARY KEY,
      supply_id INTEGER REFERENCES supply_inventory_project(id) ON DELETE CASCADE,
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE SET NULL,
      quantity INTEGER DEFAULT 0
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      address TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS project_employee_assign (
      id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES project(id) ON DELETE CASCADE,
      employee_id INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (project_id, employee_id)
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS employee_wage (
      id SERIAL PRIMARY KEY,
      project_id INTEGER REFERENCES project(id) ON DELETE CASCADE,
      employee_id INTEGER NOT NULL,
      amount NUMERIC DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  if (!config.seedUser.email || !config.seedUser.password) {
    return;
  }

  const passwordHash = await bcrypt.hash(config.seedUser.password, 10);

  await query(
    `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email)
      DO UPDATE SET
        name = EXCLUDED.name,
        password_hash = EXCLUDED.password_hash,
        role = EXCLUDED.role,
        updated_at = NOW();
    `,
    [
      config.seedUser.name,
      config.seedUser.email,
      passwordHash,
      config.seedUser.role,
    ]
  );
};
