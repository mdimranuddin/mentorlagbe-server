# ⚙️ MentorLagbe — Smart Tuition Platform (Server)

> REST API for **MentorLagbe**, a tuition marketplace for Bangladesh. **Secure, role-based and Stripe-verified.**

<img src="https://img.shields.io/badge/Express.js-API-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
<img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB">
<img src="https://img.shields.io/badge/Stripe-Test_Mode-635BFF?style=flat-square&logo=stripe&logoColor=white" alt="Stripe">
<img src="https://img.shields.io/badge/Auth-JWT-orange?style=flat-square" alt="JWT">
<img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">

## 🌐 Live Links

| | Link |
|---|---|
| 🔌 Live API | https://mentorlagbe-server-nine-ivory.vercel.app |
| 🚀 Live Site | https://mentorlagbe-client-nu.vercel.app |
| ⚙️ Server Repository | https://github.com/mdimranuddin/mentorlagbe-server |
| 🖥️ Client Repository | https://github.com/mdimranuddin/mentorlagbe-client |

---

## 🔑 Demo accounts

| Role | Email | Password |
|---|---|---|
| 🛡️ Admin | `admin@test.com` | `Test1234` |
| 📚 Tutor | `tutor@test.com` | `Test1234` |
| 🎓 Student | `student@test.com` | `Test1234` |

These accounts are used on the [live site](https://mentorlagbe-client-nu.vercel.app). Stripe runs in **test mode** (card `4242 4242 4242 4242`).

## 📖 About

This is the **server** of MentorLagbe. It stores tuitions, applications and payments in MongoDB, decides who is allowed to do what, and checks Stripe payments before a plan is upgraded. Sign-in itself is handled by Better Auth in the [client repository](https://github.com/mdimranuddin/mentorlagbe-client).

## 🔒 How requests are secured

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Client (Better Auth)
    participant S as Express API
    participant D as MongoDB
    B->>C: Sign in
    C-->>B: Session and JWT
    B->>S: Request with Authorization Bearer token
    S->>C: Fetch public keys (JWKS)
    S->>S: Verify token signature
    S->>D: Load the user and the role
    S-->>B: Allowed (200) or denied (401 or 403)
```

- ✅ **Token check:** every protected route verifies the JWT with the public keys from the client (`CLIENT_URL/api/auth/jwks`).
- ✅ **Role from the database:** the role is read from MongoDB, never trusted from the browser.
- ✅ **Middlewares:** `verifyToken`, `verifyStudent`, `verifyTutor` and `verifyAdmin`.
- ✅ **Ownership checks:** a tutor can only change their own tuitions and applicants. A student can only see and cancel their own applications.
- ✅ **No self-made admins:** sign-up only allows the student and tutor roles. An admin role is set by the `make-admin` script or by another admin.
- ✅ **Safe payments:** the server asks Stripe whether the Checkout session is really paid, checks that it belongs to the signed-in user, and never saves the same payment twice.
- ✅ **CORS:** only the address in `CLIENT_URL` is allowed.

## 📚 API reference

Base URL: `https://mentorlagbe-server-nine-ivory.vercel.app`

### Tuitions

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/tuitions` | Public | Approved and active tuitions. Query: `search`, `subject`, `classLevel`, `mode`, `sort` (`newest`, `fee_asc`, `fee_desc`), `page`, `limit` |
| GET | `/api/tuitions/filters/options` | Public | Available subjects and class levels |
| GET | `/api/tuitions/:id` | Public | Tuition details with a tutor summary |
| POST | `/api/tuitions` | Tutor | Create a tuition (starts as pending). Free plan: 2 posts |
| GET | `/api/tuitions/mine/list` | Tutor | The tutor's own tuitions, all statuses |
| PATCH | `/api/tuitions/:id` | Tutor (owner) | Edit a tuition |
| PATCH | `/api/tuitions/:id/toggle` | Tutor (owner) | Open or close a tuition |
| DELETE | `/api/tuitions/:id` | Tutor (owner) or Admin | Delete a tuition |
| GET | `/api/tuitions/admin/all` | Admin | All tuitions, optional `approvalStatus` filter |
| PATCH | `/api/tuitions/:id/status` | Admin | Approve or reject |

### Applications

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/applications` | Student | Apply for an approved tuition. Duplicates are rejected |
| GET | `/api/applications/my` | Student | The student's applications |
| DELETE | `/api/applications/:id` | Student (owner) | Cancel a pending application |
| GET | `/api/applications/tutor` | Tutor | Applicants for the tutor's tuitions (Pro students first) |
| PATCH | `/api/applications/:id/status` | Tutor (owner) | Accept or reject |
| GET | `/api/applications` | Admin | All applications |

### Users, payments and statistics

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users/me` | Any user | Own profile, role and plan |
| PATCH | `/api/users/me` | Any user | Update name, phone, bio and photo |
| GET | `/api/users` | Admin | All users |
| PATCH | `/api/users/:id/role` | Admin | Change a role (not your own) |
| POST | `/api/subscription/activate` | Tutor, Student | Verify a Stripe Checkout session, save the payment, set the plan to Pro |
| GET | `/api/subscription/payments` | Admin | All payments and total revenue |
| GET | `/api/stats/public` | Public | Counters for the home page |
| GET | `/api/stats/student` | Student | Dashboard numbers |
| GET | `/api/stats/tutor` | Tutor | Dashboard numbers |
| GET | `/api/stats/admin` | Admin | Dashboard numbers and revenue |

Protected routes need the header `Authorization: Bearer <token>`.

## 🗄️ Database

Database name: `mentorlagbe`. The app uses four collections (Better Auth also keeps its own session and key collections).

| Collection | Main fields |
|---|---|
| `users` | name, email, image, role (`student`, `tutor`, `admin`), plan (`free`, `pro`), phone, bio |
| `tuitions` | title, subject, classLevel, mode, location, monthlyFee, daysPerWeek, description, bannerImage, tutorName, tutorEmail, approvalStatus (`pending`, `approved`, `rejected`), isActive, createdAt |
| `applications` | tuitionId, tuitionTitle, subject, monthlyFee, tutorEmail, studentName, studentEmail, studentPhone, preferredSchedule, studentNote, status (`pending`, `accepted`, `rejected`), appliedAt |
| `payments` | userEmail, userName, userRole, planName, amount, currency, transactionId, stripeSessionId, paymentStatus, paidAt |

## 💎 Plans

| Plan | Price | Limits and perks |
|---|---|---|
| Free | $0 | Tutors can post 2 tuitions |
| Pro Tutor | $15 per month | Unlimited tuitions and a verified badge |
| Pro Student | $10 per month | Priority booking: tutors see Pro students first |

## 🛠️ Tech stack and packages

**Runtime:** Node.js with Express, MongoDB, Stripe, Vercel.

**npm packages:** `express`, `cors`, `dotenv`, `jose`, `mongodb`, `stripe`

## 📁 Project structure

```text
server/
  index.js              App setup, CORS and route wiring
  db.js                 MongoDB connection
  roles.js              Roles allowed at sign-up
  plans.js              Free plan limits and Pro plan names
  middleware/
    auth.js             verifyToken, verifyStudent, verifyTutor, verifyAdmin
  routes/
    users.js
    tuitions.js
    applications.js
    subscription.js
    stats.js
  seed.js               Demo tutors and tuitions
  make-admin.js         Promote a user to admin
  vercel.json           Vercel deployment settings
```

## 🚀 Getting started

**You need:** Node.js 20 or newer, a MongoDB Atlas database and a Stripe account in test mode.

```bash
git clone https://github.com/mdimranuddin/mentorlagbe-server.git
cd mentorlagbe-server
npm install
cp .env.example .env
```

1. Open `.env` and fill in your own values (see the table below).
2. Add demo data, then start the server:

```bash
npm run seed
npm run dev
```

The API runs at `http://localhost:5000`. Run the [client](https://github.com/mdimranuddin/mentorlagbe-client) next, and use the **same MongoDB database** in both projects.

| Script | What it does |
|---|---|
| `npm run dev` | Start with automatic restart |
| `npm start` | Start normally |
| `npm run seed` | Add 10 demo tutors (3 are Pro) and 30 approved tuitions. Safe to run again. Demo tutors are display only and cannot sign in |
| `npm run make-admin -- you@example.com` | Make an existing user an admin (sign up first) |

## 🔐 Environment variables

Create `.env` with these names. Use your own values and never commit them.

| Variable | Purpose |
|---|---|
| `PORT` | Port for local development (`5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `CLIENT_URL` | Address of the client. Used for CORS and for the token public keys. No trailing slash |
| `STRIPE_SECRET_KEY` | Stripe secret test key (`sk_test_...`) |

## ☁️ Deployment notes (Vercel)

- `vercel.json` already routes every request to `index.js`.
- Add the variables above in **Project Settings → Environment Variables**, then redeploy.
- `CLIENT_URL` must be the exact address of the deployed client, for example `https://your-client.vercel.app`.
- MongoDB Atlas must allow connections from Vercel (Network Access).

## 👤 Author

Built by **[mdimranuddin](https://github.com/mdimranuddin)** as a full stack project with Next.js, Express and MongoDB.
