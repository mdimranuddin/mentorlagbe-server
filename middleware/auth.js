import { createRemoteJWKSet, jwtVerify } from "jose";
import { getDb } from "../db.js";
import { SIGNUP_ROLES, DEFAULT_ROLE } from "../roles.js";

// Created once at startup
const JWKS = createRemoteJWKSet(new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));

// 1) Who are you? (JWT check + load the latest user from MongoDB)
export const verifyToken = async (req, res, next) => {
  let token = req.headers.authorization;
  if (token?.startsWith("Bearer ")) token = token.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const { payload } = await jwtVerify(token, JWKS);
    const users = (await getDb()).collection("users");

    let user = await users.findOne({ email: payload.email });
    if (!user) {
      // safety net: BetterAuth normally creates the user already
      const role = SIGNUP_ROLES.includes(payload.role) ? payload.role : DEFAULT_ROLE;
      const doc = { email: payload.email, name: payload.name, role, plan: "free", createdAt: new Date() };
      const r = await users.insertOne(doc);
      user = { _id: r.insertedId, ...doc };
    }
    req.user = {
      id: user._id, email: user.email, name: user.name, image: user.image || "",
      role: user.role, plan: user.plan || "free",
    };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// 2) What can you do? (role is read from the DATABASE, not from the client)
export const verifyRole = (...allowed) => (req, res, next) => {
  if (!allowed.includes(req.user?.role))
    return res.status(403).json({ message: `${allowed.join(" / ")} access required` });
  next();
};
export const verifyStudent = verifyRole("student");
export const verifyTutor = verifyRole("tutor");
export const verifyAdmin = verifyRole("admin");
