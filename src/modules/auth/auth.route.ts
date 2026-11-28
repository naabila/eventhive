
import { Router } from "express";
import {
  loginSchema,
  signupSchema,
} from "./auth.validation";
import { validateBody } from "../../middleware/validation.middleware";
import { authController } from "./auth.controller";


const router = Router();

router.post(
  "/signup",
  validateBody(signupSchema),
  authController.signUp,
);

router.post(
  "/login",
  validateBody(loginSchema),
  authController.login,
);

export const authRouter=router;
