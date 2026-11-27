import { Router } from "express";
import { getDb } from "../db.js";
import { verifyToken, verifyStudent, verifyTutor, verifyAdmin } from "../middleware/auth.js";

const router = Router();

// PUBLIC: simple counters for the home page (numbers only, no personal data)
router.get("/public", async (req, res) => {
  const db = await getDb();
  res.json({
    tutors: await db.collection("users").countDocuments({ role: "tutor" }),
    students: await db.collection("users").countDocuments({ role: "student" }),
    tuitions: await db.collection("tuitions").countDocuments({ approvalStatus: "approved", isActive: true }),
    applications: await db.collection("applications").countDocuments(),
  });
});

router.get("/student", verifyToken, verifyStudent, async (req, res) => {
  const apps = (await getDb()).collection("applications");
  const q = { studentEmail: req.user.email };
  res.json({
    totalApplied: await apps.countDocuments(q),
    accepted: await apps.countDocuments({ ...q, status: "accepted" }),
    pending: await apps.countDocuments({ ...q, status: "pending" }),
    plan: req.user.plan,
  });
});

router.get("/tutor", verifyToken, verifyTutor, async (req, res) => {
  const db = await getDb();
  const q = { tutorEmail: req.user.email };
  res.json({
    totalTuitions: await db.collection("tuitions").countDocuments(q),
    activeApproved: await db.collection("tuitions").countDocuments({ ...q, approvalStatus: "approved", isActive: true }),
    totalApplicants: await db.collection("applications").countDocuments(q),
    plan: req.user.plan,
  });
});

router.get("/admin", verifyToken, verifyAdmin, async (req, res) => {
  const db = await getDb();
  const payments = await db.collection("payments").find().toArray();
  res.json({
    totalUsers: await db.collection("users").countDocuments(),
    totalTutors: await db.collection("users").countDocuments({ role: "tutor" }),
    pendingTuitions: await db.collection("tuitions").countDocuments({ approvalStatus: "pending" }),
    approvedTuitions: await db.collection("tuitions").countDocuments({ approvalStatus: "approved" }),
    totalRevenue: payments.reduce((s, p) => s + (p.amount || 0), 0),
  });
});

export default router;
