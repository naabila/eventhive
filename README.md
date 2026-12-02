# EventHive — Event & Ticket Booking Platform

A modular backend API for managing community events, booking tickets, tracking seat availability, and handling role-based access control.

## Overview

EventHive is a RESTful backend application built with Node.js, Express, TypeScript, and PostgreSQL.

It supports two types of users:

- **Attendee:** Can register, log in, browse events, book tickets, view booking history, and cancel their own bookings.
- **Organizer:** Can create, update, and delete their own events, as well as use attendee features. Organizers cannot book their own events.

The application uses JWT authentication, role-based authorization, Zod validation, parameterized SQL queries, and centralized error handling.

## Links

- **Live API:** https://event-hive-psi-flax.vercel.app
- **GitHub Repository:** https://github.com/naabila/eventhive
- **Interview Video:** https://drive.google.com/file/d/1DU61GisUk-e5fKza2aIw9L3aJw-9uHt0/view?usp=sharing
                        https://drive.google.com/file/d/1uAeOjqQf6yM_Lg-jm2Bz4GmmYOZ_J_Gd/view?usp=sharing

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js (22.x/24.x) | JavaScript runtime |
| TypeScript | Type-safe development |
| Express.js 5.x | REST API framework |
| PostgreSQL | Relational database |
| NeonDB | Hosted PostgreSQL database |
| `pg` | Native PostgreSQL driver and connection pooling |
| bcrypt | Password hashing |
| jsonwebtoken | JWT authentication |
| Zod | Request validation |

**Architecture:** Feature-based modular architecture with a layered structure:

`Route → Controller → Service → Database`

No ORM is used. Database operations use parameterized raw SQL queries.

## Features

- User registration and login
- Secure password hashing with bcrypt
- JWT-based authentication
- Role-based access control
- Organizer-only event management
- Public event listing and searching
- Event details with organizer information
- Ticket booking with automatic price calculation
- Real-time seat availability management
- Booking cancellation and seat restoration
- Ownership checks for events and bookings
- PostgreSQL transactions for inventory-related operations
- Centralized error handling
- Zod-based request validation
- Automatic `created_at` and `updated_at` timestamps

## Project Structure

```text
EventHive/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   └── db.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── role.middleware.ts
    │   ├── validate.middleware.ts
    │   ├── error.middleware.ts
    │   └── notFound.middleware.ts
    ├── types/
    │   └── express/
    │       └── index.d.ts
    ├── utils/
    │   └── AppError.ts
    └── modules/
        ├── auth/
        │   ├── auth.route.ts
        │   ├── auth.controller.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.route.ts
        │   ├── event.controller.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.route.ts
            ├── booking.controller.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js 22.x or 24.x
- npm
- A PostgreSQL database (NeonDB can be used)
- Git

### 1. Clone the repository

```bash
git https://github.com/naabila/eventhive.git
```

```bash
cd EventHive
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Use the following example:

```env
PORT=3000

DATABASE_URL=your_postgresql_connection_string

JWT_SECRET=your_long_random_secret_key

JWT_EXPIRES_IN=7d
```

You can use NeonDB to create a PostgreSQL database and obtain your connection string.

**Important:** Never commit your actual `.env` file or database credentials to GitHub.

### 4. Run the application

Start the development server using the development script configured in your `package.json`.

For example:

```bash
npm run dev
```

If your project uses a different script, use the corresponding command from `package.json`.

The API will be available at:

```text
http://localhost:3000
```

If database table initialization is configured in your server startup, the required tables and constraints will be initialized when the application starts.

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Port on which the server runs |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | JWT expiration duration, e.g. `7d` |

## Database Design

EventHive uses three relational database tables.

### Users

Stores user account information.

- `id` — Primary key
- `name` — User's name
- `email` — Unique email address
- `password` — Hashed password
- `role` — `attendee` or `organizer`
- `created_at`
- `updated_at`

### Events

Stores event information.

- `id` — Primary key
- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `available_seats`
- `price`
- `organizer_id` — Foreign key referencing users
- `created_at`
- `updated_at`

### Bookings

Stores ticket booking information.

- `id` — Primary key
- `event_id` — Foreign key referencing events
- `attendee_id` — Foreign key referencing users
- `tickets_booked`
- `total_price`
- `status` — `confirmed` or `cancelled`
- `created_at`
- `updated_at`

Database constraints enforce data integrity, including unique emails, valid roles, positive seat counts, non-negative prices, and foreign key relationships.

## Authentication & Authorization

EventHive uses JSON Web Tokens (JWT) for authentication.

After successful login, the API returns a token containing:

```json
{
  "id": 1,
  "role": "organizer"
}
```

### Authorization Header

Protected endpoints accept either format:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

or:

```http
Authorization: YOUR_JWT_TOKEN
```

### Access Rules

| Role | Permissions |
|---|---|
| Public | Signup, login, browse events, search events, view event details |
| Attendee | All public permissions, book tickets, view own bookings, cancel own bookings |
| Organizer | Attendee permissions except booking own events; create, update, and delete own events |

A missing, malformed, expired, or invalid token returns `401 Unauthorized`.

A valid token without the required permission returns `403 Forbidden`.

---

# API Documentation

## Base URL

Local development:

```text
http://localhost:3000/api/v1
```

Replace the local URL with your deployed API URL when using the live application.

## 1. Authentication Module

### 1.1 Register User

**Endpoint:** `POST /api/v1/auth/signup`

**Access:** Public

**Request Body:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

The `role` field is optional. If omitted, it defaults to `attendee`.

Accepted roles: `attendee`, `organizer`.

**Success Response — 201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Validation failure
- `409` — Email already registered

Passwords are hashed before storage and are never returned in API responses.

### 1.2 Login User

**Endpoint:** `POST /api/v1/auth/login`

**Access:** Public

**Request Body:**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "YOUR_JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Responses:**

- `400` — Validation failure
- `401` — Invalid email or password

The same error message is used for incorrect email and incorrect password.

---

## 2. Events Module

### 2.1 Create Event

**Endpoint:** `POST /api/v1/events`

**Access:** Protected — Organizer only

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

**Request Body:**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TypeScript patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

The `organizer_id` is obtained from the authenticated user's JWT. It must not be supplied by the client.

`available_seats` is initialized to the value of `total_seats`.

**Success Response — 201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TypeScript patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Validation failure
- `401` — Missing or invalid token
- `403` — User is not an organizer

### 2.2 Get All Events

**Endpoint:** `GET /api/v1/events`

**Access:** Public

**Optional Query Parameter:**

```text
GET /api/v1/events?search=TypeScript
```

The `search` parameter performs a case-insensitive partial search against event titles and descriptions.

Events are returned in descending `created_at` order.

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TypeScript patterns.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

An empty result returns `200 OK` with an empty `data` array.

### 2.3 Get Single Event

**Endpoint:** `GET /api/v1/events/:id`

**Access:** Public

**Example:**

```http
GET /api/v1/events/1
```

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TypeScript patterns.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Invalid event ID
- `404` — Event not found

### 2.4 Update Event

**Endpoint:** `PATCH /api/v1/events/:id`

**Access:** Protected — Only the organizer who created the event

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

**Request Body:**

Only the fields that need to be updated should be included.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Updatable fields:**

- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `price`

At least one field is required.

**Seat Adjustment Rules:**

When `total_seats` changes, the system calculates:

`available_seats = new total_seats - confirmed tickets sold`

If the new capacity is lower than the number of confirmed tickets already sold, the request is rejected with `400 Bad Request`.

If `total_seats` is not provided, `available_seats` remains unchanged.

Changing an event's price affects future bookings only. Existing booking prices remain unchanged.

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TypeScript patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Validation failure, empty body, or capacity below tickets sold
- `401` — Missing or invalid token
- `403` — User is not the event owner
- `404` — Event not found

### 2.5 Delete Event

**Endpoint:** `DELETE /api/v1/events/:id`

**Access:** Protected — Only the organizer who created the event

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

**Business Rules:**

- Events with confirmed bookings cannot be deleted.
- If confirmed bookings exist, the API returns `400 Bad Request`.
- Events without confirmed bookings can be deleted.
- Remaining cancelled bookings are removed through the event foreign key's cascade delete behavior.

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Responses:**

- `400` — Event has confirmed bookings
- `401` — Missing or invalid token
- `403` — User is not the event owner
- `404` — Event not found

---

## 3. Bookings Module

### 3.1 Book Event Tickets

**Endpoint:** `POST /api/v1/bookings`

**Access:** Protected — Attendee or Organizer

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

**Request Body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business Rules:**

1. The event must exist.
2. Organizers cannot book their own events.
3. The event date must not have passed.
4. Requested tickets must not exceed available seats.
5. The total price is calculated using the event's current price.
6. Available seats are decreased after a successful booking.
7. A booking is created with `confirmed` status.

**Success Response — 201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Validation failure, insufficient seats, or event already passed
- `401` — Missing or invalid token
- `403` — Organizer attempting to book their own event
- `404` — Event not found

### 3.2 Get User Bookings

**Endpoint:** `GET /api/v1/bookings`

**Access:** Protected — Any authenticated user

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The API returns only the authenticated user's bookings, ordered by newest first.

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

If the user has no bookings, the API returns `200 OK` with:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": []
}
```

**Error Responses:**

- `401` — Missing or invalid token

### 3.3 Cancel Booking

**Endpoint:** `PATCH /api/v1/bookings/:id/cancel`

**Access:** Protected — Any authenticated user who owns the booking

**Headers:**

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

**Example:**

```http
PATCH /api/v1/bookings/1/cancel
```

**Business Rules:**

1. The booking must exist.
2. Only the booking owner can cancel it.
3. An already cancelled booking cannot be cancelled again.
4. A booking cannot be cancelled after the event has started.
5. The booking status changes to `cancelled`.
6. The cancelled tickets are restored to the event's available seats.

Cancellation does not delete the booking record.

**Success Response — 200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Error Responses:**

- `400` — Invalid ID or event already started
- `401` — Missing or invalid token
- `403` — Booking belongs to another user
- `404` — Booking not found
- `409` — Booking already cancelled

---

## Response Format

### Standard Success Response

All successful API responses follow this structure:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

### Standard Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Tickets booked must be at least 1"
    }
  ]
}
```

The `errors` array is optional for business-rule failures.

Raw SQL errors and stack traces are not exposed to clients.

### HTTP Status Codes

| Status | Meaning |
|---|---|
| `200` | Successful operation |
| `201` | Resource created successfully |
| `400` | Validation or business-rule failure |
| `401` | Unauthorized |
| `403` | Forbidden |
| `404` | Resource not found |
| `409` | Conflict |
| `500` | Internal server error |

## Important Business Rules

- Users can have either `attendee` or `organizer` roles.
- All events are publicly visible.
- Only organizers can create events.
- Organizers can only update or delete their own events.
- Organizers cannot book their own events.
- Available seats are initialized to total seats.
- Booking tickets decreases available seats.
- Cancelling a booking restores available seats.
- Events with confirmed bookings cannot be deleted.
- Cancelling a booking changes its status; it does not remove the booking record.
- Updating total seats recalculates available seats using confirmed tickets sold.
- Changing event prices does not affect existing bookings.
- Users can view only their own booking history.
- Resource existence is checked before ownership permissions.
- Booking and cancellation inventory changes are handled transactionally.

## Security & Error Handling

The application includes:

- bcrypt password hashing with an appropriate salt-round value
- JWT verification middleware
- Role-based authorization middleware
- Zod validation for request bodies, query parameters, and path parameters
- Parameterized PostgreSQL queries to prevent SQL injection
- Custom `AppError` class
- Centralized Express error-handling middleware
- Database constraints for data integrity
- Environment variables for sensitive configuration

## Testing

API endpoints can be tested using Postman.

Recommended test scenarios:

### Authentication
- Successful signup and login
- Duplicate email registration
- Invalid credentials
- Missing and invalid JWT
- Invalid user role

### Events
- Create event as organizer
- Attempt event creation as attendee
- Retrieve and search events
- Retrieve nonexistent event
- Update an owned event
- Attempt to update another organizer's event
- Update total seats after bookings
- Attempt to reduce capacity below tickets sold
- Delete events with and without confirmed bookings

### Bookings
- Successful ticket booking
- Booking with insufficient available seats
- Attempt to book an organizer's own event
- Attempt to book a nonexistent or past event
- Retrieve only the authenticated user's bookings
- Cancel an owned booking
- Attempt to cancel another user's booking
- Attempt to cancel an already cancelled booking
- Verify seat restoration after cancellation

## Technical Interview Video

**Selected Questions:**

1. JWT Authentication Flow
2. Role-Based Authorization

**Interview Video Link:** [Add your public Google Drive or unlisted YouTube link]

## Author

**Nabila Islam**

GitHub: https://github.com/naabila

---

**EventHive — Manage Events. Book Tickets. Enjoy Experiences.**