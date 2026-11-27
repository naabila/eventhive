
export {};

declare global {
  namespace Express {
    interface User {
      id: number;
      role: "attendee" | "organizer";
    }

    interface Request {
      user?: User;
    }
  }
}
