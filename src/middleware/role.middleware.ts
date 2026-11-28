import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";


type UserRole = "attendee" | "organizer";

export const authorize = (...allowedRoles: UserRole[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (!req.user) {
      return next(
        new AppError(401, "Unauthorized: Please login first"),
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "Forbidden: You do not have permission"),
      );
    }

    next();
  };
};
