# Smart Grocery Shopping List

## Software Engineering Project Report

### Course

COE 416 Software Engineering

### Project Title

Smart Grocery Shopping List

### Project Type

Web-based grocery list management system with a supporting mobile demo client.

---

## 1. Introduction

Smart Grocery Shopping List is a software engineering project designed to help users manage grocery shopping in a more organized and collaborative way. The system focuses on household-based grocery lists, where multiple users can belong to the same household and manage shared shopping items.

The project was developed as a full-stack application. It includes a backend API, a web frontend, a mobile frontend, and a MySQL database. The web application is the main completed interface, while the mobile application acts as a secondary demo client that connects to the same backend.

The main goal of the system is to reduce confusion during grocery shopping by clearly showing which items are still needed and which items have already been obtained. The system also supports repeated shopping workflows by allowing users to finish a list and automatically prepare the next one.

---

## 2. Problem Statement

Grocery shopping is often repeated weekly or monthly. Many households need to buy the same items regularly, while also occasionally adding one-time items. Without a proper system, users may forget items, duplicate purchases, lose previous lists, or have difficulty coordinating with other household members.

Traditional grocery notes or simple list applications may not fully support household collaboration, repeated shopping cycles, list history, or item status tracking. This project addresses these issues by providing a structured grocery list system that supports shared household lists, item status management, repeated items, one-time items, and list history.

---

## 3. Project Objectives

The main objectives of the project are:

- Allow users to create accounts and securely log in.
- Allow users to create or join households.
- Allow household members to manage a shared grocery list.
- Allow users to add, edit, delete, and restore grocery items.
- Allow users to distinguish between items that are still needed and items that have already been obtained.
- Allow users to mark items as repeating or one-time purchases.
- Allow users to finish a shopping session and automatically prepare the next list.
- Preserve previous shopping lists instead of losing old shopping data.
- Provide a temporary list option for users who do not want to create or join a household.
- Provide a supporting mobile interface connected to the same backend.

---

## 4. Scope of the System

The implemented system focuses mainly on the web application and backend API. The mobile application is included as a simplified demo client.

### Included in Scope

- User authentication.
- Household creation and joining.
- Multiple household support.
- Household deletion.
- Shared shopping lists.
- Shopping list creation, activation, deletion, and completion.
- Grocery item creation, editing, deletion, restoration, and status toggling.
- Need it / Have it item organization.
- Repeating and one-time item behavior.
- Shopping history.
- Temporary browser-only list.
- Real-time list updates through Socket.IO.
- Basic mobile client support.

### Outside Final Scope

- Full Firebase push notification delivery.
- Automated test suite.
- Postman collection submission.
- Full mobile feature parity with the web application.

These features were considered optional or unnecessary for the final project scope because the main project demonstration is centered on the completed web and backend system.

---

## 5. Technologies and Languages Used

### JavaScript

JavaScript was used as the main programming language across the entire project. It was used for the backend, the web frontend, and the mobile frontend. Using one main language across the system made development more consistent.

### Node.js

Node.js was used to run the backend server. It allows JavaScript code to execute outside the browser and is responsible for running the Express API.

### Express.js

Express.js was used to build the backend API. It defines routes for authentication, households, shopping lists, grocery items, history, and notifications.

### MySQL

MySQL was used as the relational database. It stores users, households, household members, shopping lists, grocery items, purchase history, and notification records.

### SQL

SQL was used to create the database schema and query the database. The schema defines the tables, primary keys, foreign keys, and relationships between entities.

### React

React was used to build the web frontend. The web application is component-based and handles the main user interface of the system.

### Vite

Vite was used as the development and build tool for the React web frontend. It provides a fast local development server.

### CSS

CSS was used to style the web application, including layouts, forms, buttons, item cards, dashboards, and responsive behavior.

### React Native

React Native was used to build the mobile interface. It allows the app to use JavaScript and React concepts while rendering mobile-native components.

### Expo

Expo was used to run and test the mobile application using Expo Go. It simplifies mobile development and allows testing on a physical phone.

### JSON

JSON was used for API requests and responses. The frontend sends JSON data to the backend, and the backend returns JSON responses.

### JWT

JWT, or JSON Web Token, was used for authentication. After login, the backend sends a token to the frontend. The frontend includes this token in future requests so the backend can identify the user.

### Socket.IO

Socket.IO was used for real-time communication. When list items are updated, the backend can emit events to connected clients.

---

## 6. System Architecture

The system follows a client-server architecture.

```text
Web Frontend      --->  Backend API  --->  MySQL Database
Mobile Frontend   --->  Backend API  --->  MySQL Database
```

The frontend applications do not communicate directly with the database. Instead, they send requests to the backend API. The backend validates requests, checks authentication, performs database operations, and returns responses.

The backend is the central part of the system because both the web and mobile clients depend on it.

---

## 7. Component Integration

The project is divided into separate components, but each component depends on the others to form one complete system.

### Backend and Database Integration

The backend communicates directly with the MySQL database. The frontend applications never access the database directly. This is important because the backend controls security, validation, and business rules.

For example, when a user adds a grocery item, the backend checks whether the user belongs to the correct household, validates the item data, inserts the item into the database, writes a history record, and returns the created item to the frontend.

The database contributes persistence. Without the database, users, households, lists, and items would be lost when the application closes. The backend contributes control and logic. It decides who can access which data and how list actions should behave.

### Backend and Web Frontend Integration

The web frontend communicates with the backend through HTTP API requests. The web interface is responsible for collecting user input and displaying results, while the backend is responsible for processing and storing the data.

For example:

- The web frontend sends login information to the backend.
- The backend verifies the credentials and returns a JWT token.
- The web frontend stores the token.
- Future web requests include the token.
- The backend uses the token to identify the user.

The web frontend contributes the main user experience. The backend contributes the data and rules behind that experience.

### Backend and Mobile Frontend Integration

The mobile frontend also connects to the same backend API. This means the mobile app and web app use the same users, households, lists, and grocery items.

The mobile app does not have its own separate database. Instead, it sends requests to the backend just like the web app. This keeps the system consistent because both clients depend on the same source of truth.

The mobile frontend contributes portability by allowing users to interact with the grocery list from a phone. The backend contributes shared data access so the mobile app can work with the same household lists used by the web app.

### Web Frontend and Local Storage Integration

The web frontend uses browser local storage for selected frontend-only data, such as the logged-in user session, selected household, and temporary list items.

Temporary lists are intentionally stored locally instead of in MySQL. This allows a user to create a quick private list without joining or creating a household.

In this case, local storage contributes convenience, while the backend remains responsible for shared household data.

### Authentication Integration

Authentication connects the frontend and backend securely.

The frontend collects login or registration data. The backend verifies the user and returns a JWT token. The frontend then sends this token with future API requests.

This integration allows the backend to know which user is performing each action. It also allows the backend to protect household data so that users cannot access lists from households they do not belong to.

### Real-Time Integration

Socket.IO connects the backend and web frontend for real-time updates.

When an item is added, edited, removed, restored, or updated, the backend emits an event to the household room. Connected clients can receive the update and refresh the displayed list.

This contributes collaboration because multiple household members can see changes without manually refreshing the page.

### Overall Integration Summary

Each component has a clear responsibility:

- The database stores the permanent data.
- The backend protects, validates, and manages the data.
- The web frontend provides the complete user interface.
- The mobile frontend provides a simplified phone-based interface.
- JWT connects user identity between frontend and backend.
- Socket.IO connects backend changes to live frontend updates.
- Local storage supports temporary browser-only lists.

Together, these components create a full-stack system where the backend acts as the central controller, the database acts as the permanent storage layer, and the frontend applications act as user-facing clients.

---

## 8. Project Components

## 8.1 Backend Component

The backend is located in:

```text
backend/
```

The backend is responsible for:

- handling API requests
- authenticating users
- validating input
- connecting to MySQL
- managing households
- managing shopping lists
- managing grocery items
- writing history records
- sending real-time events

Important backend files and folders include:

```text
backend/src/app.js
backend/src/server.js
backend/src/config/db.js
backend/src/routes/
backend/src/controllers/
backend/src/services/
backend/src/middleware/
backend/schema.sql
```

### Backend Routes

Routes define the URLs that the frontend can call.

Examples:

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/households
POST   /api/households
POST   /api/households/join
GET    /api/lists/:listId/items
POST   /api/lists/:listId/items
PUT    /api/items/:itemId
PATCH  /api/items/:itemId/status
DELETE /api/items/:itemId
```

### Backend Controllers

Controllers contain the main logic for each request. For example, the item controller handles adding, editing, deleting, restoring, and updating the status of grocery items.

### Backend Middleware

Middleware is used for authentication, validation, and error handling. The authentication middleware checks the JWT token before allowing access to protected routes.

### Backend Services

Services contain reusable logic, such as membership checks, history creation, and Socket.IO event emission.

---

## 8.2 Web Frontend Component

The web frontend is located in:

```text
frontend-web/
```

The web application is the main completed interface of the project. It allows users to perform the full grocery management workflow.

Important web files include:

```text
frontend-web/src/App.jsx
frontend-web/src/store.js
frontend-web/src/styles.css
frontend-web/src/services/
```

### Main Web Features

- Login and registration.
- Household setup.
- Create household.
- Join household using invite code.
- Switch between households.
- Delete household.
- Dashboard view.
- List manager.
- Create and delete shopping lists.
- Add, edit, delete, and restore grocery items.
- Separate items into Need it and Have it.
- Group items by product type.
- Finish shopping.
- Repeating and one-time items.
- Temporary list mode.
- Shopping history.

### State Management

The web frontend uses Zustand for state management. The state includes the current user, selected household, active list, items, and history.

The app also uses browser local storage to remember certain values such as the logged-in user, selected household, and temporary list items.

### API Services

The web frontend uses service files to communicate with the backend. These files separate API logic from UI logic.

Examples:

```text
authService.js
householdService.js
itemService.js
historyService.js
socketService.js
```

---

## 8.3 Mobile Frontend Component

The mobile frontend is located in:

```text
frontend-mobile/
```

The mobile app is built with React Native and Expo. It is not the main completed interface, but it demonstrates that the backend can support a mobile client.

Current mobile features include:

- Login and registration.
- Create or join household.
- View grocery list.
- Add grocery item.
- Add amount, unit, category, brand preference, notes, and repeat setting.
- Separate items into Need it and Have it.
- Toggle item status.
- Delete item.

The mobile app connects to the same backend API as the web frontend.

When testing on a phone, the app must use the laptop's local Wi-Fi IP address instead of `localhost`.

---

## 9. Database Design

The database schema is defined in:

```text
backend/schema.sql
```

The main database tables are:

### users

Stores registered users.

### households

Stores household groups and invite codes.

### household_members

Connects users to households and stores each user's role.

### shopping_lists

Stores shopping lists for households. A household can have multiple shopping lists, with one active list.

### grocery_items

Stores grocery items inside shopping lists.

Important fields include:

- item name
- quantity
- category
- status
- notes
- brand preference
- repeat setting
- deletion timestamp

### purchase_history

Stores history records for item actions.

### notifications

Stores notification records.

---

## 10. Main Workflows

### 10.1 User Registration and Login

The user registers or logs in using an email and password. The backend validates the data, hashes passwords during registration, checks credentials during login, and returns a JWT token. The frontend stores the token and sends it with protected API requests.

### 10.2 Household Creation

When a user creates a household, the backend creates a household record, generates an invite code, adds the user as an admin member, and creates a default active shopping list.

### 10.3 Joining a Household

The user enters an invite code. The backend finds the household with that code and adds the user as a member.

### 10.4 Adding an Item

The user enters item information such as name, amount, unit, category, brand preference, notes, and repeat setting. The frontend sends this information to the backend, and the backend stores it in the `grocery_items` table.

### 10.5 Updating Item Status

Items can be moved between:

- Need it
- Have it

The backend stores these states technically as:

- `needed`
- `picked`

The UI displays `picked` as Have it.

### 10.6 Finish Shopping

When all items are marked as Have it, the user can finish shopping. The backend archives the current active list and creates a new active list. Only items marked as repeating are copied to the next list.

### 10.7 One-Time Items

One-time items are not copied to the next list after finishing shopping. This helps prevent temporary items from appearing again in future weekly or monthly lists.

### 10.8 Temporary List

The temporary list allows the user to shop without creating or joining a household. It is stored only in the browser and does not use the backend database.

---

## 11. Security Considerations

The project includes basic security practices:

- Passwords are stored as hashes, not plain text.
- JWT tokens are used for authentication.
- Protected routes require a valid token.
- The backend checks household membership before allowing access to household lists or items.
- Input validation is used on backend routes.

These practices help prevent unauthorized access to user and household data.

---

## 12. Testing Approach

Testing was performed manually. The main flows were tested through the web interface and backend API behavior.

Manual testing included:

- registering a user
- logging in
- creating a household
- joining a household
- adding items
- editing items
- deleting items
- restoring removed items
- toggling Need it and Have it
- finishing shopping
- checking repeated and one-time item behavior
- deleting lists
- deleting households
- using a temporary list

Manual testing was selected because the project demonstration focuses on user-facing functionality and workflow correctness.

---

## 13. Limitations

The current limitations are:

- The mobile app is not fully equal to the web app.
- Real Firebase push notifications are not fully implemented.
- Automated tests are not included.
- A Postman collection is not included.

These limitations do not prevent the core web/backend system from satisfying the main project objectives.

---

## 14. Future Enhancements

Possible future improvements include:

- Full mobile feature parity with the web application.
- Real push notifications using Firebase Cloud Messaging.
- Automated backend and frontend tests.
- Better role management inside households.
- Item suggestions based on shopping history.
- Budget tracking.
- Barcode scanning.
- Price comparison.
- More advanced analytics for repeated grocery purchases.

---

## 15. Conclusion

Smart Grocery Shopping List successfully implements a practical household grocery management system. The project includes a working backend API, a completed React web frontend, a MySQL database, and a supporting React Native mobile client.

The system allows users to manage households, shopping lists, grocery items, item statuses, repeated items, one-time items, temporary lists, and shopping history. The design focuses on usability by simplifying the item workflow into Need it and Have it, which makes the application easier to understand and use during real shopping.

Overall, the project meets the main software engineering objectives and provides a complete foundation for a real-world grocery list management application.
