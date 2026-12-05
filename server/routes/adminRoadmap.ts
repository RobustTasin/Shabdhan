import { Router } from "express";
import { pool } from "../config/database";
import { authenticate, AuthenticatedRequest, requireRole } from "../middleware/auth";

const router = Router();
const statuses = ["PLANNED", "IN_PROGRESS", "DONE", "PAUSED"] as const;
const priorities = ["LOW", "MEDIUM", "HIGH"] as const;

router.use(authenticate, requireRole("MODERATOR", "ADMIN"));

router.get("/", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT item.id, item.title, item.description, item.status, item.priority,
              item.created_at, item.updated_at, creator.username AS created_by,
              editor.username AS updated_by
       FROM admin_roadmap_items item
       JOIN users creator ON creator.id = item.created_by
       JOIN users editor ON editor.id = item.updated_by
       ORDER BY CASE item.status
         WHEN 'IN_PROGRESS' THEN 1 WHEN 'PLANNED' THEN 2 WHEN 'PAUSED' THEN 3 ELSE 4 END,
         CASE item.priority WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END,
         item.updated_at DESC`
    );
    return res.json({ status: "ok", items: result.rows });
  } catch (error) {
    console.error("Failed to fetch admin roadmap:", error);
    return res.status(500).json({ status: "error", message: "Failed to fetch roadmap items" });
  }
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
  const priority = priorities.includes(req.body?.priority) ? req.body.priority : "MEDIUM";
  if (!title || title.length > 180 || description.length > 5000) {
    return res.status(400).json({ status: "error", message: "Enter a title (up to 180 characters) and description (up to 5,000 characters)." });
  }
  try {
    const result = await pool.query(
      `INSERT INTO admin_roadmap_items (title, description, priority, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $4)
       RETURNING id, title, description, status, priority, created_at, updated_at`,
      [title, description, priority, req.user!.id]
    );
    return res.status(201).json({ status: "ok", item: { ...result.rows[0], created_by: req.user!.username, updated_by: req.user!.username } });
  } catch (error) {
    console.error("Failed to create admin roadmap item:", error);
    return res.status(500).json({ status: "error", message: "Failed to create roadmap item" });
  }
});

router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const fields: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown) => { values.push(value); fields.push(`${column} = $${values.length}`); };
  if (req.body?.title !== undefined) {
    if (typeof req.body.title !== "string" || !req.body.title.trim() || req.body.title.trim().length > 180) return res.status(400).json({ status: "error", message: "Title must be 1–180 characters." });
    add("title", req.body.title.trim());
  }
  if (req.body?.description !== undefined) {
    if (typeof req.body.description !== "string" || req.body.description.length > 5000) return res.status(400).json({ status: "error", message: "Description must be at most 5,000 characters." });
    add("description", req.body.description.trim());
  }
  if (req.body?.status !== undefined) {
    if (!(statuses as readonly string[]).includes(req.body.status)) return res.status(400).json({ status: "error", message: "Invalid roadmap status." });
    add("status", req.body.status);
  }
  if (req.body?.priority !== undefined) {
    if (!(priorities as readonly string[]).includes(req.body.priority)) return res.status(400).json({ status: "error", message: "Invalid roadmap priority." });
    add("priority", req.body.priority);
  }
  if (!fields.length) return res.status(400).json({ status: "error", message: "No roadmap changes supplied." });
  add("updated_by", req.user!.id);
  values.push(id);
  try {
    const result = await pool.query(
      `UPDATE admin_roadmap_items SET ${fields.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, title, description, status, priority, created_at, updated_at`, values
    );
    if (!result.rows.length) return res.status(404).json({ status: "error", message: "Roadmap item not found." });
    return res.json({ status: "ok", item: { ...result.rows[0], updated_by: req.user!.username } });
  } catch (error) {
    console.error("Failed to update admin roadmap item:", error);
    return res.status(500).json({ status: "error", message: "Failed to update roadmap item" });
  }
});

export default router;
