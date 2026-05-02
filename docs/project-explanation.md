# Smart Grocery Project Explanation

This document explains the Smart Grocery Shopping List project in a beginner-friendly way. It is written to help you understand the system well enough to present it, answer questions, and explain why the project was built this way.

## 1. Project Overview

Smart Grocery is a grocery-list management system for households.

The main idea is simple:

- A user creates an account or logs in.
- The user creates a household or joins an existing household using a code.
- Household members can manage a shared grocery list.
- Items can be added, edited, removed, restored, and marked as obtained.
- The app separates items into `Need it` and `Have it`.
- When shopping is finished, the list is archived and a new list is prepared automatically.
- Repeating items are copied to the next list.
- One-time items are not copied to the next list.
- A user can also use a temporary list without creating or joining a household.

The project is split into three main parts:

- Backend API
- Web frontend
- Mobile frontend

It also uses a MySQL database to store the system data.

## 2. Technology Stack and Languages Used

### JavaScript

JavaScript is the main programming language used across the project.

It is used in:

- the backend server
- the React web app
- the React Native mobile app

Using JavaScript across the whole project makes the codebase easier to manage because the same language is used on both the client side and the server side.

### Node.js

Node.js is used to run JavaScript outside the browser.

In this project, Node.js runs the backend server. When we run:

```powershell
npm.cmd run dev
```

inside the backend folder, Node.js starts the API server.

### Express

Express is the backend web framework.

It is used to define API routes such as:

- `/api/auth/register`
- `/api/auth/login`
- `/api/households`
- `/api/lists/:listId/items`
- `/api/items/:itemId/status`

Express receives HTTP requests from the web or mobile app, sends them to the correct controller, and returns JSON responses.

### MySQL and SQL

MySQL is the database system.

SQL is the language used to define and query the database.

The database stores:

- users
- households
- household members
- shopping lists
- grocery items
- purchase/history records
- notification records

The schema is defined in:

```text
backend/schema.sql
```

### React

React is used for the web frontend.

React builds the website interface using components. For example, the web app has screens and UI sections for:

- login/register
- household setup
- dashboard
- shopping list
- item form
- history
- profile

Most of the web app logic is currently inside:

```text
frontend-web/src/App.jsx
```

### Vite

Vite is the development tool used to run and build the web app.

When we run:

```powershell
npm.cmd run dev
```

inside `frontend-web`, Vite starts the local website, usually at:

```text
http://localhost:5173
```

### CSS

CSS is used to style the web app.

The main styling file is:

```text
frontend-web/src/styles.css
```

It controls the page layout, buttons, cards, item rows, forms, colors, spacing, and responsive design.

### React Native

React Native is used for the mobile interface.

React Native lets us build a mobile app using JavaScript and React-style components, but instead of HTML elements, it uses mobile components like:

- `View`
- `Text`
- `TextInput`
- `Pressable`
- `SectionList`

The main mobile file is:

```text
frontend-mobile/App.js
```

### Expo

Expo is used to run the mobile app more easily.

Expo allows the app to be tested using the Expo Go application on a phone.

The mobile app is started with:

```powershell
npm.cmd start -- --host lan
```

When testing on a physical phone, the mobile app cannot use `localhost` to reach the backend, because `localhost` on the phone means the phone itself. Instead, the mobile app uses the laptop's Wi-Fi IP address, such as:

```text
http://192.168.1.4:4000/api
```

### JSON

JSON is used for API communication and configuration.

When the frontend sends data to the backend, it sends JSON. Example:

```json
{
  "name": "Milk",
  "quantityAmount": "2",
  "quantityUnit": "bottles",
  "category": "Dairy",
  "repeatInFutureLists": true
}
```

The backend also returns JSON responses.

### JWT

JWT stands for JSON Web Token.

JWT is used for authentication.

After login or registration, the backend sends a token to the frontend. The frontend stores it and sends it with protected requests using:

```http
Authorization: Bearer <token>
```

This lets the backend know which user is making the request.

### Socket.IO

Socket.IO is used for real-time updates.

Normal HTTP requests happen when the frontend asks the backend for data. Socket.IO is different because it allows the backend to push updates to connected clients.

In this project, Socket.IO is used when grocery items change. For example, if one household member adds or updates an item, other connected household members can receive a `list_updated` event.

## 3. Project Folder Structure

The project is organized like this:

```text
backend/
frontend-web/
frontend-mobile/
docs/
shared/
README.md
SmartGrocery_ProjectWorkflow_PM.docx
```

### backend

Contains the Node.js and Express API.

Important files:

```text
backend/schema.sql
backend/src/app.js
backend/src/server.js
backend/src/controllers/
backend/src/routes/
backend/src/services/
backend/src/middleware/
backend/src/config/db.js
```

### frontend-web

Contains the React web application.

Important files:

```text
frontend-web/src/App.jsx
frontend-web/src/store.js
frontend-web/src/styles.css
frontend-web/src/services/
```

### frontend-mobile

Contains the Expo React Native mobile application.

Important files:

```text
frontend-mobile/App.js
frontend-mobile/package.json
frontend-mobile/.env
```

### docs

Contains project documentation.

Important files:

```text
docs/api-contract.md
docs/api-tests.md
docs/requirements-alignment.md
docs/project-explanation.md
```

## 4. Backend Explanation

The backend is the central part of the system.

Its responsibilities are:

- receive requests from web/mobile
- validate input
- authenticate users
- read and write data in MySQL
- return responses to the frontend
- send real-time events through Socket.IO

### app.js

File:

```text
backend/src/app.js
```

This file creates the Express application.

It connects the route groups:

```js
app.use("/api/auth", authRoutes);
app.use("/api/households", householdRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/shopping-lists", shoppingListRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/notifications", notificationRoutes);
```

This means, for example, the auth routes are available under:

```text
/api/auth
```

### server.js

File:

```text
backend/src/server.js
```

This file starts the HTTP server on port `4000`.

It also connects Socket.IO to the same server.

### db.js

File:

```text
backend/src/config/db.js
```

This file creates the connection pool to MySQL.

The backend uses this connection whenever it needs to query the database.

### Routes

Routes define the API URLs.

Example route file:

```text
backend/src/routes/items.js
```

This file defines item-related endpoints:

```text
PUT    /api/items/:itemId
PATCH  /api/items/:itemId/status
DELETE /api/items/:itemId
POST   /api/items/:itemId/restore
```

Routes do not usually contain all business logic. They mainly connect URLs to controller functions.

### Controllers

Controllers contain the main request logic.

Example:

```text
backend/src/controllers/itemController.js
```

This controller handles:

- loading items
- adding items
- editing items
- changing status
- deleting items
- restoring items

For example, when the user adds an item from the web app:

1. React sends a POST request to `/api/lists/:listId/items`.
2. Express routes the request to `createItem`.
3. `createItem` validates membership, inserts the item into MySQL, writes history, and returns the created item.

### Middleware

Middleware runs before the controller.

Important middleware:

```text
backend/src/middleware/auth.js
backend/src/middleware/validate.js
backend/src/middleware/errorHandler.js
```

`auth.js` checks the JWT token. If the token is valid, it identifies the user.

`validate.js` checks request validation results.

`errorHandler.js` returns clean JSON error messages.

### Services

Services contain reusable backend logic.

Important services:

```text
backend/src/services/membershipService.js
backend/src/services/historyService.js
backend/src/services/socketEvents.js
```

`membershipService.js` makes sure a user belongs to a household or list before allowing access.

`historyService.js` writes item actions to the history table.

`socketEvents.js` emits real-time list updates.

## 5. Database Explanation

The database stores persistent data.

The main tables are:

### users

Stores user accounts.

Important fields:

- `userId`
- `name`
- `email`
- `passwordHash`
- `createdAt`

Passwords are not stored directly. The backend stores a hashed password.

### households

Stores household groups.

Important fields:

- `householdId`
- `name`
- `inviteCode`
- `createdBy`

The invite code lets another user join the household.

### household_members

Connects users to households.

Important fields:

- `memberId`
- `householdId`
- `userId`
- `role`

The role can be:

- `admin`
- `member`

Only household admins can delete a household.

### shopping_lists

Stores shopping lists for households.

Important fields:

- `listId`
- `householdId`
- `title`
- `isActive`
- `lastUpdated`

A household can have multiple shopping lists. One list is active, while old lists are archived.

### grocery_items

Stores grocery items.

Important fields:

- `itemId`
- `listId`
- `name`
- `quantity`
- `category`
- `status`
- `notes`
- `brandPreference`
- `repeatInFutureLists`
- `deletedAt`

The user sees two statuses:

- `Need it`
- `Have it`

Technically, the database stores:

- `needed`
- `picked`

The UI displays `picked` as `Have it`.

`deletedAt` is used for soft deletion. This means removed items are not immediately erased; they can be restored.

### purchase_history

Stores item actions.

Examples:

- item added
- item picked
- item moved back to needed
- item removed
- item restored

This supports the History page.

### notifications

Stores notification records.

Real push notification delivery is not part of the final required scope. The project records notifications, but Firebase push delivery is not fully implemented.

## 6. Web Frontend Explanation

The web frontend is the main completed user interface.

It is built using React and Vite.

### App.jsx

File:

```text
frontend-web/src/App.jsx
```

This is the main web application file.

It contains the main screens and components, including:

- authentication screens
- household setup
- dashboard
- shopping list
- item form
- removed items panel
- history
- profile

### store.js

File:

```text
frontend-web/src/store.js
```

This file uses Zustand for frontend state management.

It stores:

- current user
- selected household
- list ID
- current items
- household list
- history
- temporary list items

It also saves important values in browser `localStorage`, so the app remembers the user and selected household after refresh.

### services folder

Folder:

```text
frontend-web/src/services/
```

This folder contains files that talk to the backend API.

Examples:

```text
authService.js
householdService.js
itemService.js
historyService.js
socketService.js
```

Instead of writing API calls directly everywhere, the app uses service functions.

Example:

```js
itemService.create(listId, payload)
```

This sends a request to the backend to create an item.

### Web Temporary List

Temporary lists are only stored in the browser.

They do not use MySQL and do not call the backend item APIs.

This is useful when a user wants to shop quickly without creating or joining a household.

Temporary list data is stored in:

```text
localStorage
```

### Web Real-Time Updates

The web app connects to Socket.IO.

When an item changes, the backend emits a `list_updated` event.

The web app receives the event and updates the visible list.

## 7. Mobile Frontend Explanation

The mobile app is built with React Native and Expo.

The mobile app is not the primary completed interface. It is a secondary demo client.

Current mobile capabilities:

- login/register
- create or join household
- view grocery list
- add item
- enter amount, unit, category, brand, notes, and repeat setting
- show items separated into Need it and Have it
- toggle item between Need it and Have it
- delete item

Mobile does not currently include all web features.

Missing or not fully supported on mobile:

- temporary list
- multiple household switching
- full dashboard
- shopping list manager
- finish shopping
- edit item
- restore removed items
- history page

This is acceptable if the demo focuses on the web app and uses mobile only to show that the backend can support a second interface.

### Mobile Backend Connection

The mobile app connects to the same backend API as the web app.

However, on a physical phone, this does not work:

```text
http://localhost:4000/api
```

because `localhost` would mean the phone itself.

Instead, the phone must use the laptop's Wi-Fi IP address:

```text
http://192.168.1.4:4000/api
```

This value is stored in:

```text
frontend-mobile/.env
```

If the laptop IP changes, this file must be updated.

## 8. How Backend, Web, and Mobile Connect

The backend is the center.

The web app and mobile app do not directly access the database.

The connection looks like this:

```text
Web React App  --->  Express API  --->  MySQL Database
Mobile App     --->  Express API  --->  MySQL Database
```

Example: adding an item from the web app.

1. User fills the add item form.
2. React sends JSON to the backend.
3. Express receives the request.
4. Auth middleware checks the JWT token.
5. Validation checks the input.
6. Controller inserts the item into MySQL.
7. Backend writes a history record.
8. Backend emits a Socket.IO event.
9. Backend returns the new item to React.
10. React updates the screen.

Example request:

```http
POST /api/lists/:listId/items
Authorization: Bearer <token>
```

Example body:

```json
{
  "name": "Milk",
  "quantityAmount": "2",
  "quantityUnit": "bottles",
  "category": "Dairy",
  "brandPreference": "Any",
  "notes": "Low fat",
  "repeatInFutureLists": true
}
```

## 9. Main User Workflows

### Register/Login

1. User enters name, email, and password.
2. Backend hashes the password and stores the user.
3. Backend returns a JWT token.
4. Frontend stores the token.
5. Future requests use the token.

### Create Household

1. User enters a household name.
2. Backend creates a household.
3. Backend generates an invite code.
4. Backend adds the user as admin.
5. Backend creates a default active shopping list.

### Join Household

1. User enters an invite code.
2. Backend searches for the household.
3. Backend adds the user as a member.
4. User can access the active household list.

### Add Grocery Item

1. User enters item details.
2. Frontend validates obvious fields.
3. Backend validates the request again.
4. Backend stores the item.
5. Backend writes history.
6. Frontend shows the item under Need it.

### Toggle Need it / Have it

1. User taps the item status.
2. If the item is `needed`, backend changes it to `picked`.
3. If the item is `picked`, backend changes it back to `needed`.
4. Frontend displays this as `Need it` or `Have it`.

### Finish Shopping

1. User marks all items as Have it.
2. User clicks Finish Shopping.
3. Backend checks that no item is still needed.
4. Backend archives the current list.
5. Backend creates a new active list.
6. Backend copies only repeating items to the new list.
7. One-time items are not copied.

### Delete Item

1. User removes an item.
2. Backend sets `deletedAt`.
3. Item disappears from the active list.
4. Item can still be restored from the removed items panel on web.

### Delete Shopping List

1. User deletes a list from the dashboard.
2. Backend deletes the list.
3. If the deleted list was active, backend activates another list or creates a new empty active list.

### Delete Household

1. Admin chooses Delete Household.
2. Backend checks that the user is admin.
3. Backend deletes the household.
4. Related lists/items/members are deleted through database relationships.

## 10. Important Design Decisions

### Need it / Have it Instead of Purchased

The original workflow had more item states.

The final design uses:

- Need it
- Have it

This is easier for users because the main question is: do we still need this item, or do we already have it?

### Repeating vs One-Time Items

Some grocery items are repeated every week or month. Other items are bought only once.

The repeat option solves this:

- repeating items return in the next list
- one-time items disappear after Finish Shopping

### Temporary List

The temporary list lets a user use the app without creating or joining a household.

This improves usability because not every shopping session needs collaboration.

### Soft Delete for Items

Items are not immediately erased when removed.

Instead, `deletedAt` is filled.

This allows restore functionality.

### Multiple Shopping Lists

Old shopping lists are preserved instead of overwritten.

This gives users access to previous weekly or monthly shopping sessions.

## 11. Current Limitations

These limitations are acceptable for the current project scope:

- Mobile is a demo client, not fully equal to the web app.
- Firebase push notifications are not fully implemented.
- Automated tests are not included because testing is being done manually.
- Postman tests are not included because the project demo focuses on the user-facing system.
- The web app is the main completed product.

## 12. How to Run the Project

### Backend

```powershell
cd "C:\Users\kobei\OneDrive - Lebanese American University\semesters\spring 2026\Softwar Engineering\se_project\backend"
npm.cmd run dev
```

Backend runs at:

```text
http://localhost:4000
```

Health check:

```text
http://localhost:4000/health
```

### Web Frontend

```powershell
cd "C:\Users\kobei\OneDrive - Lebanese American University\semesters\spring 2026\Softwar Engineering\se_project\frontend-web"
npm.cmd run dev
```

Web app usually runs at:

```text
http://localhost:5173
```

### Mobile

```powershell
cd "C:\Users\kobei\OneDrive - Lebanese American University\semesters\spring 2026\Softwar Engineering\se_project\frontend-mobile"
npm.cmd start -- --host lan --clear
```

Then scan the QR code using Expo Go.

If LAN mode does not work, use:

```powershell
npm.cmd start -- --tunnel --clear
```

## 13. What to Say During Presentation

You can explain the project like this:

Smart Grocery is a household grocery-list system. The backend is built with Node.js and Express and stores data in MySQL. The web frontend is built with React and is the main completed interface. The mobile app is built with React Native and Expo as a secondary interface that connects to the same backend.

Users can register, create or join households, manage grocery lists, add and edit items, mark items as Have it, finish shopping, and automatically prepare the next list. The system supports repeating and one-time items, which makes weekly or monthly shopping more practical.

The backend protects routes using JWT authentication. The frontend sends the JWT token with requests, and the backend uses it to know which user is performing the action. The backend also checks household membership before allowing access to lists and items.

The database contains users, households, members, shopping lists, grocery items, history records, and notifications. The web app communicates with the backend through JSON API requests. Socket.IO is used for real-time item updates.

The main design decision was simplifying item states into Need it and Have it because this matches the real shopping workflow better than a more complicated purchased state.

## 14. Likely Questions and Answers

### Why did you use a backend instead of storing everything in the frontend?

Because household lists must be shared between users. Shared data needs a central backend and database.

### Why use MySQL?

The data is relational. Users belong to households, households have lists, and lists have items. MySQL is a good fit for this structure.

### Why use JWT?

JWT lets the backend identify the logged-in user without requiring the user to send their email/password on every request.

### Why did you simplify purchased into Have it?

Because the user mainly needs to know whether the item is still needed or already obtained. Need it / Have it is simpler and more practical.

### Why does the mobile app use the laptop IP instead of localhost?

Because on a phone, localhost points to the phone itself. The phone must use the laptop's Wi-Fi IP to reach the backend.

### Is the mobile app complete?

No. The web app is the main completed system. The mobile app is a secondary demo client that shows the backend can support a mobile interface.

### Are push notifications implemented?

Notification records are stored, but real push delivery is not part of the final implemented scope.

### How was testing done?

Testing was done manually by running the backend, web app, and mobile app flows and verifying the main user actions.
