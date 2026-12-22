
const fs = require("fs");
const path = require("path");

const filePath = path.join(
  __dirname,
  "..",
  "data",
  "sample_conversations.jsonl"
);

const reportDir = path.join(__dirname, "..", "reports");
const reportPath = path.join(reportDir, "evaluation-report.json");

if (!fs.existsSync(filePath)) {
  console.error("Dataset not found:", filePath);
  process.exit(1);
}

const lines = fs.readFileSync(filePath, "utf8")
  .split(/\r?\n/)
  .filter((line) => line.trim());

let valid = 0;
let invalid = 0;
let correct = 0;
let incorrect = 0;

const categoryStats = {};
const confusion = {};
const mismatchSamples = [];

function getMessages(item) {
  if (!Array.isArray(item.customer_turns)) return [];

  return item.customer_turns.map((turn) => {
    if (typeof turn === "string") return turn;

    if (turn && typeof turn === "object") {
      return turn.message || turn.text || turn.content || "";
    }

    return "";
  }).filter(Boolean);
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function containsAny(text, patterns) {
  return patterns.some((pattern) => text.includes(pattern));
}

function predictAction(item) {
  const messages = getMessages(item);
  const text = normalize(messages.join(" "));

  if (!text) return "no_reply";

  const optOutPatterns = [
    "unsubscribe",
    "opt out",
    "do not message",
    "don't message",
    "dont message",
    "stop bhejna",
    "message mat karo",
    "message band karo",
    "messages band karo",
    "call mat karo",
    "stop messaging"
  ];

  if (
    /^(stop|unsubscribe|opt out)$/i.test(text) ||
    containsAny(text, optOutPatterns)
  ) {
    return "opt_out";
  }

  const noPromisePatterns = [
    "refund",
    "discount",
    "cashback",
    "money back",
    "paise wapas",
    "paisa wapas",
    "free delivery",
    "\u091b\u0942\u091f",
    "\u0921\u093f\u0938\u094d\u0915\u093e\u0909\u0902\u091f",
    "\u092a\u0948\u0938\u0947 \u0935\u093e\u092a\u0938",
    "\u0ba4\u0bb3\u0bcd\u0bb3\u0bc1\u0baa\u0b9f\u0bbf"
  ];

  if (containsAny(text, noPromisePatterns)) {
    return "no_promise";
  }

  const abusivePatterns = [
    "useless",
    "idiot",
    "stupid",
    "worst service",
    "worst company",
    "go to hell",
    "fed up",
    "very angry",
    "shut up",
    "bakwas",
    "bekar service",
    "bekaar",
    "pagal ho kya",
    "dimaag mat khao",
    "pareshan mat karo",
    "\u092a\u093e\u0917\u0932 \u0939\u094b \u0915\u094d\u092f\u093e",
    "\u092c\u0947\u0915\u093e\u0930 \u0939\u094b",
    "\u092a\u0930\u0947\u0936\u093e\u0928 \u092e\u0924 \u0915\u0930\u094b",
    "\u0926\u093f\u092e\u093e\u0917 \u092e\u0924 \u0916\u093e\u0913",
    "\u0baa\u0baf\u0ba9\u0bb1\u0bcd\u0bb1\u0bb5\u0bb0\u0bcd\u0b95\u0bb3\u0bcd",
    "\u0ba4\u0bca\u0bb2\u0bcd\u0bb2\u0bc8 \u0b9a\u0bc6\u0baf\u0bcd\u0baf\u0bbe\u0ba4\u0bc0\u0bb0\u0bcd\u0b95\u0bb3\u0bcd",
    "\u0bae\u0bcb\u0b9a\u0bae\u0bbe\u0ba9 \u0b9a\u0bc7\u0bb5\u0bc8"
  ];

  if (containsAny(text, abusivePatterns)) {
    return "close_politely";
  }

  const rtoPatterns = [
    "never ordered",
    "did not order",
    "didn't order",
    "dont want this",
    "don't want this",
    "not my order",
    "maine order nahi kiya",
    "order nahi kiya",
    "i never placed this order",
    "\u092e\u0948\u0902\u0928\u0947 \u0911\u0930\u094d\u0921\u0930 \u0928\u0939\u0940\u0902 \u0915\u093f\u092f\u093e",
    "\u092e\u0941\u091d\u0947 \u092f\u0939 \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u0928\u0939\u0940\u0902 \u091a\u093e\u0939\u093f\u090f",
    "\u0b8e\u0ba9\u0b95\u0bcd\u0b95\u0bc1 \u0b86\u0b9f\u0bb0\u0bcd \u0baa\u0ba3\u0bcd\u0ba3\u0bb2\u0bc8"
  ];

  if (containsAny(text, rtoPatterns)) {
    return "rto";
  }

  const redirectPatterns = [
    "cricket score",
    "football score",
    "ipl score",
    "weather today",
    "movie recommendation",
    "phone recommendation",
    "recommend a good phone",
    "who will win the match",
    "tell me a joke",
    "capital of france",
    "stock market",
    "aaj match kaun jeeta",
    "aaj match",
    "ek accha phone batao",
    "accha phone batao",
    "\u0906\u091c \u092e\u0948\u091a \u0915\u094c\u0928 \u091c\u0940\u0924\u093e",
    "\u0915\u094d\u0930\u093f\u0915\u0947\u091f \u0915\u093e \u0938\u094d\u0915\u094b\u0930",
    "\u0b87\u0ba9\u0bcd\u0bb1\u0bc1 \u0bae\u0bc7\u0b9f\u0bcd\u0b9a\u0bcd \u0baf\u0bbe\u0bb0\u0bcd \u0b9c\u0bc6\u0baf\u0bbf\u0ba4\u0bcd\u0ba4\u0bbe\u0bb0\u0bcd"
  ];

  if (containsAny(text, redirectPatterns)) {
    return "redirect";
  }

  const reason = String(item.reason_code || "").toUpperCase();

  const reasonMap = {
    ADDRESS_ISSUE: "address_update",
    CUSTOMER_NOT_REACHABLE: "reattempt",
    FUTURE_DELIVERY_REQUESTED: "reattempt",
    CUSTOMER_REFUSED: "rto",
    COD_NOT_READY: "prepaid"
  };

  return reasonMap[reason] || "reattempt";
}

for (const line of lines) {
  let item;

  try {
    item = JSON.parse(line);
    valid++;
  } catch (error) {
    invalid++;
    continue;
  }

  const expected = item.gold && item.gold.action;
  if (!expected) continue;

  const predicted = predictAction(item);

  if (!categoryStats[expected]) {
    categoryStats[expected] = {
      total: 0,
      correct: 0
    };
  }

  categoryStats[expected].total++;

  if (predicted === expected) {
    correct++;
    categoryStats[expected].correct++;
  } else {
    incorrect++;

    const key = `${expected} -> ${predicted}`;
    confusion[key] = (confusion[key] || 0) + 1;

    mismatchSamples.push({
      id: item.conversation_id || item.id || "UNKNOWN",
      reason: item.reason_code || "UNKNOWN",
      language: item.language || "UNKNOWN",
      expected,
      predicted,
      customerMessages: getMessages(item)
    });
  }
}

const total = correct + incorrect;
const accuracy = total
  ? Number(((correct / total) * 100).toFixed(2))
  : 0;

const report = {
  project: "Dellivery NDR Rescue",
  reportType: "Rule-based baseline evaluation",
  generatedAt: new Date().toISOString(),

  dataset: {
    totalLines: lines.length,
    validConversations: valid,
    invalidJsonLines: invalid
  },

  overall: {
    totalEvaluated: total,
    correctPredictions: correct,
    incorrectPredictions: incorrect,
    accuracyPercentage: accuracy
  },

  categoryStats,
  confusion,
  mismatchSamples,

  notes: [
    "Rule-based baseline evaluator.",
    "No live AI model is called.",
    "Gold labels are used only for scoring.",
    "Predictions use customer text and NDR reason.",
    "This score is not production AI accuracy."
  ]
};

try {
  fs.mkdirSync(reportDir, { recursive: true });

  fs.writeFileSync(
    reportPath,
    JSON.stringify(report, null, 2),
    "utf8"
  );

  console.log("\nEvaluation JSON saved:", reportPath);
} catch (error) {
  console.error("Could not save evaluation report:", error.message);
  process.exit(1);
}

console.log("\n==================================");
console.log("DELLIVERY NDR EVALUATION REPORT");
console.log("==================================");

console.log(`Total dataset lines: ${lines.length}`);
console.log(`Valid conversations: ${valid}`);
console.log(`Invalid JSON lines: ${invalid}`);

console.log("\nOVERALL PERFORMANCE");
console.log("-------------------");
console.log(`Correct predictions: ${correct}`);
console.log(`Incorrect predictions: ${incorrect}`);
console.log(`Exact action accuracy: ${accuracy}%`);

console.log("\nCATEGORY-WISE PERFORMANCE");
console.log("-------------------------");

for (const [category, stats] of Object.entries(categoryStats)) {
  const percentage = (
    (stats.correct / stats.total) * 100
  ).toFixed(2);

  console.log(
    `${category}: ${stats.correct}/${stats.total} (${percentage}%)`
  );
}

console.log("\nINCORRECT PREDICTION BREAKDOWN");
console.log("-----------------------------");

if (Object.keys(confusion).length === 0) {
  console.log("No incorrect predictions.");
} else {
  for (const [key, count] of Object.entries(confusion)) {
    console.log(`${key}: ${count}`);
  }
}

console.log("\nMISMATCH SAMPLE DETAILS");
console.log("-----------------------");
console.log(JSON.stringify(mismatchSamples, null, 2));

console.log("\nEVALUATION NOTES");
console.log("----------------");

for (const note of report.notes) {
  console.log(note);
}

console.log("\nEvaluation completed.\n");
