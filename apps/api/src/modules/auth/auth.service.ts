import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { User, UserRole } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

const accessSecret = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret";
const refreshSecret = process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret";
const accessExpiresIn = "15m";
const refreshExpiresInSeconds = 60 * 60 * 24 * 7;

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

function hashToken(rawToken: string) {
  return createHash("sha256").update(rawToken).digest("hex");
}

function toPublicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signAccessToken(userId: string, role: UserRole) {
  return jwt.sign({ sub: userId, role }, accessSecret, { expiresIn: accessExpiresIn });
}

function signRefreshToken(userId: string) {
  return jwt.sign({ sub: userId, typ: "refresh" }, refreshSecret, {
    expiresIn: refreshExpiresInSeconds,
  });
}

async function storeRefreshToken(userId: string, rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + refreshExpiresInSeconds * 1000);

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });
}

async function issueTokens(userId: string, role: UserRole): Promise<AuthTokens> {
  const accessToken = signAccessToken(userId, role);
  const refreshToken = signRefreshToken(userId);
  await storeRefreshToken(userId, refreshToken);
  return { accessToken, refreshToken };
}

export async function register(payload: RegisterInput) {
  const existingUser = await prisma.user.findUnique({ where: { email: payload.email } });
  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const user = await prisma.user.create({
    data: {
      email: payload.email,
      fullName: payload.fullName,
      passwordHash,
      role: payload.role ?? "viewer",
    },
  });

  const tokens = await issueTokens(user.id, user.role);
  return { user: toPublicUser(user), ...tokens };
}

export async function login(payload: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: payload.email } });
  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isMatch = await bcrypt.compare(payload.password, user.passwordHash);
  if (!isMatch) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const tokens = await issueTokens(user.id, user.role);
  return { user: toPublicUser(user), ...tokens };
}

export async function rotateRefreshToken(refreshToken: string) {
  const decoded = jwt.verify(refreshToken, refreshSecret) as { sub: string; typ?: string };
  if (decoded.typ !== "refresh") {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const hashed = hashToken(refreshToken);
  const tokenRecord = await prisma.refreshToken.findUnique({ where: { tokenHash: hashed } });
  if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  await prisma.refreshToken.update({
    where: { id: tokenRecord.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueTokens(user.id, user.role);
  return { user: toPublicUser(user), ...tokens };
}

export async function logout(refreshToken: string) {
  const hashed = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashed, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, accessSecret) as { sub: string; role: UserRole };
}
