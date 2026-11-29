
import { Router } from "express";



import { authMiddleware } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/role.middleware";

import {
  createEventSchema,
  updateEventSchema,
  eventIdSchema,
  eventQuerySchema,
} from "./event.validation";
import { eventController } from "./event.controller";
import { validateBody, validateParams, validateQuery } from "../../middleware/validation.middleware";



const router = Router();

// Create event 
router.post(
  "/",
  authMiddleware,
  authorize("organizer"),
  validateBody(createEventSchema),
  eventController.createEvent
);

// Get all events 
router.get(
  "/",
  validateQuery(eventQuerySchema),
  eventController.getAllEvents
);

// Get single event 
router.get(
  "/:id",
  validateParams(eventIdSchema),
  eventController.getSingleEvent
);

// Update event 
router.patch(
  "/:id",
  authMiddleware,
  authorize("organizer"),
  validateParams(eventIdSchema),
  validateBody(updateEventSchema),
  eventController.updateEvent
);

// Delete event
router.delete(
  "/:id",
  authMiddleware,
  authorize("organizer"),
  validateParams(eventIdSchema),
  eventController.deleteEvent
);

export const eventRouter=router ;
