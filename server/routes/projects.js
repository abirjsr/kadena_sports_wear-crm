import express from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

// Project states
router.get('/project_state', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM project_state ORDER BY id');
  res.json(result.rows);
});

router.post('/project_state', requireAuth, async (req, res) => {
  const { state_name } = req.body;
  const result = await query('INSERT INTO project_state (state_name) VALUES ($1) RETURNING *', [state_name]);
  res.json(result.rows[0]);
});

router.put('/project_state/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { state_name } = req.body;
  const result = await query('UPDATE project_state SET state_name = $1 WHERE id = $2 RETURNING *', [state_name, id]);
  res.json(result.rows[0]);
});

router.delete('/project_state/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM project_state WHERE id = $1', [id]);
  res.json({ message: 'Deleted' });
});

// Projects
router.get('/project', requireAuth, async (req, res) => {
  const result = await query('SELECT p.*, ps.state_name FROM project p LEFT JOIN project_state ps ON p.state_id = ps.id ORDER BY p.id');
  res.json(result.rows);
});

router.get('/project/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM project WHERE id = $1', [id]);
  res.json(result.rows[0]);
});

router.post('/project', requireAuth, async (req, res) => {
  const { project_name, total_floor, total_unit, per_floor_unit, total_shop, per_floor_shop, address, state_id, budget, balance } = req.body;
  const result = await query(
    'INSERT INTO project (project_name, total_floor, total_unit, per_floor_unit, total_shop, per_floor_shop, address, state_id, budget, balance) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',
    [project_name, total_floor, total_unit, per_floor_unit, total_shop, per_floor_shop, address, state_id, budget, balance]
  );
  res.json(result.rows[0]);
});

router.put('/project/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { project_name, total_floor, total_unit, per_floor_unit, is_completed, total_shop, per_floor_shop, address, state_id, budget, balance } = req.body;
  const result = await query(
    'UPDATE project SET project_name=$1, total_floor=$2, total_unit=$3, per_floor_unit=$4, is_completed=$5, total_shop=$6, per_floor_shop=$7, address=$8, state_id=$9, budget=$10, balance=$11, updated_at=NOW() WHERE id=$12 RETURNING *',
    [project_name, total_floor, total_unit, per_floor_unit, is_completed, total_shop, per_floor_shop, address, state_id, budget, balance, id]
  );
  res.json(result.rows[0]);
});

router.delete('/project/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  await query('DELETE FROM project WHERE id=$1', [id]);
  res.json({ message: 'Deleted' });
});

// Assign/release employees (simple implementation)
router.post('/project_employee_assign/:projectId', requireAuth, async (req, res) => {
  const { projectId } = req.params;
  const { employees } = req.body; // array of employee ids
  if (!Array.isArray(employees)) return res.status(400).json({ message: 'employees must be an array' });
  for (const empId of employees) {
    await query('INSERT INTO project_employee_assign (project_id, employee_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [projectId, empId]).catch(()=>{});
  }
  res.json({ message: 'Assigned' });
});

router.post('/project_employee_assign/release/:projectId', requireAuth, async (req, res) => {
  const { projectId } = req.params;
  const { employees } = req.body; // array of employee ids to remove
  if (!Array.isArray(employees)) return res.status(400).json({ message: 'employees must be an array' });
  for (const empId of employees) {
    await query('DELETE FROM project_employee_assign WHERE project_id=$1 AND employee_id=$2', [projectId, empId]);
  }
  res.json({ message: 'Released' });
});

// Supply inventory to project
router.post('/supply_inventory_project', requireAuth, async (req, res) => {
  const { project_id, inventory, date } = req.body;
  const result = await query('INSERT INTO supply_inventory_project (project_id, date) VALUES ($1,$2) RETURNING *', [project_id, date]);
  const supply = result.rows[0];
  if (Array.isArray(inventory)) {
    for (const item of inventory) {
      await query('INSERT INTO supply_inventory_project_items (supply_id, inventory_id, quantity) VALUES ($1,$2,$3)', [supply.id, item.id || item.inventory_id, item.quantity]);
      await query('UPDATE inventory SET quantity = COALESCE(quantity,0) - $1 WHERE id = $2', [item.quantity, item.id || item.inventory_id]);
    }
  }
  res.json(supply);
});

router.get('/supply_inventory_project/history/:date', requireAuth, async (req, res) => {
  const { date } = req.params;
  const result = await query('SELECT s.*, json_agg(json_build_object(\'inventory_id\', si.inventory_id, \'quantity\', si.quantity)) AS items FROM supply_inventory_project s LEFT JOIN supply_inventory_project_items si ON si.supply_id = s.id WHERE s.date = $1 GROUP BY s.id', [date]);
  res.json(result.rows);
});

router.get('/project/completed/all', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM project WHERE is_completed = true ORDER BY id');
  res.json(result.rows);
});

router.get('/project/info/:project_id', requireAuth, async (req, res) => {
  const { project_id } = req.params;
  const result = await query('SELECT * FROM project_info WHERE project_id = $1 ORDER BY id', [project_id]);
  res.json(result.rows);
});

router.post('/project/info/:project_id', requireAuth, async (req, res) => {
  const { project_id } = req.params;
  const { info } = req.body;
  const result = await query('INSERT INTO project_info (project_id, info) VALUES ($1,$2) RETURNING *', [project_id, info]);
  res.json(result.rows[0]);
});

// Employee wages
router.get('/employee/wage/all/:id', requireAuth, async (req, res) => {
  const { id } = req.params; // project id
  const result = await query('SELECT * FROM employee_wage WHERE project_id = $1 ORDER BY id', [id]);
  res.json(result.rows);
});

router.post('/employee/wage/:project_id', requireAuth, async (req, res) => {
  const { project_id } = req.params;
  const { employee_id, amount } = req.body;
  const result = await query('INSERT INTO employee_wage (project_id, employee_id, amount) VALUES ($1,$2,$3) RETURNING *', [project_id, employee_id, amount]);
  res.json(result.rows[0]);
});

export default router;


