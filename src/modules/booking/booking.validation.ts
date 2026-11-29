import { z } from "zod";

export const createBookingSchema = z
  .object({
    event_id: z.number().int().positive(
      "Event ID must be a positive integer"
    ),

    tickets_booked: z.number().int().positive(
      "Tickets booked must be at least 1"
    ),
  })
  .strict();

export const bookingIdSchema = z.object({
  id: z.coerce.number().int().positive(
    "Booking ID must be a positive integer"
  ),
});

export type CreateBookingInput = z.infer<
  typeof createBookingSchema
>;