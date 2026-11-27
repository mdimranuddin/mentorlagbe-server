import { Router } from "express";
import Stripe from "stripe";
import { getDb } from "../db.js";
import { verifyToken, verifyAdmin, verifyRole } from "../middleware/auth.js";
import { PLANS } from "../plans.js";

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Tutor / Student: after Stripe checkout, VERIFY the session with Stripe, then upgrade
router.post("/activate", verifyToken, verifyRole("tutor", "student"), async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ message: "sessionId required" });

    const s = await stripe.checkout.sessions.retrieve(sessionId);
    if (!(s.status === "complete" && s.payment_status === "paid"))
      return res.status(402).json({ message: "Payment not completed" });
    if (s.metadata?.userEmail !== req.user.email)
      return res.status(403).json({ message: "This payment belongs to another user" });

    const plan = PLANS[req.user.role];
    const db = await getDb();
    const payments = db.collection("payments");
    if (!(await payments.findOne({ stripeSessionId: s.id }))) {   // idempotent
      await payments.insertOne({
        userEmail: req.user.email, userName: req.user.name, userRole: req.user.role,
        planName: plan.name, amount: s.amount_total / 100, currency: s.currency,
        transactionId: s.subscription || s.payment_intent || s.id,
        stripeSessionId: s.id, paymentStatus: "paid", paidAt: new Date(),
      });
    }
    await db.collection("users").updateOne({ email: req.user.email }, { $set: { plan: "pro" } });
    res.json({ success: true, plan: "pro" });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ADMIN: transactions + total revenue
router.get("/payments", verifyToken, verifyAdmin, async (req, res) => {
  const list = await (await getDb()).collection("payments").find().sort({ paidAt: -1 }).toArray();
  res.json({ totalRevenue: list.reduce((s, p) => s + (p.amount || 0), 0), payments: list });
});

export default router;
