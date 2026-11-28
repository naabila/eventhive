import type { Request, Response } from "express";
import { eventService } from "./event.service";


// POST /api/v1/events
const createEvent= async (req:Request, res:Response) => {
  const result = await eventService.createEvent(
    req.body,
    req.user!.id
  );

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: result,
  });
};

// GET events
const getAllEvents= async (req:Request, res:Response) => {
  const search =
    typeof req.query.search === "string"
      ? req.query.search
      : undefined;

  const result = await eventService.getAllEvents(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: result,
  });
};

// GET single event
const getSingleEvent = async (req:Request, res:Response) => {
  const eventId = Number(req.params.id);

  const result = await eventService.getSingleEvent(eventId);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: result,
  });
};

// update event
const updateEvent= async (req:Request, res:Response) => {
  const eventId = Number(req.params.id);

  const result = await eventService.updateEvent(
    eventId,
    req.user!.id,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: result,
  });
};

// delete event
const deleteEvent= async (req:Request, res:Response) => {
  const eventId = Number(req.params.id);

  await eventService.deleteEvent(eventId, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController={
    createEvent,getSingleEvent,getAllEvents,updateEvent,deleteEvent
}