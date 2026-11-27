import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";
import { verifyToken, verifyTutor, verifyAdmin, verifyRole } from "../middleware/auth.js";
import { FREE_LIMITS } from "../plans.js";

const router = Router();
const validId = (id) => ObjectId.isValid(id);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PUBLIC = { approvalStatus: "approved", isActive: true };

// PUBLIC: Browse Tuitions — server-side search, filter, pagination
// /api/tuitions?search=math&subject=Math&classLevel=Class 9&mode=Online&sort=fee_asc&page=1&limit=9
router.get("/", async (req, res) => {
  try {
    const { search, subject, classLevel, mode, sort = "newest" } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 9, 50);

    const query = { ...PUBLIC };
    if (search) query.$or = [
      { title: { $regex: esc(search), $options: "i" } },
      { subject: { $regex: esc(search), $options: "i" } },
    ];
    if (subject) query.subject = subject;
    if (classLevel) query.classLevel = classLevel;
    if (mode) query.mode = mode;

    const sortMap = { newest: { createdAt: -1 }, fee_asc: { monthlyFee: 1 }, fee_desc: { monthlyFee: -1 } };
    const col = (await getDb()).collection("tuitions");
    const total = await col.countDocuments(query);
    const tuitions = await col.find(query).sort(sortMap[sort] || sortMap.newest)
      .skip((page - 1) * limit).limit(limit).toArray();
    // mark tuitions of Pro tutors as verified
    const emails = [...new Set(tuitions.map((t) => t.tutorEmail))];
    const pros = await (await getDb()).collection("users")
      .find({ email: { $in: emails }, plan: "pro" }, { projection: { email: 1 } }).toArray();
    const proSet = new Set(pros.map((u) => u.email));
    for (const t of tuitions) t.tutorVerified = proSet.has(t.tutorEmail);
    res.json({ tuitions, total, page, totalPages: Math.ceil(total / limit) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUBLIC: distinct filter options (for the dropdowns)
router.get("/filters/options", async (req, res) => {
  const col = (await getDb()).collection("tuitions");
  res.json({
    subjects: (await col.distinct("subject", PUBLIC)).sort(),
    classLevels: (await col.distinct("classLevel", PUBLIC)).sort(),
  });
});

// TUTOR: my tuitions (all statuses)
router.get("/mine/list", verifyToken, verifyTutor, async (req, res) => {
  const col = (await getDb()).collection("tuitions");
  res.json(await col.find({ tutorEmail: req.user.email }).sort({ createdAt: -1 }).toArray());
});

// ADMIN: every tuition, optional ?approvalStatus=pending
router.get("/admin/all", verifyToken, verifyAdmin, async (req, res) => {
  const q = req.query.approvalStatus ? { approvalStatus: req.query.approvalStatus } : {};
  res.json(await (await getDb()).collection("tuitions").find(q).sort({ createdAt: -1 }).toArray());
});

// PUBLIC: details + tutor summary
router.get("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  const db = await getDb();
  const t = await db.collection("tuitions").findOne({ _id: new ObjectId(req.params.id), ...PUBLIC });
  if (!t) return res.status(404).json({ message: "Tuition not found" });
  const tutor = await db.collection("users").findOne({ email: t.tutorEmail },
    { projection: { name: 1, image: 1, bio: 1, plan: 1 } });
  res.json({ ...t, tutor: { name: tutor?.name || t.tutorName, image: tutor?.image || "",
    bio: tutor?.bio || "", verified: tutor?.plan === "pro" } });
});

const pick = (b) => ({
  title: b.title, subject: b.subject, classLevel: b.classLevel, mode: b.mode,
  location: b.location, monthlyFee: Number(b.monthlyFee), daysPerWeek: Number(b.daysPerWeek),
  description: b.description, bannerImage: b.bannerImage || "",
});
const invalid = (d) =>
  !d.title || !d.subject || !d.classLevel || !["Online", "Offline"].includes(d.mode) ||
  !(d.monthlyFee >= 0) || !(d.daysPerWeek >= 1 && d.daysPerWeek <= 7) || !d.description;

// TUTOR: create -> pending. Free: max 2 posts, Pro: unlimited
router.post("/", verifyToken, verifyTutor, async (req, res) => {
  try {
    const d = pick(req.body);
    if (invalid(d)) return res.status(400).json({ message: "Please fill all required fields correctly" });
    const col = (await getDb()).collection("tuitions");
    if (req.user.plan !== "pro" &&
        (await col.countDocuments({ tutorEmail: req.user.email })) >= FREE_LIMITS.tutorTuitions)
      return res.status(403).json({ message: "Free plan allows 2 tuition posts. Upgrade to Pro.", code: "UPGRADE_REQUIRED" });

    const doc = { ...d, tutorName: req.user.name, tutorEmail: req.user.email,   // from token
      approvalStatus: "pending", isActive: true, createdAt: new Date() };
    const r = await col.insertOne(doc);
    res.status(201).json({ _id: r.insertedId, ...doc });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

async function ownTuition(req, res) {
  if (!validId(req.params.id)) { res.status(400).json({ message: "Invalid id" }); return null; }
  const col = (await getDb()).collection("tuitions");
  const t = await col.findOne({ _id: new ObjectId(req.params.id) });
  if (!t) { res.status(404).json({ message: "Not found" }); return null; }
  if (t.tutorEmail !== req.user.email) { res.status(403).json({ message: "Not your tuition" }); return null; }
  return { col, t };
}

// TUTOR: edit own tuition
router.patch("/:id", verifyToken, verifyTutor, async (req, res) => {
  const c = await ownTuition(req, res); if (!c) return;
  const d = pick({ ...c.t, ...req.body });
  if (invalid(d)) return res.status(400).json({ message: "Please fill all required fields correctly" });
  await c.col.updateOne({ _id: c.t._id }, { $set: d });
  res.json({ success: true });
});

// TUTOR: toggle Active / Closed
router.patch("/:id/toggle", verifyToken, verifyTutor, async (req, res) => {
  const c = await ownTuition(req, res); if (!c) return;
  await c.col.updateOne({ _id: c.t._id }, { $set: { isActive: !c.t.isActive } });
  res.json({ success: true, isActive: !c.t.isActive });
});

// ADMIN: approve / reject
router.patch("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
  const { approvalStatus } = req.body;
  if (!["approved", "rejected"].includes(approvalStatus)) return res.status(400).json({ message: "Invalid status" });
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  await (await getDb()).collection("tuitions")
    .updateOne({ _id: new ObjectId(req.params.id) }, { $set: { approvalStatus } });
  res.json({ success: true });
});

// TUTOR (own) or ADMIN: delete
router.delete("/:id", verifyToken, verifyRole("tutor", "admin"), async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
  const col = (await getDb()).collection("tuitions");
  const t = await col.findOne({ _id: new ObjectId(req.params.id) });
  if (!t) return res.status(404).json({ message: "Not found" });
  if (req.user.role === "tutor" && t.tutorEmail !== req.user.email)
    return res.status(403).json({ message: "Not your tuition" });
  await col.deleteOne({ _id: t._id });
  res.json({ success: true });
});

export default router;
