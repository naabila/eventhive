import {type Request, type Response } from "express";
import * as bookingService from "./booking.service";

// create booking
export const createBookin = async (
  req:Request,
  res:Response
) => {
  const result = await bookingService.createBooking(
    req.body,
    req.user!.id
  );

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: result,
  });
};

// get booking
export const getUserBookings = async (
  req:Request,
  res:Response
) => {
  const result = await bookingService.getUserBookings(
    req.user!.id
  );

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: result,
  });
};

// update bookings
export const cancelBooking = async (
 req:Request,
  res:Response
) => {
  const bookingId = Number(req.params.id);

  const result = await bookingService.cancelBooking(
    bookingId,
    req.user!.id
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: result,
  });
};

export const bookingController={
    createBookin,getUserBookings,cancelBooking
}