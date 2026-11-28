
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

interface AuthPayload extends JwtPayload {
  id: number;
  role: "attendee" | "organizer";
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(401, "Unauthorized: Token is required");
    }

    // Accept both Bearer token and raw token
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      throw new AppError(401, "Unauthorized: Invalid token");
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, secret);

    // Validate decoded payload
    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number" ||
      !Number.isInteger(decoded.id) ||
      (decoded.role !== "attendee" &&
        decoded.role !== "organizer")
    ) {
      throw new AppError(401, "Unauthorized: Invalid token");
    }

    const user = decoded as AuthPayload;

    req.user = {
      id: user.id,
      role: user.role,
    };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      next(new AppError(401, "Unauthorized: Invalid or expired token"));
      return;
    }

    next(error);
  }
};
