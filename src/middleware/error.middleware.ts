
import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

export const globalErrorHandler: ErrorRequestHandler = (
  err:any,
  req:Request,
  res:Response,
  next:NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err?.code === "23505") {
    // PostgreSQL unique_violation
    statusCode = 409;
    message = "Resource already exists";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};
