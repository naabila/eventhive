
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";


//  Create Event
const createEvent = async (
  payload: CreateEventInput,
  organizerId: number
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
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
      organizerId,
    ]
  );

  return result.rows[0];
};

//get all events
const getAllEvents = async (search?: string) => {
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

//get single event
const getSingleEvent = async (eventId: number) => {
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

//Update Event
const updateEvent = async (
  eventId: number,
  organizerId: number,
  payload: UpdateEventInput
) => {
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

    //ownership after checking existence.
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not allowed to update this event");
    }

    const fields: string[] = [];
    const values: unknown[] = [];

  
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ] as const;

    for (const field of allowedFields) {
      if (payload[field] !== undefined) {
        values.push(payload[field]);
        fields.push(`${field} = $${values.length}`);
      }
    }

    // adjust available seats only if total_seats was provided.
    if (payload.total_seats !== undefined) {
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

//Delete Event
const deleteEvent = async (
  eventId: number,
  organizerId: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check event existence first.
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

    // Then check ownership.
    if (event.organizer_id !== organizerId) {
      throw new AppError(403, "You are not allowed to delete this event");
    }

    // Confirmed bookings prevent deletion.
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

export const eventService={
    createEvent,getAllEvents,getSingleEvent,updateEvent,deleteEvent
}
