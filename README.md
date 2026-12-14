# SeatSmart

An event registration API with an automatic waitlist. Organisers create events with a seat limit. When an event is full, new registrations join a waitlist, and when a confirmed attendee cancels, the oldest waitlisted person is promoted automatically.

## Features

- Create and list events (title, date, capacity)
- Register for an event with name and email
- Full events automatically waitlist new registrations
- One registration per email per event (duplicates are rejected)
- Cancelling a confirmed registration promotes the oldest waitlisted registration
- Input validation and consistent JSON error responses

## Technologies

MongoDB Atlas, Express.js, Node.js, Mongoose. A React frontend is not built yet (see Known Limitations).

## Architecture

    server/
      index.js                app setup, error handling, DB connection
      models/Event.js         event schema (includes confirmedCount)
      models/Registration.js  registration schema with unique (event, email) index
      routes/events.js        event and registration endpoints

`confirmedCount` on each event tracks taken seats. A seat is claimed with a single conditional database update, so two simultaneous requests cannot both take the last seat. Registering and cancelling run inside MongoDB transactions so the registration and seat count change together. A unique index on (event, email) prevents duplicate registrations.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Server check |
| GET | /api/events | List events |
| POST | /api/events | Create an event |
| POST | /api/events/:eventId/registrations | Register (confirmed or waitlisted) |
| DELETE | /api/events/:eventId/registrations/:registrationId | Cancel and promote |

## Setup

1. Install Node.js 22 or later.
2. Create a free MongoDB Atlas cluster (transactions need a replica set, which Atlas provides).
3. Clone the repo and install packages:

        git clone https://github.com/sanamulla14/seatsmart.git
        cd seatsmart/server
        npm install

4. Create `server/.env` with your own connection string:

        MONGO_URI=mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/seatsmart

## Run

    cd server
    npx nodemon index.js

The server prints `Running on 5000`.

## Testing

I tested the main workflows manually with PowerShell requests:

- Registering for a full event returns status `waitlisted`
- Cancelling a confirmed registration promoted the waitlisted person to `confirmed`
- Registering the same email twice returned 409
- Creating an event with capacity 0 returned 400

Screenshots of these tests are in the `screenshots` folder.

## AI development experience (Code0)

I used the Code0 (CodeZero) VS Code extension with GitHub Copilot as its agent. Setting it up took significant time: it needed Copilot CLI installed and signed in, and the repository connected to GitHub before it would run tasks. Its Run step did not edit my files, so I applied its code by hand.

1. **Planning the API.** I asked Code0 to plan the Event and Registration models and routes. It produced a plan, which I read and approved. I checked that it covered the capacity rule, duplicate emails and oldest-first promotion.
2. **Writing the models and routes.** I asked Code0 to show the code in chat without editing files. I created the files myself and ran them. I verified the behaviour with the tests above, and reviewed how `confirmedCount`, the unique index and the transactions work together.
3. **Reviewing for bugs.** I asked Code0 to review `routes/events.js` and list the top 3 risks. I checked each against the code:
   - **Concurrent cancel and waitlist join** can leave a seat free while someone stays waitlisted, because a waitlist insert does not write to the Event document and so may not conflict with the cancellation. I agree this is plausible, but I have not reproduced it because it needs simultaneous requests. It is listed as a limitation. A likely fix is to also update the Event when someone joins the waitlist.
   - **Transactions need a replica set.** I agree. This is noted in the setup steps.
   - **`confirmedCount` can drift** if registrations are changed outside these routes. I agree. This is listed as a limitation.

Other tools: I also used Claude for environment setup help, debugging and planning. I drafted this README with Claude's help, then reviewed and edited it, and I ran all the tests myself.

## Known limitations

- No frontend yet
- No login or user roles
- No endpoint to list registrations or to edit or delete events
- No automated tests (manual tests only)
- Requires MongoDB with transaction support (Atlas works; a plain local MongoDB does not)
- `confirmedCount` can become inaccurate if registrations are changed outside these routes
- A simultaneous cancellation and waitlist join is not fully protected against (see Code0 task 3)

## Screenshots

![Server running](screenshots/01-server-running.png)
![Waitlist](screenshots/02-waitlist.png)
![Promotion](screenshots/03-promotion.png)
![Duplicate email](screenshots/04-duplicate-409.png)
![Validation](screenshots/05-validation-400.png)
