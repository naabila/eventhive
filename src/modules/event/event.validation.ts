
import { z } from "zod";

//creating an event
export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),

  description: z.string().trim().min(1, "Description is required"),

  category: z.string().trim().min(1, "Category is required"),

  date: z.string().datetime({
    message: "Date must be a valid ISO datetime",
  }),

  location: z.string().trim().min(1, "Location is required"),

  total_seats: z.number().int().positive(
    "Total seats must be greater than 0"
  ),

  price: z.number().nonnegative(
    "Price cannot be negative"
  ),
});

//updating an event
export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1).optional(),

    description: z.string().trim().min(1).optional(),

    category: z.string().trim().min(1).optional(),

    date: z.string().datetime().optional(),

    location: z.string().trim().min(1).optional(),

    total_seats: z.number().int().positive().optional(),

    price: z.number().nonnegative().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field must be provided",
    }
  );

// Event ID validation
export const eventIdSchema = z.object({
  id: z.coerce.number().int().positive(
    "Event ID must be a positive integer"
  ),
});

export const eventQuerySchema = z.object({
  search: z.string().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
