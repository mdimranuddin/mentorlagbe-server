// Usage: node make-admin.js your@email.com   (sign up normally first, then run this)
import "dotenv/config";
import { getDb } from "./db.js";
const email = process.argv[2];
if (!email) { console.log("Usage: node make-admin.js email"); process.exit(1); }
const r = await (await getDb()).collection("users").updateOne({ email }, { $set: { role: "admin" } });
console.log(r.matchedCount ? `${email} is now admin` : "User not found. Sign up first.");
process.exit(0);
