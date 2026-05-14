import crypto from "crypto";
import { db } from "../lib/jsonDb.js";
import { normalizePlan } from "../config/plans.js";

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function createUser({ name, email, password, plan = "FREE" }) {
  const users = db.readUsers();
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((user) => user.email === normalizedEmail)) {
    throw new Error("EMAIL_EXISTS");
  }
  const user = {
    id: `user_${Date.now()}`,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    plan: normalizePlan(plan),
    created_at: new Date().toISOString(),
    subscription_status: "active",
  };
  users.push(user);
  db.writeUsers(users);
  return sanitizeUser(user);
}

export function signInUser({ email, password }) {
  const users = db.readUsers();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((entry) => entry.email === normalizedEmail);
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error("INVALID_CREDENTIALS");
  }
  return sanitizeUser(user);
}

export function getUserById(userId) {
  if (!userId) return null;
  const users = db.readUsers();
  const user = users.find((entry) => entry.id === userId);
  return user ? sanitizeUser(user) : null;
}

export function updateUserPlan(userId, plan) {
  const users = db.readUsers();
  const index = users.findIndex((entry) => entry.id === userId);
  if (index === -1) throw new Error("USER_NOT_FOUND");
  users[index] = { ...users[index], plan: normalizePlan(plan) };
  db.writeUsers(users);
  return sanitizeUser(users[index]);
}

export function resolveUserFromHeaders(headers) {
  const userId = headers["x-user-id"];
  const email = headers["x-user-email"]?.toLowerCase();
  if (!userId && !email) return null;
  const users = db.readUsers();
  const user = users.find((entry) => entry.id === userId || entry.email === email);
  return user ? sanitizeUser(user) : null;
}

function sanitizeUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}
