import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";
import { verifyToken, verifyAdmin } from "../middleware/auth.js";
import { ROLES } from "../roles.js";

const router = Router();

// any logged-in user
router.get("/me", verifyToken, async (req, res) => {
  const u = await (await getDb()).collection("users").findOne({ email: req.user.email });
  res.json({ _id: u._id, name: u.name, email: u.email, image: u.image || "", role: u.role,
             plan: u.plan || "free", phone: u.phone || "", bio: u.bio || "" });
});

// update profile: ONLY name, phone, bio, image (role/plan can never be changed here)
router.patch("/me", verifyToken, async (req, res) => {
  const $set = {};
  for (const k of ["name", "phone", "bio", "image"])
    if (typeof req.body[k] === "string") $set[k] = req.body[k].trim();
  if ($set.name === "") return res.status(400).json({ message: "Name cannot be empty" });
  await (await getDb()).collection("users").updateOne({ email: req.user.email }, { $set });
  res.json({ success: true });
});

// ADMIN: all users
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  const users = await (await getDb()).collection("users").find({}, { projection: { password: 0 } })
    .sort({ createdAt: -1 }).toArray();
  res.json(users);
});

// ADMIN: change role (cannot change your own)
router.patch("/:id/role", verifyToken, verifyAdmin, async (req, res) => {
  const { role } = req.body;
  if (!ROLES.includes(role)) return res.status(400).json({ message: "Invalid role" });
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  const users = (await getDb()).collection("users");
  const target = await users.findOne({ $or: [{ _id: new ObjectId(req.params.id) }, { _id: req.params.id }] });
  if (!target) return res.status(404).json({ message: "User not found" });
  if (target.email === req.user.email) return res.status(400).json({ message: "You cannot change your own role" });
  await users.updateOne({ _id: target._id }, { $set: { role } });
  res.json({ success: true });
});

export default router;
