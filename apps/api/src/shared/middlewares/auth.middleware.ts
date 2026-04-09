import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../../modules/auth/auth.service.js";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Missing bearer token" },
    });
  }

  try {
    const token = authHeader.slice("Bearer ".length);
    const decoded = verifyAccessToken(token);
    req.auth = { userId: decoded.sub, role: decoded.role };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Invalid access token" },
    });
  }
}
