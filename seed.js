// Usage: npm run seed  -> 10 demo tutors + 30 approved tuitions (safe to re-run)
import "dotenv/config";
import { getDb } from "./db.js";

const tutors = [
  ["Rafiq Ahmed", "rafiq", "pro", "BUET graduate with 6 years of teaching Math and Physics."],
  ["Nusrat Jahan", "nusrat", "pro", "IELTS 8.5 scorer. English and IELTS coach for working adults."],
  ["Tanvir Hasan", "tanvir", "pro", "Software engineer who mentors beginner programmers."],
  ["Sadia Rahman", "sadia", "free", "DU Chemistry honours. Makes science simple and visual."],
  ["Imran Hossain", "imran", "free", "Biology and ICT teacher for SSC and HSC students."],
  ["Farhana Akter", "farhana", "free", "English literature graduate and spoken English trainer."],
  ["Mahmudul Karim", "mahmudul", "free", "Physics teacher with 8 years of HSC experience."],
  ["Tasnim Chowdhury", "tasnim", "free", "Math olympiad mentor for school students."],
  ["Arif Rahman", "arif", "pro", "Web developer and JavaScript instructor."],
  ["Shuvo Das", "shuvo", "free", "Chemistry and Biology coach for medical admission."],
].map(([name, id, plan, bio]) => ({ name, email: `${id}.seed@mentorlagbe.com`, plan, bio }));

// [title, subject, classLevel, mode, location, monthlyFee, daysPerWeek, tutorIndex]
const T = [
  ["Class 9-10 Math Master Batch", "Math", "Class 9-10", "Offline", "Dhanmondi, Dhaka", 3000, 4, 0],
  ["HSC Higher Math Problem Solving", "Math", "Class 11-12", "Online", "Online (Zoom)", 3200, 3, 0],
  ["Class 6-8 Math Foundation", "Math", "Class 6-8", "Offline", "Mohammadpur, Dhaka", 2200, 5, 7],
  ["Math Olympiad Preparation", "Math", "Class 9-10", "Online", "Online (Google Meet)", 2800, 3, 7],
  ["HSC Physics Concept Building", "Physics", "Class 11-12", "Online", "Online (Zoom)", 2500, 3, 6],
  ["SSC Physics Crash Course", "Physics", "Class 9-10", "Offline", "Mirpur 10, Dhaka", 2400, 3, 6],
  ["Physics for Admission Test", "Physics", "Class 11-12", "Offline", "Uttara Sector 7, Dhaka", 3500, 4, 0],
  ["SSC Chemistry Made Easy", "Chemistry", "Class 9-10", "Offline", "Mirpur 10, Dhaka", 2200, 3, 3],
  ["HSC Organic Chemistry Special", "Chemistry", "Class 11-12", "Online", "Online (Zoom)", 2800, 3, 3],
  ["Medical Admission Chemistry", "Chemistry", "Class 11-12", "Offline", "Shahbag, Dhaka", 3800, 5, 9],
  ["Class 6-8 Science Basics", "Chemistry", "Class 6-8", "Offline", "Gulshan 2, Dhaka", 2000, 3, 3],
  ["Biology Home Tutor (1-on-1)", "Biology", "Class 9-10", "Offline", "Uttara, Dhaka", 3200, 3, 4],
  ["HSC Biology Full Course", "Biology", "Class 11-12", "Online", "Online (Google Meet)", 3000, 4, 9],
  ["Medical Admission Biology", "Biology", "Class 11-12", "Offline", "Farmgate, Dhaka", 4000, 5, 9],
  ["Spoken English for Beginners", "English", "Class 6-8", "Online", "Online (Zoom)", 1500, 3, 5],
  ["English Grammar and Writing", "English", "Class 9-10", "Offline", "Banani, Dhaka", 2000, 3, 5],
  ["Professional English Communication", "English", "Adult", "Online", "Online (Google Meet)", 2500, 3, 1],
  ["IELTS Band 7+ Crash Course", "IELTS", "Adult", "Online", "Online (Google Meet)", 4000, 5, 1],
  ["IELTS Writing Masterclass", "IELTS", "Adult", "Online", "Online (Zoom)", 3500, 3, 1],
  ["IELTS Speaking Practice Lab", "IELTS", "Adult", "Offline", "Dhanmondi, Dhaka", 3000, 2, 5],
  ["Python Programming from Zero", "Programming", "Adult", "Online", "Online (Discord)", 3500, 3, 2],
  ["Web Development with JavaScript", "Programming", "Class 11-12", "Online", "Online (Zoom)", 4500, 4, 8],
  ["C Programming for Beginners", "Programming", "Class 11-12", "Offline", "Mirpur, Dhaka", 2500, 3, 2],
  ["React and Next.js Bootcamp", "Programming", "Adult", "Online", "Online (Discord)", 6000, 5, 8],
  ["Data Structures Made Simple", "Programming", "Adult", "Online", "Online (Google Meet)", 4200, 3, 2],
  ["ICT Complete Package for HSC", "ICT", "Class 11-12", "Online", "Online (Google Meet)", 2000, 2, 4],
  ["ICT for SSC Students", "ICT", "Class 9-10", "Offline", "GEC Circle, Chattogram", 1800, 2, 4],
  ["Computer Basics and MS Office", "ICT", "Adult", "Offline", "Zindabazar, Sylhet", 1500, 3, 4],
  ["All-Round Math Care for Class 8", "Math", "Class 6-8", "Offline", "Shaheb Bazar, Rajshahi", 3500, 5, 7],
  ["Weekend Physics and Math Batch", "Physics", "Class 9-10", "Online", "Online (Zoom)", 2600, 2, 6],
];

const LINES = {
  Math: "We build strong basics first, then move to exam-style problems with timed practice.",
  Physics: "Concepts are explained with real examples, followed by numerical practice every week.",
  Chemistry: "Reactions and formulas are taught with simple tricks, plus a short test every Friday.",
  Biology: "Diagrams, memory maps and previous-year questions make every chapter easy to revise.",
  English: "Daily speaking practice and guided writing with personal feedback on every task.",
  IELTS: "Band-wise strategy for all four modules, with a full mock test every two weeks.",
  Programming: "Learn by building small projects, with code reviews and clear weekly goals.",
  ICT: "Theory and hands-on practice, covering the whole syllabus before the exam.",
};

// Subject-themed banner (inline SVG) so every card looks intentional, with no random photos.
const THEME = {
  Math: ["#7655F7", "#B8A6FF", "#ffffff", "∑ π"], Physics: ["#FF65A3", "#FFB1D0", "#202443", "E = mc²"],
  Chemistry: ["#63DDB0", "#B6F0DA", "#202443", "H₂O"], Biology: ["#45C9F5", "#A5E5FA", "#202443", "DNA"],
  English: ["#FFD447", "#FFE8A0", "#202443", "Aa"], IELTS: ["#FF8A5B", "#FFC4A8", "#202443", "Band 8"],
  Programming: ["#202443", "#4B3FD1", "#ffffff", "</>"], ICT: ["#1AA7D6", "#7DD3F0", "#202443", "01 10"],
};
function banner(subject, i, extra) {
  const [c1, c2, fg, glyph] = THEME[subject];
  const o = (i * 37) % 120;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs><linearGradient id="g" x1="${i % 2}" y1="0" x2="${1 - (i % 2)}" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="450" fill="url(#g)"/><circle cx="${660 - o}" cy="${90 + o / 2}" r="150" fill="#fff" opacity=".16"/><circle cx="${110 + o}" cy="400" r="120" fill="#fff" opacity=".13"/><circle cx="700" cy="380" r="46" fill="#fff" opacity=".2"/><text x="400" y="255" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="120" fill="${fg}">${glyph.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</text><text x="400" y="320" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="${fg}" opacity=".9">${extra}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

const db = await getDb();
await db.collection("users").deleteMany({ seed: true });
await db.collection("tuitions").deleteMany({ seed: true });
await db.collection("users").insertMany(tutors.map((t) => ({
  ...t, role: "tutor", image: `https://i.pravatar.cc/200?u=${t.email}`, phone: "01700000000", seed: true, createdAt: new Date(),
})));
await db.collection("tuitions").insertMany(T.map((r, i) => ({
  title: r[0], subject: r[1], classLevel: r[2], mode: r[3], location: r[4],
  monthlyFee: r[5], daysPerWeek: r[6], bannerImage: banner(r[1], i, `${r[2]} · ${r[3]}`),
  description: `${r[0]} for ${r[2] === "Adult" ? "adult learners" : r[2]} students, ${r[6]} days a week. ${LINES[r[1]]} Small batches, regular progress reports and doubt-clearing sessions are included.`,
  tutorName: tutors[r[7]].name, tutorEmail: tutors[r[7]].email,
  approvalStatus: "approved", isActive: true, seed: true,
  createdAt: new Date(Date.now() - i * 3 * 3600 * 1000),
})));
console.log(`Seeded ${tutors.length} tutors and ${T.length} approved tuitions`);
process.exit(0);
