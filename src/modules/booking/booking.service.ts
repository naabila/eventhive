import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateBookingInput } from "./booking.validation";

export const createBooking = async (
  payload: CreateBookingInput,
  attendeeId: number
) => {
  const { event_id, tickets_booked } = payload;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find and lock the event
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

    // 2. An organizer cannot book their own event
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(
        403,
        "Organizers cannot book their own events"
      );
    }

    // 3. Check whether the event has already passed
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already started"
      );
    }

    // 4. Check available seats
    if (Number(event.available_seats) < tickets_booked) {
      throw new AppError(
        400,
        "Insufficient available seats for this event"
      );
    }

    // 5. Calculate total price
    const totalPrice =
      Number(event.price) * tickets_booked;

    // 6. Decrease available seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [tickets_booked, event_id]
    );

    // 7. Create booking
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
        "confirmed",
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

export const getUserBookings = async (userId: number) => {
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

// cancel booking
export const cancelBooking = async (
  bookingId: number,
  userId: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find the booking first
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

    // 2. Lock the event row first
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

    // 3. Lock and re-check the booking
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

    // 4. Check booking ownership
    if (Number(booking.attendee_id) !== userId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking"
      );
    }

    // 5. Check booking status
    if (booking.status === "cancelled") {
      throw new AppError(
        409,
        "This booking has already been cancelled"
      );
    }

    // 6. Check event date
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has started"
      );
    }

    // 7. Update booking status
    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );

    // 8. Restore available seats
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

export const bookingService={
    createBooking,getUserBookings,cancelBooking
}