import fs from "fs";
import path from "path";

const dataDir = path.resolve(process.cwd(), "data");

function ensureDataDir() {
  fs.mkdirSync(dataDir, { recursive: true });
}

function readJson(fileName, fallback) {
  ensureDataDir();
  const filePath = path.join(dataDir, fileName);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
    return fallback;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(fileName, value) {
  ensureDataDir();
  const filePath = path.join(dataDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
}

export const db = {
  readUsers: () => readJson("users.json", []),
  writeUsers: (users) => writeJson("users.json", users),
  readUsageLogs: () => readJson("ai_usage_logs.json", []),
  writeUsageLogs: (logs) => writeJson("ai_usage_logs.json", logs),
  readDailyUsage: () => readJson("daily_usage.json", []),
  writeDailyUsage: (rows) => writeJson("daily_usage.json", rows),
  readMonthlyUsage: () => readJson("monthly_usage.json", []),
  writeMonthlyUsage: (rows) => writeJson("monthly_usage.json", rows),
};
