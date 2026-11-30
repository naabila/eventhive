
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express5 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
};

// src/middleware/notFound.middleware.ts
var notFoundMiddleware = (req, res, next) => {
  next(
    new AppError(
      404,
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
};

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors;
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Resource already exists";
  }
  res.status(statusCode).json({
    success: false,
    message,
    ...errors && { errors }
  });
};

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.validation.ts
var import_zod = require("zod");
var signupSchema = import_zod.z.object({
  name: import_zod.z.string().trim().min(1, "Name is required"),
  email: import_zod.z.string().trim().email("Please provide a valid email"),
  password: import_zod.z.string().min(1, "Password is required"),
  role: import_zod.z.enum(["attendee", "organizer"]).default("attendee")
});
var loginSchema = import_zod.z.object({
  email: import_zod.z.string().trim().email("Please provide a valid email"),
  password: import_zod.z.string().min(1, "Password is required")
});

// src/middleware/validation.middleware.ts
var validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map(
        (issue) => ({
          field: issue.path.join("."),
          message: issue.message
        })
      );
      return next(
        new AppError(400, "Validation Error", errors)
      );
    }
    req.body = result.data;
    next();
  };
};
var validateParams = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message
      }));
      return next(new AppError(400, "Validation Error", errors));
    }
    next();
  };
};
var validateQuery = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message
      }));
      return next(new AppError(400, "Validation Error", errors));
    }
    next();
  };
};

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expiration: process.env.JWT_EXPIRES_IN
};
var env_default = config;

// src/config/db.ts
var pool = new import_pg.Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee'
          CHECK (role IN ('attendee', 'organizer')),

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL,
        total_seats INTEGER NOT NULL CHECK (total_seats > 0),
        available_seats INTEGER NOT NULL,
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INTEGER NOT NULL REFERENCES users(id),

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        CONSTRAINT valid_available_seats CHECK (
          available_seats >= 0
          AND available_seats <= total_seats
        )
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL
          REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INTEGER NOT NULL REFERENCES users(id),
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
          CHECK (status IN ('confirmed', 'cancelled')),

        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      CREATE OR REPLACE FUNCTION update_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    await pool.query(`
      DROP TRIGGER IF EXISTS users_updated_at ON users;

      CREATE TRIGGER users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
    `);
    await pool.query(`
      DROP TRIGGER IF EXISTS events_updated_at ON events;

      CREATE TRIGGER events_updated_at
      BEFORE UPDATE ON events
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
    `);
    await pool.query(`
      DROP TRIGGER IF EXISTS bookings_updated_at ON bookings;

      CREATE TRIGGER bookings_updated_at
      BEFORE UPDATE ON bookings
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at();
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_events_organizer_id
      ON events(organizer_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_events_created_at
      ON events(created_at DESC);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_event_id
      ON bookings(event_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id
      ON bookings(attendee_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_status
      ON bookings(status);
    `);
    console.log("EventHive database initialized successfully!");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
};

// src/modules/auth/auth.service.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_bcrypt = __toESM(require("bcrypt"), 1);
var SALT_ROUNDS = 10;
var signUp = async (payload) => {
  const { name, email, password, role } = payload;
  const hashedPassword = await import_bcrypt.default.hash(
    password,
    SALT_ROUNDS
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
      [name, email, hashedPassword, role]
    );
    return result.rows[0];
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
};
var login = async (payload) => {
  const { email, password } = payload;
  const result = await pool.query(
    `
      SELECT id, name, email, password, role
      FROM users
      WHERE email = $1
    `,
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const isPasswordMatched = await import_bcrypt.default.compare(
    password,
    user.password
  );
  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  const token = import_jsonwebtoken.default.sign(
    {
      id: user.id,
      role: user.role
    },
    secret,
    {
      expiresIn
    }
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signUp,
  login
};

// src/modules/auth/auth.controller.ts
var signUp2 = async (req, res) => {
  const result = await authService.signUp(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result
  });
};
var login2 = async (req, res) => {
  const result = await authService.login(req.body);
  res.status(201).json({
    success: true,
    message: "Login successful",
    data: result
  });
};
var authController = {
  signUp: signUp2,
  login: login2
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post(
  "/signup",
  validateBody(signupSchema),
  authController.signUp
);
router.post(
  "/login",
  validateBody(loginSchema),
  authController.login
);
var authRouter = router;

// src/modules/event/event.route.ts
var import_express2 = require("express");

// src/middleware/auth.middleware.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, "Unauthorized: Token is required");
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
    if (!token) {
      throw new AppError(401, "Unauthorized: Invalid token");
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }
    const decoded = import_jsonwebtoken2.default.verify(token, secret);
    if (typeof decoded === "string" || typeof decoded.id !== "number" || !Number.isInteger(decoded.id) || decoded.role !== "attendee" && decoded.role !== "organizer") {
      throw new AppError(401, "Unauthorized: Invalid token");
    }
    const user = decoded;
    req.user = {
      id: user.id,
      role: user.role
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof import_jsonwebtoken2.default.JsonWebTokenError || error instanceof import_jsonwebtoken2.default.TokenExpiredError) {
      next(new AppError(401, "Unauthorized: Invalid or expired token"));
      return;
    }
    next(error);
  }
};

// src/middleware/role.middleware.ts
var authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new AppError(401, "Unauthorized: Please login first")
      );
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "Forbidden: You do not have permission")
      );
    }
    next();
  };
};

// src/modules/event/event.validation.ts
var import_zod2 = require("zod");
var createEventSchema = import_zod2.z.object({
  title: import_zod2.z.string().trim().min(1, "Title is required"),
  description: import_zod2.z.string().trim().min(1, "Description is required"),
  category: import_zod2.z.string().trim().min(1, "Category is required"),
  date: import_zod2.z.string().datetime({
    message: "Date must be a valid ISO datetime"
  }),
  location: import_zod2.z.string().trim().min(1, "Location is required"),
  total_seats: import_zod2.z.number().int().positive(
    "Total seats must be greater than 0"
  ),
  price: import_zod2.z.number().nonnegative(
    "Price cannot be negative"
  )
});
var updateEventSchema = import_zod2.z.object({
  title: import_zod2.z.string().trim().min(1).optional(),
  description: import_zod2.z.string().trim().min(1).optional(),
  category: import_zod2.z.string().trim().min(1).optional(),
  date: import_zod2.z.string().datetime().optional(),
  location: import_zod2.z.string().trim().min(1).optional(),
  total_seats: import_zod2.z.number().int().positive().optional(),
  price: import_zod2.z.number().nonnegative().optional()
}).strict().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
);
var eventIdSchema = import_zod2.z.object({
  id: import_zod2.z.coerce.number().int().positive(
    "Event ID must be a positive integer"
  )
});
var eventQuerySchema = import_zod2.z.object({
  search: import_zod2.z.string().optional()
});

// src/modules/event/event.service.ts
var createEvent = async (payload, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const result = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  const result = await pool.query(
    `SELECT *
     FROM events
     WHERE (
       $1::text IS NULL
       OR title ILIKE '%' || $1 || '%'
       OR description ILIKE '%' || $1 || '%'
     )
     ORDER BY created_at DESC`,
    [search?.trim() || null]
  );
  return result.rows;
};
var getSingleEvent = async (eventId) => {
  const result = await pool.query(
    `SELECT
       e.*,
       json_build_object(
         'id', u.id,
         'name', u.name,
         'email', u.email
       ) AS organizer
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [eventId]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }
  return result.rows[0];
};
var updateEvent = async (eventId, organizerId, payload) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }
    const event = eventResult.rows[0];
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not allowed to update this event");
    }
    const fields = [];
    const values = [];
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price"
    ];
    for (const field of allowedFields) {
      if (payload[field] !== void 0) {
        values.push(payload[field]);
        fields.push(`${field} = $${values.length}`);
      }
    }
    if (payload.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [eventId]
      );
      const sold = Number(soldResult.rows[0].sold);
      const newAvailableSeats = payload.total_seats - sold;
      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          "Total seats cannot be less than tickets already sold"
        );
      }
      values.push(newAvailableSeats);
      fields.push(`available_seats = $${values.length}`);
    }
    fields.push("updated_at = CURRENT_TIMESTAMP");
    values.push(eventId);
    const updateResult = await client.query(
      `UPDATE events
       SET ${fields.join(", ")}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );
    await client.query("COMMIT");
    return updateResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEvent = async (eventId, organizerId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }
    const event = eventResult.rows[0];
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not allowed to delete this event");
    }
    const bookingResult = await client.query(
      `SELECT id
       FROM bookings
       WHERE event_id = $1
       AND status = 'confirmed'
       LIMIT 1`,
      [eventId]
    );
    if (bookingResult.rows.length > 0) {
      throw new AppError(
        400,
        "Cannot delete an event with confirmed bookings"
      );
    }
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [eventId]
    );
    await client.query("COMMIT");
    return null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var eventService = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const result = await eventService.createEvent(
    req.body,
    req.user.id
  );
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result
  });
};
var getAllEvents2 = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : void 0;
  const result = await eventService.getAllEvents(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result
  });
};
var getSingleEvent2 = async (req, res) => {
  const eventId = Number(req.params.id);
  const result = await eventService.getSingleEvent(eventId);
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: result
  });
};
var updateEvent2 = async (req, res) => {
  const eventId = Number(req.params.id);
  const result = await eventService.updateEvent(
    eventId,
    req.user.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result
  });
};
var deleteEvent2 = async (req, res) => {
  const eventId = Number(req.params.id);
  await eventService.deleteEvent(eventId, req.user.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null
  });
};
var eventController = {
  createEvent: createEvent2,
  getSingleEvent: getSingleEvent2,
  getAllEvents: getAllEvents2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.route.ts
var router2 = (0, import_express2.Router)();
router2.post(
  "/",
  authMiddleware,
  authorize("organizer"),
  validateBody(createEventSchema),
  eventController.createEvent
);
router2.get(
  "/",
  validateQuery(eventQuerySchema),
  eventController.getAllEvents
);
router2.get(
  "/:id",
  validateParams(eventIdSchema),
  eventController.getSingleEvent
);
router2.patch(
  "/:id",
  authMiddleware,
  authorize("organizer"),
  validateParams(eventIdSchema),
  validateBody(updateEventSchema),
  eventController.updateEvent
);
router2.delete(
  "/:id",
  authMiddleware,
  authorize("organizer"),
  validateParams(eventIdSchema),
  eventController.deleteEvent
);
var eventRouter = router2;

// src/modules/booking/booking.route.ts
var import_express4 = require("express");

// src/modules/booking/booking.validation.ts
var import_zod3 = require("zod");
var createBookingSchema = import_zod3.z.object({
  event_id: import_zod3.z.number().int().positive(
    "Event ID must be a positive integer"
  ),
  tickets_booked: import_zod3.z.number().int().positive(
    "Tickets booked must be at least 1"
  )
}).strict();
var bookingIdSchema = import_zod3.z.object({
  id: import_zod3.z.coerce.number().int().positive(
    "Booking ID must be a positive integer"
  )
});

// src/modules/booking/booking.controller.ts
var import_express3 = require("express");

// src/modules/booking/booking.service.ts
var createBooking = async (payload, attendeeId) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT *
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(
        403,
        "Organizers cannot book their own events"
      );
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already started"
      );
    }
    if (Number(event.available_seats) < tickets_booked) {
      throw new AppError(
        400,
        "Insufficient available seats for this event"
      );
    }
    const totalPrice = Number(event.price) * tickets_booked;
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [tickets_booked, event_id]
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings (
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        status
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        event_id,
        attendeeId,
        tickets_booked,
        totalPrice,
        "confirmed"
      ]
    );
    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookings = async (userId) => {
  const result = await pool.query(
    `SELECT
       b.id,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );
  return result.rows;
};
var cancelBooking = async (bookingId, userId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const initialBookingResult = await client.query(
      `SELECT id, event_id
       FROM bookings
       WHERE id = $1`,
      [bookingId]
    );
    if (initialBookingResult.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }
    const eventId = initialBookingResult.rows[0].event_id;
    const eventResult = await client.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );
    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }
    const bookingResult = await client.query(
      `SELECT *
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );
    if (bookingResult.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }
    const booking = bookingResult.rows[0];
    const event = eventResult.rows[0];
    if (Number(booking.attendee_id) !== userId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking"
      );
    }
    if (booking.status === "cancelled") {
      throw new AppError(
        409,
        "This booking has already been cancelled"
      );
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started"
      );
    }
    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, eventId]
    );
    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

// src/modules/booking/booking.controller.ts
var createBookin = async (req, res) => {
  const result = await createBooking(
    req.body,
    req.user.id
  );
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result
  });
};
var getUserBookings2 = async (req, res) => {
  const result = await getUserBookings(
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result
  });
};
var cancelBooking2 = async (req, res) => {
  const bookingId = Number(req.params.id);
  const result = await cancelBooking(
    bookingId,
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result
  });
};
var bookingController = {
  createBookin,
  getUserBookings: getUserBookings2,
  cancelBooking: cancelBooking2
};

// src/modules/booking/booking.route.ts
var router3 = (0, import_express4.Router)();
router3.post(
  "/",
  authMiddleware,
  validateBody(createBookingSchema),
  bookingController.createBookin
);
router3.get(
  "/",
  authMiddleware,
  bookingController.getUserBookings
);
router3.patch(
  "/:id/cancel",
  authMiddleware,
  validateParams(bookingIdSchema),
  bookingController.cancelBooking
);
var bookingRouter = router3;

// src/app.ts
var app = (0, import_express5.default)();
var corsOptions = {
  origin: ["http://localhost:3000"],
  optionsSuccessStatus: 200
};
app.use((0, import_cors.default)(corsOptions));
app.use((0, import_cookie_parser.default)());
app.use(import_express5.default.json());
app.use(import_express5.default.text());
app.use(import_express5.default.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "PH"
  });
});
app.use(notFoundMiddleware);
app.use(globalErrorHandler);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(Number(env_default.port), () => {
    console.log(`The Express server is running on the port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map