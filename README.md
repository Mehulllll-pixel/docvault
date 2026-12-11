# DocVault

A MERN stack web application for storing and organising important personal documents
(ID cards, certificates, insurance policies, vehicle papers) and tracking their expiry dates.

## Problem

Important documents are usually scattered across email, WhatsApp and phone galleries.
They are hard to find when needed, and renewal dates are easy to miss. DocVault keeps
them in one private place, grouped by category, searchable, and flags documents that
are expiring soon or have already expired.

## Features

- Register and log in with JWT authentication; passwords are hashed with bcrypt
- Each user can only access their own documents
- Upload PDF, JPG, PNG or WEBP files (max 10 MB) with title, category, description, tags and expiry date
- Eight categories shown as folders: Identity, Education, Finance, Medical, Property, Vehicle, Insurance, Other
- Search by title, description or tags; filter by category or "expiring in 30 days"; sort by date, title or expiry
- Summary of total documents, storage used, documents expiring soon and expired
- View and download files through an authenticated endpoint (files are never publicly accessible)
- Edit document details and optionally replace the file
- Deleting a document removes both the database record and the file on disk
- Validation and clear error messages on both the frontend and backend

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React (Vite), Axios, CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose |
| File uploads | Multer |
| Authentication | JSON Web Tokens, bcryptjs |
| Testing | Jest, Supertest |

## Architecture

```
React (Vite, port 5173) --/api proxy--> Express API (port 5000) --> MongoDB Atlas (metadata)
                                                |
                                                +--> server/uploads/ (files, stored with random names)
```

```
client/src/
  api/client.js            Axios instance; attaches JWT and formats API errors
  context/AuthContext.jsx  Login, register, logout and current user
  constants.js             Categories, file rules, size and expiry helpers
  pages/                   AuthPage, Dashboard
  components/              CategoryFolders, Filters, StatsBar, DocumentCard, DocumentForm, Icons

server/src/
  config/db.js             MongoDB connection
  models/                  User, Document (schemas and validation)
  controllers/             authController, documentController
  routes/                  authRoutes, documentRoutes
  middleware/              auth (JWT), upload (Multer), validateObjectId, errorHandler
  utils/AppError.js        Error class carrying an HTTP status code
  app.js                   Express app (imported by tests)
  server.js                Connects to the database and starts the server
server/tests/api.test.js   API integration tests
```

### Design decisions

- **Files on disk, metadata in MongoDB.** Uploaded files are renamed to random UUIDs, so user-supplied filenames are never used on disk.
- **Ownership check on every query.** All document queries filter by the logged-in user. Requesting another user's document returns 404 rather than 403, so its existence is not revealed.
- **Central error handler.** All errors are returned as `{ success: false, message, details }` with the correct status code (400, 401, 404, 409, 500).
- **No orphan files.** If saving to the database fails after an upload, the uploaded file is deleted. When a file is replaced, the old file is removed only after the update succeeds.
- **Whitelisted fields.** Clients can only set title, category, description, tags and expiry date; `owner` and file details cannot be overwritten.
- **Escaped search input.** Search text is regex-escaped before being used in a query.
- **`app.js` separate from `server.js`**, so tests can import the app without starting the server.

## API

All `/api/documents` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in and receive a JWT |
| GET | /api/auth/me | Current user |
| GET | /api/documents | List documents (`search`, `category`, `expiring=true`, `sort`) |
| GET | /api/documents/stats | Totals, storage used, expiring and expired counts |
| GET | /api/documents/:id | Get one document |
| GET | /api/documents/:id/file | View the file (`?download=true` to download) |
| POST | /api/documents | Upload a document (multipart/form-data, field `file`) |
| PUT | /api/documents/:id | Update details and/or replace the file |
| DELETE | /api/documents/:id | Delete the document and its file |

## Setup

Requirements: Node.js 18+ and a MongoDB Atlas cluster (the free tier is enough).

```bash
git clone https://github.com/Mehulllll-pixel/docvault.git
cd docvault

cd server
npm install
cp .env.example .env

cd ../client
npm install
```

Fill in `server/.env`:

```
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=any_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

## Running the application

Start the backend and frontend in two terminals:

```bash
cd server
npm run dev        # http://localhost:5000
```

```bash
cd client
npm run dev        # http://localhost:5173
```

Open http://localhost:5173 and create an account.

## Testing

```bash
cd server
npm test
```

18 integration tests run against a separate `docvault_test` database in the same Atlas
cluster. The test database is dropped before and after each run, so real data is never touched.

The tests cover:
- Registration and login: duplicate email (409), invalid email (400), wrong password (401)
- Authentication: missing token (401), malformed token (401)
- Uploads: missing file (400), disallowed file type (400), valid upload (201) with tag parsing
- Listing: search, expiring-soon filter, unknown category (400), invalid ID (400)
- Access control: another user's document returns 404
- Stats, updating with validation, file download, deletion, and deleting twice (404)

The full flow was also tested manually in the browser: sign up, upload, folder filter,
search, sort, view, download, edit, replace file and delete, plus the client-side
validation messages.

### Bugs found and fixed

- **Server crashed on start** with `Route.get() requires a callback function but got undefined`. The controller file was incomplete and did not export `getStats`. Fixed by restoring the controller and checking every route handler was exported.
- **Atlas connection failed** with `querySrv ECONNREFUSED`. My ISP's DNS was blocking the SRV lookup that `mongodb+srv://` needs. Fixed by setting public DNS servers in `db.js`.
- **Tests could not connect** to mongodb-memory-server (`Missing required sub-document 'driver'`): its default MongoDB version was incompatible with the Mongoose 9 driver, and downloading a newer version timed out. Switched the tests to a separate Atlas test database.
- **Duplicate email test returned 201 instead of 409.** In Mongoose, `unique: true` is enforced by a MongoDB index, not a validator. Dropping the test database also removed the index. Fixed by calling `mongoose.syncIndexes()` after the drop.

## Screenshots

**Login**

![Login](screenshots/login.png)

**Dashboard**

![Dashboard](screenshots/dashboard.png)

**Filtering by folder**

![Folder filter](screenshots/folder-filter.png)

**Uploading a document**

![Upload](screenshots/upload.png)

**Validation**

![Validation](screenshots/validation.png)

**Tests passing**

![Tests](screenshots/tests.png)

## AI Development Experience (Code0)

I used the Code0 VS Code extension as an assistant during development. I reviewed and
tested everything it suggested before using it, and changed or rejected parts that
didn't fit.

### 1. Planning the backend

- **Asked:** Plan an Express backend for a document vault with Multer uploads, metadata in MongoDB, search and expiry filters, stats, download, update with file replacement and delete.
- **Result:** A full plan covering folder structure, models, controllers, routes, middleware and a Vite proxy.
- **What I changed:** It planned an in-memory database for development, which would lose data on every restart, so I used Atlas. Its error handler returned "Internal Server Error" for everything, so I wrote one that returns proper validation messages and status codes. It used nodemon, which wasn't installed, so I used Node's built-in `--watch`. It didn't include ownership checks, so I added an owner filter to every query.
- **Note:** It kept re-submitting its plan and would have overwritten files I had already written, so I stopped it and committed my work to git before continuing.
- **Kept:** The Vite proxy (`/api` to `localhost:5000`).

![Code0 backend plan](screenshots/code0-1.png)

### 2. Debugging the Atlas connection
- **Problem:** `querySrv ECONNREFUSED` when starting the server.
- **Code0's explanation:** [what it said]
- **Verified:** The connection string and IP access list were correct, so the problem was DNS. Fixed by setting public DNS servers in `db.js`.

### 3. Planning test cases
- **Asked:** Which edge cases to test for a document upload API with JWT authentication.
- **Result:** A detailed list grouped by authentication, upload, listing, stats, download, update and delete.
- **Used:** Malformed token, missing file, wrong file type, cross-user access, invalid ID, download, deleting twice.
- **Decided differently:** Another user's document returns 404 instead of 403. The 30-day expiry window is inclusive. Past expiry dates are allowed, since people also store expired documents. An unknown category returns 400 instead of an empty list.
- **Declined:** Code0 offered to add the tests to its plan automatically; I wrote them myself so it would not overwrite existing files.

### 4. [Any other task you actually did, e.g. the DocumentCard component or the test database error]
- **Asked:**
- **Result:**
- **What I changed / verified:**

### What I learned
- Code0 is useful for planning and catching edge cases, but its plans need reviewing before approval.
- I checked security-sensitive parts myself: owner filtering, regex escaping, password hashing and file cleanup.
- Committing to git before letting an AI tool edit files makes every change easy to undo.

The UI layout was based on a mockup generated with ChatGPT and implemented with AI
assistance. I reviewed the code and re-tested every feature afterwards.

## Known limitations

- Files are stored unencrypted on the server's local disk. In production I would use S3 or Cloudinary with encryption at rest.
- No email reminders for expiring documents; they are only shown in the app.
- No pagination on the document list.
- The JWT is stored in `localStorage`; an httpOnly cookie would be safer against XSS.
- `npm audit` reports moderate issues in development-only dependencies (Jest), not in the runtime application.