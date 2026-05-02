# Smart Grocery Shopping List

COE 416 Software Engineering project. Smart Grocery is a shared grocery-list application for households, with a temporary-list mode for users who want to shop without creating or joining a household.

## Project Structure

```text
backend/          Node.js, Express, MySQL, Socket.IO API
frontend-web/     React 18 + Vite web app
frontend-mobile/  Expo React Native starter app
docs/             API and project documentation
shared/           Reserved for future shared code
```

## Documentation

- `docs/api-contract.md`: backend route and payload reference.
- `docs/api-tests.md`: manual API and workflow test checklist.
- `docs/postman/`: importable Postman collection and local environment for backend API testing.
- `docs/requirements-alignment.md`: comparison between the project objectives and the implemented system.
- `docs/project-explanation.md`: beginner-friendly explanation of the full system for report and presentation preparation.
- `docs/final-report.md`: professional project report for final submission.

## Main Features

- Register, login, and logout with JWT authentication.
- Create, join, switch, and delete households.
- Create temporary browser-only grocery lists without a household.
- Add, edit, remove, and restore grocery items.
- Item fields: product name, amount, unit, category, brand preference, notes.
- Separate items visually into `Need it` and `Have it`.
- Group items by product type inside each status section.
- Mark items as `Have it`, then toggle them back to `Need it` if needed.
- Mark items as repeating or one-time purchases.
- Finish shopping only when all active items are in `Have it`.
- Automatically archive the finished list and create the next list.
- Carry repeating items into the next list as `Need it`.
- Exclude one-time items from future lists.
- View, open, create, and delete shopping lists.
- View recent history and re-add previous items.
- Real-time item updates through Socket.IO for household lists.

## Backend Setup

Install MySQL Server 8.x, then create the database:

```powershell
cd "C:\Users\kobei\OneDrive - Lebanese American University\semesters\spring 2026\Softwar Engineering\se_project"
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < backend\schema.sql
```

Create `backend/.env` from `backend/.env.example`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=password
DB_NAME=smart_grocery
JWT_SECRET=smart_grocery_local_development_secret_12345
PORT=4000
FRONTEND_URL=http://localhost:5173
FCM_SERVER_KEY=
FIREBASE_SERVICE_ACCOUNT_JSON=
FIREBASE_SERVICE_ACCOUNT_PATH=
```

Firebase push delivery is optional for local development. Without Firebase credentials, notification records are still saved in MySQL and the API reports that push delivery was skipped. To enable push delivery, configure either `FIREBASE_SERVICE_ACCOUNT_JSON` with a Firebase service-account JSON string or `FIREBASE_SERVICE_ACCOUNT_PATH` / `GOOGLE_APPLICATION_CREDENTIALS` pointing to a service-account file.

Run the backend:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

Health check:

```text
http://localhost:4000/health
```

Backend unit tests:

```powershell
cd backend
npm.cmd run test:unit
```

Backend API smoke test:

```powershell
cd backend
npm.cmd run test:api
```

Realtime Socket.IO stress test:

```powershell
cd backend
npm.cmd run test:realtime
```

## Web Setup

Create `frontend-web/.env` from `frontend-web/.env.example`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
```

Run the web app:

```powershell
cd frontend-web
npm.cmd install
npm.cmd run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173
```

## Mobile Setup

The mobile app is currently a starter implementation and is behind the web app.

```powershell
cd frontend-mobile
npm.cmd install
npm.cmd start
```

For physical-device testing, replace `localhost` in `frontend-mobile/.env` with the computer LAN IP address.

## Important User Flows

### Temporary List

Use this when the user does not want to create or join a household.

1. Login or register.
2. Open Household Setup.
3. Choose `Use Temporary List`.
4. Add, edit, delete, and toggle items locally.

Temporary lists are stored in browser local storage and are not shared with other users.

### Household List

Use this for collaborative shopping.

1. Create or join a household.
2. Add grocery items.
3. Mark items as `Have it` while shopping.
4. Use `Finish Shopping` when all items are in `Have it`.
5. The app archives the current list and creates the next list.

### Repeating vs One-Time Items

When adding or editing an item, use:

```text
Repeat schedule: One time, Weekly, or Monthly
```

- One time: item is only for the current shopping trip.
- Weekly: after `Finish Shopping`, the item is scheduled to appear again after 7 days.
- Monthly: after `Finish Shopping`, the item is scheduled to appear again after 1 month.

Recurring items are not copied immediately into the next list. They are automatically added back to the active list when their next due date arrives.

### Shopping Lists

Dashboard -> `Shopping Lists` allows users to:

- create a new list,
- copy repeating items from an old list,
- open an archived list,
- delete an old list.

If the active list is deleted, the backend activates another list or creates a new empty list.

## Backend API Summary

All API routes use:

```text
/api
```

Protected routes require:

```http
Authorization: Bearer <JWT>
```

Main route groups:

```text
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout

GET    /api/households
POST   /api/households
POST   /api/households/join
GET    /api/households/:id
GET    /api/households/:id/members
DELETE /api/households/:id

GET    /api/households/:householdId/lists
POST   /api/households/:householdId/lists
GET    /api/shopping-lists/:listId
PATCH  /api/shopping-lists/:listId/activate
PATCH  /api/shopping-lists/:listId/finish
DELETE /api/shopping-lists/:listId

GET    /api/lists/:listId/items
POST   /api/lists/:listId/items
GET    /api/lists/:listId/items/removed
GET    /api/lists/:listId/history

PUT    /api/items/:itemId
PATCH  /api/items/:itemId/status
DELETE /api/items/:itemId
POST   /api/items/:itemId/restore
```

## Current Gaps

- Mobile app needs feature parity if mobile is required for final delivery.
