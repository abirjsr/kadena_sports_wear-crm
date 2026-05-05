import express from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

// Categories
router.get('/inventory_category', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM inventory_category ORDER BY id');
  res.json(result.rows);
});

router.get('/inventory_category/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM inventory_category WHERE id = $1', [id]);
  res.json(result.rows[0]);
});

router.post('/inventory_category', requireAuth, async (req, res) => {
  const { category_name } = req.body;
  const result = await query('INSERT INTO inventory_category (category_name) VALUES ($1) RETURNING *', [category_name]);
  res.json(result.rows[0]);
});

router.put('/inventory_category/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { category_name } = req.body;
  const result = await query('UPDATE inventory_category SET category_name = $1 WHERE id = $2 RETURNING *', [category_name, id]);
  res.json(result.rows[0]);
});

router.delete('/inventory_category/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM inventory_category WHERE id = $1', [id]);
  res.json({ message: 'Deleted' });
});

// Inventory
router.get('/inventory', requireAuth, async (req, res) => {
  const result = await query('SELECT i.*, c.category_name FROM inventory i LEFT JOIN inventory_category c ON i.category_id = c.id ORDER BY i.id');
  res.json(result.rows);
});

router.get('/inventory/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM inventory WHERE id = $1', [id]);
  res.json(result.rows[0]);
});

router.post('/inventory', requireAuth, async (req, res) => {
  const { product_name, category_id, quantity = 0, price = 0 } = req.body;
  const result = await query('INSERT INTO inventory (product_name, category_id, quantity, price) VALUES ($1,$2,$3,$4) RETURNING *', [product_name, category_id, quantity, price]);
  res.json(result.rows[0]);
});

router.put('/inventory/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { product_name, category_id, quantity, price } = req.body;
  const result = await query('UPDATE inventory SET product_name=$1, category_id=$2, quantity=$3, price=$4, updated_at=NOW() WHERE id=$5 RETURNING *', [product_name, category_id, quantity, price, id]);
  res.json(result.rows[0]);
});

router.delete('/inventory/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM inventory WHERE id=$1', [id]);
  res.json({ message: 'Deleted' });
});

// Inventory purchase
router.post('/inventory_purchase', requireAuth, async (req, res) => {
  const { vendor_id, sub_total, discount, total, inventory, date } = req.body;
  const result = await query('INSERT INTO inventory_purchase (vendor_id, sub_total, discount, total, date) VALUES ($1,$2,$3,$4,$5) RETURNING *', [vendor_id, sub_total, discount, total, date]);
  const purchase = result.rows[0];

  if (Array.isArray(inventory)) {
    for (const item of inventory) {
      await query('INSERT INTO inventory_purchase_items (purchase_id, inventory_id, quantity, price) VALUES ($1,$2,$3,$4)', [purchase.id, item.id || item.inventory_id, item.quantity, item.price || 0]);
      // update stock
      await query('UPDATE inventory SET quantity = COALESCE(quantity,0) + $1 WHERE id = $2', [item.quantity, item.id || item.inventory_id]);
    }
  }

  res.json(purchase);
});

router.get('/inventory_purchase/history/:date', requireAuth, async (req, res) => {
  const { date } = req.params;
  const result = await query('SELECT p.*, json_agg(json_build_object(\'inventory_id\', pi.inventory_id, \'quantity\', pi.quantity, \'price\', pi.price)) AS items FROM inventory_purchase p LEFT JOIN inventory_purchase_items pi ON pi.purchase_id = p.id WHERE p.date = $1 GROUP BY p.id', [date]);
  res.json(result.rows);
});

// Ledger for a single product
router.get('/inventory/ledger/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { dateFrom, dateTo } = req.query;

  const purchases = await query(`SELECT p.date, pi.quantity, pi.price, 'purchase' as type FROM inventory_purchase p JOIN inventory_purchase_items pi ON pi.purchase_id = p.id WHERE pi.inventory_id = $1 ${dateFrom ? 'AND p.date >= $2' : ''} ${dateTo ? (dateFrom ? 'AND p.date <= $3' : 'AND p.date <= $2') : ''} ORDER BY p.date`, dateFrom && dateTo ? [id, dateFrom, dateTo] : dateFrom ? [id, dateFrom] : dateTo ? [id, dateTo] : [id]);

  const supplies = await query(`SELECT s.date, si.quantity, 'supply' as type, s.project_id FROM supply_inventory_project s JOIN supply_inventory_project_items si ON si.supply_id = s.id WHERE si.inventory_id = $1 ${dateFrom ? 'AND s.date >= $2' : ''} ${dateTo ? (dateFrom ? 'AND s.date <= $3' : 'AND s.date <= $2') : ''} ORDER BY s.date`, dateFrom && dateTo ? [id, dateFrom, dateTo] : dateFrom ? [id, dateFrom] : dateTo ? [id, dateTo] : [id]);

  res.json({ purchases: purchases.rows, supplies: supplies.rows });
});

export default router;
