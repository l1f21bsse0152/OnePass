const TOPICS = [
  {
    keys: ["hello", "hi ", "hey", "good morning", "good evening"],
    answer: "Hello! I can help with OnePass dashboard tasks, facility operations, account security, or general questions.",
    suggestions: ["How do I approve a facility?", "How do QR codes work?", "Give me a password tip"]
  },
  {
    keys: ["password", "login", "sign in", "sign-in", "forgot"],
    answer: "To keep your account secure, use a unique password with at least 12 characters, uppercase and lowercase letters, numbers, and a symbol. For OnePass password recovery, open Profile & settings or use Forgot password to request a verified email code.",
    suggestions: ["How do I change my login email?", "Is my password stored?", "How do I update my profile?"]
  },
  {
    keys: ["login email", "change email", "email address"],
    answer: "Admin users can change their login email from Profile & settings. Enter the new address, confirm the current password, and verify the OTP sent to the new address.",
    suggestions: ["How do I change my password?", "Why do I need verification?", "Where is profile settings?"]
  },
  {
    keys: ["qr", "qrcode", "qr code", "scan"],
    answer: "OnePass uses QR codes for secure facility access. Admins can view facility information QR codes, while facility accounts can generate time-bound access QR codes from Access QR codes. Download or print a newly generated code immediately because replacing it revokes the previous code.",
    suggestions: ["How do I generate a QR code?", "Can a QR code be revoked?", "Where are access records?"]
  },
  {
    keys: ["generate", "create qr", "new qr"],
    answer: "Open Access QR codes in the Facility workspace, choose the facility, and generate a new code. Save or print the code immediately. Review its status and history on the same page.",
    suggestions: ["How do I view scan history?", "How do I approve a facility?", "What is a facility owner?"]
  },
  {
    keys: ["facility", "venue", "location"],
    answer: "Facilities are physical locations in the OnePass network. Facility accounts manage assigned locations, while Admin accounts can review applications, approve or reject facilities, edit listings, and monitor operations.",
    suggestions: ["How do I approve a facility?", "How do I add an amenity?", "How do I assign an owner?"]
  },
  {
    keys: ["approve", "approval", "pending", "reject"],
    answer: "In the Admin workspace, open Facility approvals. Review the pending facility's details, then approve or reject it from the facility controls. Approval makes the location available according to its configured access settings.",
    suggestions: ["How do I view facilities?", "Where are access records?", "How do I manage users?"]
  },
  {
    keys: ["add facility", "create facility", "new facility", "submit facility"],
    answer: "Facility accounts can submit a location from My facilities. Provide the name, category, city, address, description, capacity, and operating details. The submission remains pending until an Admin approves it.",
    suggestions: ["What details are required?", "How do approvals work?", "How do I edit a facility?"]
  },
  {
    keys: ["edit facility", "update facility", "amenity", "operating hours"],
    answer: "Open My facilities, select the location, and use Edit facility to update public details, amenities, operating hours, access settings, or capacity where supported. Changes should follow the Admin's approval and location policy.",
    suggestions: ["How do I add a location?", "How do I view check-ins?", "How do approvals work?"]
  },
  {
    keys: ["user", "users", "account", "traveler"],
    answer: "The Admin Users & accounts page lists platform users and their account details. Use role-appropriate controls and avoid sharing personal or password information through chat.",
    suggestions: ["How do I protect an account?", "How do roles work?", "How do I review access activity?"]
  },
  {
    keys: ["role", "admin", "permission", "facility account"],
    answer: "Admin accounts manage the platform globally. Facility accounts manage only their assigned locations and generated access codes. Traveler accounts use the OnePass mobile experience rather than this control center.",
    suggestions: ["How do I create an account?", "How do I protect an account?", "What can a facility account do?"]
  },
  {
    keys: ["access", "check-in", "check in", "history", "scan history"],
    answer: "Open Access activity or a facility's access history to review entries, travelers, points, hours, access method, and timestamps. Filters and the selected data source help distinguish live records from sample data.",
    suggestions: ["How do transactions work?", "What is sample data?", "How do I export data?"]
  },
  {
    keys: ["transaction", "billing", "points", "payment", "wallet"],
    answer: "The Transactions & billing page summarizes OnePass transactions and billing-related activity. A visit or hourly access may charge points according to the facility's configured package.",
    suggestions: ["How do points work?", "Where is access history?", "What is sample data?"]
  },
  {
    keys: ["sample", "demo", "live data", "data source"],
    answer: "Use the DATA selector in the top bar to switch between Sample and Live data. Sample data is isolated for demonstration and temporary demo edits reset when the backend restarts.",
    suggestions: ["How do I switch data modes?", "Are demo changes saved?", "How do I review live access?"]
  },
  {
    keys: ["analytics", "analytics", "report", "trend", "overview"],
    answer: "Analytics shows operational trends such as facility activity, access volume, and platform utilization. Combine it with Transactions and Access activity to investigate changes over time.",
    suggestions: ["How do I review access activity?", "How do facilities get approved?", "How do I switch data modes?"]
  },
  {
    keys: ["dark mode", "light mode", "theme"],
    answer: "Use the sun or moon control in the top bar to switch between light and dark themes. The setting is saved on this browser.",
    suggestions: ["How do I update my profile?", "Where is my account settings?", "How do I sign out?"]
  },
  {
    keys: ["profile", "settings", "emergency contact", "photo"],
    answer: "Open Profile & settings from the sidebar or profile avatar. You can update your name, phone, location, date of birth, blood group, emergency contact, profile photo, password, and—when applicable—login email.",
    suggestions: ["How do I change my password?", "How do I change my login email?", "How do I upload a photo?"]
  },
  {
    keys: ["weather", "temperature", "rain", "forecast"],
    answer: "I do not receive live weather reports or location-specific forecasts. Check a current weather service, or tell me a city and I can help explain a forecast or basic weather concepts.",
    suggestions: ["Explain Celsius and Fahrenheit", "What is a weather advisory?", "Give a travel safety tip"]
  },
  {
    keys: ["math", "calculate", "calculation", "multiply", "divide", "add ", "subtract"],
    answer: "I can help explain math concepts and calculation steps. If you include the exact equation or numbers, I can calculate or break down the method.",
    suggestions: ["Explain percentages", "Explain averages", "Convert kilometers to miles"]
  },
  {
    keys: ["percentage", "percent"],
    answer: "A percentage is a fraction out of 100. To find a percentage of a number, multiply the number by the percentage and divide by 100. Example: 20% of 150 is 150 × 20 ÷ 100 = 30.",
    suggestions: ["Explain compound interest", "Calculate a discount", "Explain ratios"]
  },
  {
    keys: ["unit convert", "convert", "kilometer", "mile", "celsius", "fahrenheit"],
    answer: "Common conversions: 1 kilometer ≈ 0.621 miles; 1 mile ≈ 1.609 kilometers; °F = (°C × 9/5) + 32; °C = (°F − 32) × 5/9.",
    suggestions: ["Convert 10 kilometers", "Convert 25 Celsius", "Explain a percentage"]
  },
  {
    keys: ["travel", "trip", "packing", "visa"],
    answer: "For travel planning, confirm passport validity and visa requirements early, keep digital and printed copies of important documents, verify entry rules with official sources, and leave emergency contact details with someone trusted.",
    suggestions: ["Create a packing list", "Give a digital safety tip", "Explain time zones"]
  },
  {
    keys: ["healthy", "health", "exercise", "diet", "sleep", "stress"],
    answer: "General wellness habits include regular physical activity, balanced meals, consistent sleep, hydration, and time to manage stress. For personal medical concerns or symptoms, consult a qualified healthcare professional.",
    suggestions: ["Give a sleep tip", "Explain hydration", "Plan a productive day"]
  },
  {
    keys: ["sleep"],
    answer: "Useful sleep habits include keeping a consistent schedule, avoiding bright screens and heavy meals near bedtime, exercising regularly, and keeping the room quiet, cool, and dark.",
    suggestions: ["Give a wellness tip", "Plan a productive day", "Explain stress"]
  },
  {
    keys: ["motivat", "productive", "productivity", "plan", "goal", "todo", "task"],
    answer: "Use one clear priority, divide it into the smallest next action, schedule a focused block, remove distractions, and review progress at the end of the day.",
    suggestions: ["Create a study plan", "Break down a goal", "Give a time management tip"]
  },
  {
    keys: ["study", "learn", "exam", "revision"],
    answer: "A useful study method is active recall: turn headings into questions, answer them without notes, check gaps, and repeat after a longer interval. Mix short practice sessions with rest.",
    suggestions: ["Create a study schedule", "Explain spaced repetition", "Plan a productive day"]
  },
  {
    keys: ["coding", "code", "programming", "javascript", "python", "html", "css"],
    answer: "For software problems, share the language, relevant code, expected behavior, and exact error. Debug systematically: reproduce the issue, isolate the smallest failing example, inspect inputs, and verify one change at a time.",
    suggestions: ["Debug a JavaScript error", "Explain REST APIs", "Explain Git"]
  },
  {
    keys: ["git", "github", "commit", "branch"],
    answer: "Git tracks file changes locally, while GitHub hosts remote repositories for collaboration. Typical flow: create or switch a branch, edit files, review the diff, commit, and push.",
    suggestions: ["Explain a pull request", "How do I undo a commit?", "How do I create a branch?"]
  },
  {
    keys: ["cyber", "security", "privacy", "phishing", "scam", "malware"],
    answer: "For digital security: use unique passwords and multi-factor authentication, update software, verify unexpected messages before acting, avoid suspicious links, and back up important data.",
    suggestions: ["How do I spot phishing?", "How do I secure a password?", "Explain MFA"]
  },
  {
    keys: ["phishing", "suspicious link", "scam"],
    answer: "Do not open unexpected attachments or links. Verify the sender through a known channel, inspect the real destination before clicking, and report suspicious messages to your organization or service provider.",
    suggestions: ["Explain MFA", "Give a privacy tip", "How do I create a strong password?"]
  },
  {
    keys: ["time zone", "timezone", "utc", "date", "calendar"],
    answer: "Time zones represent local civil time relative to UTC. When scheduling across regions, include a named timezone or UTC offset and account for daylight-saving changes.",
    suggestions: ["Convert UTC to local time", "Plan a trip", "Plan a productive day"]
  },
  {
    keys: ["joke", "funny", "laugh"],
    answer: "Why did the QR code get promoted? It was able to access every opportunity.",
    suggestions: ["Tell me another joke", "Give a productivity tip", "What can you help with?"]
  },
  {
    keys: ["what can you do", "help", "capabilities"],
    answer: "I can answer general questions, explain concepts, help with calculation and planning, give digital-safety tips, and guide you through OnePass features such as facilities, QR codes, access records, profiles, and account security.",
    suggestions: ["How do I use the dashboard?", "Explain Git", "Give a study tip"]
  }
];

function normalize(text) {
  return text.toLowerCase().replace(/[^\w\s-]/g, " ").replace(/\s+/g, " ").trim();
}

function calculateExpression(question) {
  const match = question.match(/(-?\d+(?:\.\d+)?)\s*(\+|plus|-|minus|\*|times|x|\/|divided by)\s*(-?\d+(?:\.\d+)?)/i);
  if (!match) return null;
  const left = Number(match[1]);
  const operator = match[2].toLowerCase();
  const right = Number(match[3]);
  const operations = {
    "+": left + right,
    plus: left + right,
    "-": left - right,
    minus: left - right,
    "*": left * right,
    times: left * right,
    x: left * right,
    "/": right === 0 ? null : left / right,
    "divided by": right === 0 ? null : left / right
  };
  return operations[operator] ?? null;
}

export function answerAssistantQuestion(question, user) {
  const normalized = normalize(question);
  const calculation = calculateExpression(question);
  if (calculation !== null) {
    return {
      answer: `The result is ${Number.isInteger(calculation) ? calculation : calculation.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}.`,
      suggestions: ["Explain the calculation", "Convert a unit", "What can you help with?"]
    };
  }

  const scored = TOPICS.map((topic) => ({
    topic,
    score: topic.keys.reduce((total, key) => total + (normalized.includes(normalize(key)) ? normalize(key).length : 0), 0)
  })).sort((a, b) => b.score - a.score);

  if (scored[0].score > 0) {
    return {
      answer: scored[0].topic.answer,
      suggestions: scored[0].topic.suggestions
    };
  }

  const role = user?.role === "admin" ? "an Admin" : "a Facility user";
  return {
    answer: `I’m ready to help, but I do not have a specific match for that question. As ${role}, you can ask me about facilities, QR codes, access history, transactions, profile settings, account security, or general topics such as study planning, travel, math, coding, health basics, and digital safety.`,
    suggestions: ["What can you help with?", "How do I use the dashboard?", "Give me a productivity tip"]
  };
}
