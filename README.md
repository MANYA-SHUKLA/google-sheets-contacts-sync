# Google Sheets & Contacts Sync

Two-way sync between **Google Sheets** and **Google Contacts**. Add, sync, and delete contacts from the app, sheet, or API. Only synced contacts (EDXSO Sync / EDXSO Incoming) are managed—your other Gmail contacts stay untouched.

---

## Features

- **Sheets → Contacts:** Add contacts from the app or sheet; sync to Google Contacts (EDXSO Sync) and sheet
- **Contacts → Sheets:** Add contacts that go to the sheet and Google Contacts (EDXSO Incoming)
- **Batch sync:** Add multiple contacts at once (app or API)
- **Sync from sheet:** Bulk create Google Contacts from existing sheet rows
- **Sync incoming:** Pull new contacts from Google Contacts (EDXSO Incoming) into the sheet
- **Delete:** Remove contacts from app, sheet, and Google Contacts only when they’re in the sheet
  - Delete one contact (by ID)
  - Delete by row numbers
  - Delete all contacts in the sheet
  - Sync deletions from sheet or from Google Contacts
- **API:** REST API with Swagger docs; test with curl or Postman

---

## Tech Stack

| Layer    | Stack                          |
| -------- | ------------------------------ |
| Backend  | Node.js, Express 5, Mongoose 9 |
| Frontend | Next.js 16, React 19, Tailwind |
| APIs     | Google People API, Sheets API  |
| Database | MongoDB                        |
| Docs     | Swagger UI (OpenAPI 3)         |

---

## Prerequisites

- **Node.js** (v18+)
- **MongoDB** (local or Atlas)
- **Google Cloud project** with People API and Sheets API enabled
- **OAuth 2.0 credentials** (Client ID + Secret) and a refresh token

---

## Project Structure

```
google-sheets-contacts-sync/
├── backend/
│   ├── server.js              # Express app, MongoDB, routes
│   ├── .env                   # Environment variables (create from .env.example)
│   ├── getRefreshToken.js     # One-time script to get Google refresh token
│   ├── swagger.js             # OpenAPI spec
│   ├── controllers/           # syncController.js
│   ├── models/                # Contact, SyncHistory
│   ├── routes/                # syncRoutes.js
│   ├── services/              # googleSheetsService, googleContactsService
│   └── utils/                 # googleAuth
├── frontend/
│   ├── pages/                 # index.tsx
│   ├── components/            # ContactForm, ContactList, BatchSyncForm, Footer
│   ├── services/              # api.ts
│   └── app/                   # layout, globals.css
└── README.md
```

---

## Environment Variables

Create `backend/.env` with:

| Variable              | Description                                      |
| --------------------- | ------------------------------------------------ |
| `PORT`                | Backend port (default `5001`)                    |
| `MONGODB_URI`         | MongoDB connection string                        |
| `GOOGLE_CLIENT_ID`    | OAuth 2.0 Client ID from Google Cloud Console   |
| `GOOGLE_CLIENT_SECRET`| OAuth 2.0 Client Secret                          |
| `GOOGLE_REFRESH_TOKEN`| Refresh token (from `getRefreshToken.js`)       |
| `GOOGLE_SHEET_ID`     | ID of the Google Sheet (from the sheet URL)     |
| `FRONTEND_URL`        | Frontend origin (e.g. `http://localhost:3000`)   |

**Optional (frontend):** `NEXT_PUBLIC_API_URL` — defaults to `http://localhost:5001/api` if not set.

---

## Google Cloud & OAuth Setup

1. In [Google Cloud Console](https://console.cloud.google.com/):
   - Create or select a project
   - Enable **Google People API** and **Google Sheets API**
   - Go to **APIs & Services → Credentials** and create **OAuth 2.0 Client ID** (Desktop or Web application)
   - Under **Authorized redirect URIs** add (replace `5001` if you use another port):
     - `http://localhost:5001/auth/google/callback`
     - `http://localhost:5001/auth/google/setup-callback`

2. Get a refresh token:
   - In `backend/`, run: `node getRefreshToken.js`
   - Open the printed URL in a browser, sign in, allow access
   - You’ll be redirected to a page showing a **code** — copy it
   - Paste the code in the terminal when prompted
   - Copy the printed **refresh token** into `backend/.env` as `GOOGLE_REFRESH_TOKEN`

3. **Google Sheet:** Create a sheet, copy its ID from the URL  
   `https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit`  
   and set `GOOGLE_SHEET_ID` in `backend/.env`.

---

## Installation

```bash
# Clone or navigate to the project
cd google-sheets-contacts-sync

# Backend
cd backend
npm install
# Create .env (see above)

# Frontend
cd ../frontend
npm install
```

---

## Running the App

**Terminal 1 – Backend**

```bash
cd backend
npm run dev
```

Server runs at **http://localhost:5001**.

**Terminal 2 – Frontend**

```bash
cd frontend
npm run dev
```

App runs at **http://localhost:3000**.

- **App:** http://localhost:3000  
- **Swagger:** http://localhost:5001/api-docs  
- **Health:** http://localhost:5001/health  

---

## API Overview

Base URL: `http://localhost:5001` (or your `PORT`).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/api/sync/sheets-to-contacts` | Add one contact → Google Contacts + sheet |
| POST | `/api/sync/contacts-to-sheets` | Add one contact → sheet + Google Contacts (EDXSO Incoming) |
| POST | `/api/sync/sync-from-sheet` | Bulk sync sheet rows → Google Contacts |
| POST | `/api/sync/batch-sync` | Batch add multiple contacts |
| GET | `/api/sync/poll-contacts` | Sync incoming from Google Contacts |
| GET | `/api/sync/contacts` | List all contacts |
| DELETE | `/api/sync/contacts/:id` | Delete one contact (must be in sheet) |
| POST | `/api/sync/delete-by-rows` | Delete by sheet row numbers |
| POST | `/api/sync/delete-all-from-sheet` | Delete all contacts in the sheet |
| POST | `/api/sync/sync-deletions-from-sheet` | Remove contacts no longer in the sheet |
| POST | `/api/sync/sync-deletions-from-contacts` | Remove contacts deleted in Google Contacts |
| GET | `/api/sync/history` | Sync history (optional `?limit=`) |

Full request/response details: **http://localhost:5001/api-docs**.

---

## Quick API Examples (curl)

**Add one contact**

```bash
curl -X POST http://localhost:5001/api/sync/sheets-to-contacts \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","phoneNumber":"9876543210","email":"jane@example.com"}'
```

**List contacts**

```bash
curl http://localhost:5001/api/sync/contacts
```

**Delete by rows (e.g. rows 2 and 3; row 1 = header)**

```bash
curl -X POST http://localhost:5001/api/sync/delete-by-rows \
  -H "Content-Type: application/json" \
  -d '{"rowNumbers": [2, 3]}'
```

**Delete all contacts in the sheet**

```bash
curl -X POST http://localhost:5001/api/sync/delete-all-from-sheet
```

---

## Frontend Usage

1. **Sheets → Contacts**
   - **Sync from Sheet:** Reads the sheet and creates Google Contacts for new rows.
   - **Form:** Add one contact; it’s created in Google Contacts and the sheet.

2. **Contacts → Sheets**
   - **Form:** Add one contact; it’s added to the sheet and Google Contacts (EDXSO Incoming).

3. **Batch Sync**
   - Paste lines: `Name, Phone, Email` (one per line); batch creates in Google Contacts and sheet.

4. **Synced contacts panel**
   - **Sync incoming:** Pull from Google Contacts (EDXSO Incoming).
   - **Sync deletions (Sheet):** Remove contacts that were deleted from the sheet.
   - **Sync deletions (Contacts):** Remove contacts that were deleted in Google Contacts.
   - **Delete by row:** Enter row numbers (e.g. `2, 3, 5`) and delete.
   - **Delete all (sheet only):** Delete every contact that’s in the sheet (app + sheet + Google Contacts only).

5. **Row column:** Shows the sheet row for each contact; delete icon only for contacts that are in the sheet.

---

## Delete Behavior

- **Only contacts in the sheet** are eligible for delete (they have a `sheetRowId`).
- **Delete one:** Allowed only if the contact is in the sheet; removes from app, Google Contacts, and sheet.
- **Delete by rows:** Deletes contacts in the given sheet rows from app, Google Contacts, and sheet.
- **Delete all from sheet:** Deletes every synced contact (app + sheet + Google Contacts). Other Gmail contacts are not affected.
- **Sync deletions from sheet:** Removes from app and Google Contacts any contact that no longer appears in the sheet.
- **Sync deletions from contacts:** Removes from app and sheet any contact that was deleted in Google Contacts.

---

## Troubleshooting

| Issue | What to do |
|-------|------------|
| `invalid_grant` on startup | Refresh token expired or wrong. Run `node getRefreshToken.js` in `backend/` and update `GOOGLE_REFRESH_TOKEN` in `.env`. |
| `redirect_uri_mismatch` | Add both callback URIs in Google Cloud Console (see OAuth setup above). |
| `ERR_CONNECTION_REFUSED` from frontend | Backend not running or wrong port. Start backend and ensure `PORT` / `NEXT_PUBLIC_API_URL` match. |
| Contact not found (404) | Contact may already be deleted. Use `GET /api/sync/contacts` to list current contacts. |
| Delete returns “Contact not in the sheet” | Only contacts with a sheet row can be deleted from the app. Use “Delete by row” or “Delete all (sheet only)” for sheet-backed contacts. |

---

**Author:** MANYA SHUKLA
