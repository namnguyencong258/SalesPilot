import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { loginSchema, refreshSchema, registerSchema } from "./auth.schemas.js";
import {
  login,
  logout,
  register,
  rotateRefreshToken,
} from "./auth.service.js";

function mapAuthError(error: unknown) {
  if (!(error instanceof Error)) {
    return { status: 500, code: "INTERNAL_ERROR", message: "Unexpected error" };
  }

  switch (error.message) {
    case "EMAIL_ALREADY_EXISTS":
      return { status: 409, code: "EMAIL_ALREADY_EXISTS", message: "Email already exists" };
    case "INVALID_CREDENTIALS":
      return { status: 401, code: "INVALID_CREDENTIALS", message: "Invalid credentials" };
    case "INVALID_REFRESH_TOKEN":
      return { status: 401, code: "INVALID_REFRESH_TOKEN", message: "Invalid refresh token" };
    case "USER_NOT_FOUND":
      return { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
    default:
      return { status: 500, code: "INTERNAL_ERROR", message: "Unexpected error" };
  }
}

export async function registerHandler(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }

  try {
    const result = await register(parsed.data);
    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    const mapped = mapAuthError(error);
    return res.status(mapped.status).json({
      success: false,
      error: { code: mapped.code, message: mapped.message },
    });
  }
}

export async function loginHandler(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }

  try {
    const result = await login(parsed.data);
    return res.json({ success: true, data: result });
  } catch (error) {
    const mapped = mapAuthError(error);
    return res.status(mapped.status).json({
      success: false,
      error: { code: mapped.code, message: mapped.message },
    });
  }
}

export async function refreshHandler(req: Request, res: Response) {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }

  try {
    const result = await rotateRefreshToken(parsed.data.refreshToken);
    return res.json({ success: true, data: result });
  } catch (error) {
    const mapped = mapAuthError(error);
    return res.status(mapped.status).json({
      success: false,
      error: { code: mapped.code, message: mapped.message },
    });
  }
}

export async function logoutHandler(req: Request, res: Response) {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: parsed.error.message },
    });
  }

  await logout(parsed.data.refreshToken);
  return res.json({ success: true, data: { message: "Logged out" } });
}

export async function meHandler(req: Request, res: Response) {
  if (!req.auth?.userId) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Unauthorized" },
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.auth.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "User not found" },
    });
  }

  return res.json({ success: true, data: user });
}
