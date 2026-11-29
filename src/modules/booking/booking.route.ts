import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import {
  createBookingSchema,
  bookingIdSchema,
} from "./booking.validation";
import { validateBody, validateParams } from "../../middleware/validation.middleware";
import { bookingController } from "./booking.controller";



const router = Router();

// Book event tickets
router.post(
  "/",
  authMiddleware,
  validateBody(createBookingSchema),
  bookingController.createBookin
);

// user's bookings
router.get(
  "/",
  authMiddleware,
  bookingController.getUserBookings
);

// Cancel booking
router.patch(
  "/:id/cancel",
  authMiddleware,
  validateParams(bookingIdSchema),
  bookingController.cancelBooking
);

export const bookingRouter =router;