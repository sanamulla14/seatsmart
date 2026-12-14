# SeatSmart

SeatSmart is an event registration app with an automatic waitlist. It solves a common organiser problem: an event has a fixed number of seats, and when someone cancels, the next person in line should get the seat without any manual work.

## Features

- Sign up and log in (passwords hashed with bcrypt, sessions use JWT)
- Create events with a title, date and seat capacity
- Browse events as cards with a live seat map, search, and Open/Full filters
- Register for an event; when it is full, new people join the waitlist in order
- One registration per email per event (duplicates are rejected)
- Cancelling a confirmed registration promotes the oldest waitlisted person automatically
- Input validation on the client and the server, with clear error messages

## Technologies

MongoDB (Atlas), Express.js 5, React 19 (Vite), Node.js, Mongoose, React Router, bcryptjs, jsonwebtoken.

## Application architecture

```
server/
  index.js                app setup, error handling, DB connection
  middleware/auth.js      verifies the JWT and sets req.user
  models/User.js          name, unique email, bcrypt hash
  models/Event.js         event schema (includes confirmedCount, createdBy)
  models/Registration.js  registration schema, unique (event, email) index
  routes/auth.js          register, login, me
  routes/events.js        events and registrations
  seed.js                 creates the demo user
client/src/
  api.js                  fetch wrapper (adds the token, normalises errors)
  context/AuthContext.jsx login state and session restore
  components/             Navbar, ProtectedLayout, SeatGrid
  pages/                  Login, Events, CreateEvent, EventDetail
```

**How the waitlist stays correct.** `confirmedCount` on each event tracks taken seats. A seat is claimed with a single conditional database update, so two simultaneous requests cannot both take the last seat. Registering and cancelling run inside MongoDB transactions, so the registration and the seat count change together. A unique index on (event, email) prevents duplicate registrations.

## API

All `/api/events` routes need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in, returns a token |
| GET | /api/auth/me | Current user |
| GET | /api/events | List events |
| POST | /api/events | Create an event |
| GET | /api/events/:eventId | Get one event |
| GET | /api/events/:eventId/registrations | List registrations |
| POST | /api/events/:eventId/registrations | Register (confirmed or waitlisted) |
| DELETE | /api/events/:eventId/registrations/:registrationId | Cancel and promote |

## Setup and installation

1. Install Node.js 22 or later.
2. Have a MongoDB deployment that supports transactions (MongoDB Atlas works).
3. Clone the repository:
   ```
   git clone <your-repo-url>
   cd SeatSmart
   ```
4. Install the server:
   ```
   cd server
   npm install
   ```
   Copy `.env.example` to `.env` and fill in:
   ```
   MONGO_URI=your-mongodb-connection-string
   JWT_SECRET=a-long-random-string
   ```
   To generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
5. Install the client:
   ```
   cd ../client
   npm install
   ```

## Running the application

Use two terminals.

```
# Terminal 1: API on http://localhost:5000
cd server
node index.js

# Terminal 2: app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173 and create an account, or use the demo login below.

### Demo login

Run this once from the `server` folder to create the demo user in your database:

```
node seed.js
```

Then log in with:

- Email: `demo@seatsmart.com`
- Password: `Demo@1234`

## Testing

Major workflows were tested manually in the browser. Tick each item only after checking it yourself.

- [ ] Sign up with an empty name, a bad email, or a short password: a clear error shows
- [ ] Sign up, log out, log in again; a wrong password is rejected
- [ ] Opening /events while logged out redirects to the login page
- [ ] Create an event with capacity 1; the seat map shows one free seat
- [ ] Register person A: confirmed. Register person B: waitlisted at position 1
- [ ] Register the same email twice: rejected with a clear message
- [ ] Cancel A: B becomes confirmed and the seat count stays 1 / 1
- [ ] Refresh the page while logged in: the session is kept
- [ ] Call `GET /api/events` with no token: returns 401

## Screenshots

| Login | Events |
|---|---|
| ![Login](screenshots/login.png) | ![Events](screenshots/events.png) |

| Create event | Event detail with waitlist |
|---|---|
| ![Create event](screenshots/create-event.png) | ![Event detail](screenshots/event-detail.png) |

## AI development experience (Code0)

I used the Code0 (CodeZero) VS Code extension with GitHub Copilot as its agent. Setup took significant time: it needed Copilot CLI installed and signed in, and the repository connected to GitHub before it would run tasks. Its Run step did not edit my files, so I applied the code it showed by hand.

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | Planning the event and registration API | Produced a plan for the Event and Registration models and routes | Read the plan and checked it covered the capacity rule, duplicate emails and oldest-first promotion | Approved the plan |
| 2 | Writing the models and routes | Showed the full code in chat with explanations, without editing files | Created the files myself, ran them, and tested waitlisting, promotion, duplicates (409) and validation (400) | Working API |
| 3 | Reviewing routes/events.js for bugs | Listed three risks: a race between cancel and waitlist join, transactions needing a replica set, and confirmedCount drift | Checked each against the code. I agree all three are plausible but have not reproduced the race | Documented as known limitations |

Other tools: I also used Claude for environment setup, debugging and planning.
## Known limitations

- Cancel buttons are only shown to the event creator and to the registrant with the matching email, but the API does not enforce this yet; any logged-in user could call the DELETE endpoint directly.
- A registration can use any name and email, not only the logged-in user's.
- There is no password reset or email verification.
- There are no automated tests yet; testing is manual (see the checklist above).
- Events created before login was added have no creator, so only registrants can cancel their own entries on them.
