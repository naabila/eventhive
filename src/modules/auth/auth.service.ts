import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import jwt, { type SignOptions } from "jsonwebtoken";
import bcrypt from "bcrypt";
import type { LoginInput, SignupInput } from "./auth.validation";
import config from "../../config/env";

const SALT_ROUNDS=10;
// Signup
const signUp= async(payload:SignupInput)=>{
    const{name,email,password,role}= payload;
    //hash password
     const hashedPassword = await bcrypt.hash(
    password,
    SALT_ROUNDS,
  );
   try {
    const result = await pool.query(
      `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4)
        RETURNING
          id,
          name,
          email,
          role,
          created_at,
          updated_at
      `,
      [name, email, hashedPassword, role],
    );

    return result.rows[0];
  } catch (error: unknown) {
    // PostgreSQL 23505 = unique violation
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(409, "Email already registered");
    }

    throw error;
  }
}

// login
export const login = async (payload: LoginInput) => {
  const { email, password } = payload;

  const result = await pool.query(
    `
      SELECT id, name, email, password, role
      FROM users
      WHERE email = $1
    `,
    [email],
  );

  const user = result.rows[0];

  // Use the same message for unknown email and incorrect password
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isPasswordMatched = await bcrypt.compare(
    password,
    user.password,
  );

  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const secret = config.jwt_secret;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const expiresIn = (
    config.jwt_expiration || "7d"
  ) as NonNullable<SignOptions["expiresIn"]>;

  // Assignment requires exactly id and role in the JWT payload
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    secret,
    {
      expiresIn,
    },
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService={
    signUp,login
}