import express from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

router.get('/customers', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM customers ORDER BY id');
  res.json(result.rows);
});

router.get('/customers/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM customers WHERE id = $1', [id]);
  res.json(result.rows[0]);
});

router.post('/customers', requireAuth, async (req, res) => {
  const { name, phone, address } = req.body;
  const result = await query('INSERT INTO customers (name, phone, address) VALUES ($1,$2,$3) RETURNING *', [name, phone, address]);
  res.json(result.rows[0]);
});

router.put('/customers/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { name, phone, address } = req.body;
  const result = await query('UPDATE customers SET name=$1, phone=$2, address=$3 WHERE id=$4 RETURNING *', [name, phone, address, id]);
  res.json(result.rows[0]);
});

router.delete('/customers/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM customers WHERE id=$1', [id]);
  res.json({ message: 'Deleted' });
});

export default router;
