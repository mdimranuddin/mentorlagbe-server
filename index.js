import "dotenv/config";
import express from "express";
import cors from "cors";
import usersRouter from "./routes/users.js";
import tuitionsRouter from "./routes/tuitions.js";
import applicationsRouter from "./routes/applications.js";
import subscriptionRouter from "./routes/subscription.js";
import statsRouter from "./routes/stats.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

app.get("/", (req, res) => res.send("MentorLagbe server running"));
app.use("/api/users", usersRouter);
app.use("/api/tuitions", tuitionsRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/subscription", subscriptionRouter);
app.use("/api/stats", statsRouter);

const port = process.env.PORT || 5000;
if (!process.env.VERCEL) app.listen(port, () => console.log(`Server on ${port}`));
export default app;
