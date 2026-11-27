import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";
import { verifyToken, verifyStudent, verifyTutor, verifyAdmin } from "../middleware/auth.js";

const router = Router();
const validId = (id) => ObjectId.isValid(id);

// STUDENT: apply (only approved + active tuition, no duplicates)
router.post("/", verifyToken, verifyStudent, async (req, res) => {
  try {
    const { tuitionId, studentPhone, preferredSchedule, studentNote } = req.body;
    if (!validId(tuitionId) || !studentPhone || !preferredSchedule)
      return res.status(400).json({ message: "tuitionId, phone and preferred schedule are required" });

    const db = await getDb();
    const t = await db.collection("tuitions")
      .findOne({ _id: new ObjectId(tuitionId), approvalStatus: "approved", isActive: true });
    if (!t) return res.status(404).json({ message: "Tuition not available" });

    const apps = db.collection("applications");
    if (await apps.findOne({ tuitionId, studentEmail: req.user.email }))
      return res.status(409).json({ message: "You have already applied for this tuition" });

    const doc = {
      tuitionId, tuitionTitle: t.title, subject: t.subject, monthlyFee: t.monthlyFee,
      tutorEmail: t.tutorEmail,
      studentName: req.user.name, studentEmail: req.user.email,    // from token
      studentPhone, preferredSchedule, studentNote: studentNote || "",
      studentPlan: req.user.plan,            // Pro students get priority
      status: "pending", appliedAt: new Date(),
    };
    const r = await apps.insertOne(doc);
    res.status(201).json({ _id: r.insertedId, ...doc });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// STUDENT: my applications
router.get("/my", verifyToken, verifyStudent, async (req, res) => {
  const apps = (await getDb()).collection("applications");
  const list = await apps.find({ studentEmail: req.user.email }).sort({ appliedAt: -1 }).toArray();
  // add tutor name for the table
  const users = (await getDb()).collection("users");
  for (const a of list) {
    const tutor = await users.findOne({ email: a.tutorEmail }, { projection: { name: 1 } });
    a.tutorName = tutor?.name || "";
  }
  res.json(list);
});

// TUTOR: applicants of MY tuitions only (Pro students first = priority booking)
router.get("/tutor", verifyToken, verifyTutor, async (req, res) => {
  const apps = (await getDb()).collection("applications");
  const list = await apps.find({ tutorEmail: req.user.email }).sort({ appliedAt: -1 }).toArray();
  list.sort((a, b) => (b.studentPlan === "pro") - (a.studentPlan === "pro"));
  res.json(list);
});

// TUTOR: accept / reject (own tuition only)
router.patch("/:id/status", verifyToken, verifyTutor, async (req, res) => {
  const { status } = req.body;
  if (!["accepted", "rejected"].includes(status)) return res.status(400).json({ message: "Invalid status" });
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  const apps = (await getDb()).collection("applications");
  const a = await apps.findOne({ _id: new ObjectId(req.params.id) });
  if (!a) return res.status(404).json({ message: "Not found" });
  if (a.tutorEmail !== req.user.email) return res.status(403).json({ message: "Not your applicant" });
  await apps.updateOne({ _id: a._id }, { $set: { status } });
  res.json({ success: true });
});

// STUDENT: cancel own application while still pending
router.delete("/:id", verifyToken, verifyStudent, async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  const apps = (await getDb()).collection("applications");
  const a = await apps.findOne({ _id: new ObjectId(req.params.id) });
  if (!a) return res.status(404).json({ message: "Not found" });
  if (a.studentEmail !== req.user.email) return res.status(403).json({ message: "Not your application" });
  if (a.status !== "pending") return res.status(400).json({ message: "Only pending applications can be cancelled" });
  await apps.deleteOne({ _id: a._id });
  res.json({ success: true });
});

// ADMIN: all
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
  res.json(await (await getDb()).collection("applications").find().toArray());
});

export default router;
