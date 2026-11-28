import type { NextFunction, Request, Response } from "express";
import { AppError, type IErrorDetail } from "../utils/AppError";
import type { ZodType } from "zod";



export const validateBody = (schema: ZodType) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors: IErrorDetail[] = result.error.issues.map(
        (issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }),
      );

      return next(
        new AppError(400, "Validation Error", errors),
      );
    }

    // Store parsed data, including Zod defaults
    req.body = result.data;

    next();
  };
};

export const validateParams = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const errors: IErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new AppError(400, "Validation Error", errors));
    }

    next();
  };
};

export const validateQuery = (schema: ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors: IErrorDetail[] = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return next(new AppError(400, "Validation Error", errors));
    }

    next();
  };
};