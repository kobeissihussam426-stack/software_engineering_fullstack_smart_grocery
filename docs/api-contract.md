# Smart Grocery API Contract

All backend routes are prefixed with:

```text
/api
```

## Response Envelopes

Success:

```json
{
  "success": true,
  "data": {},
  "message": "Human readable message"
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error"
  }
}
```

Protected routes require:

```http
Authorization: Bearer <JWT>
```

## Auth

### Register

```http
POST /auth/register
```

Body:

```json
{
  "name": "User A",
  "email": "usera@example.com",
  "password": "password123"
}
```

Returns:

```json
{
  "userId": "uuid",
  "token": "jwt"
}
```

### Login

```http
POST /auth/login
```

Body:

```json
{
  "email": "usera@example.com",
  "password": "password123"
}
```

Returns:

```json
{
  "userId": "uuid",
  "token": "jwt",
  "name": "User A"
}
```

### Logout

```http
POST /auth/logout
```

Client discards the token.

## Households

### List My Households

```http
GET /households
```

Returns households where the current user is a member:

```json
[
  {
    "householdId": "uuid",
    "name": "Family House",
    "inviteCode": "ABC12345",
    "role": "admin",
    "listId": "active-list-uuid"
  }
]
```

### Create Household

```http
POST /households
```

Body:

```json
{
  "name": "Family House"
}
```

Creates:

- household
- admin membership for creator
- active default shopping list

Returns:

```json
{
  "householdId": "uuid",
  "inviteCode": "ABC12345",
  "listId": "uuid"
}
```

### Join Household

```http
POST /households/join
```

Body:

```json
{
  "inviteCode": "ABC12345"
}
```

Returns:

```json
{
  "householdId": "uuid",
  "listId": "uuid"
}
```

### Get Household

```http
GET /households/:id
```

Returns:

```json
{
  "household": {},
  "members": []
}
```

### Get Members

```http
GET /households/:id/members
```

Returns:

```json
[
  {
    "userId": "uuid",
    "name": "User A",
    "role": "admin"
  }
]
```

### Delete Household

```http
DELETE /households/:id
```

Rules:

- user must be authenticated
- user must be a household member
- user must have `admin` role

Deletes household data through cascade relationships.

## Shopping Lists

Shopping lists belong to households. A household can have multiple archived lists, but only one active list at a time.

### List Household Shopping Lists

```http
GET /households/:householdId/lists
```

Returns:

```json
[
  {
    "listId": "uuid",
    "householdId": "uuid",
    "title": "Weekly List",
    "isActive": 1,
    "lastUpdated": "datetime",
    "itemCount": 5,
    "neededCount": 2,
    "haveCount": 3
  }
]
```

### Create Shopping List

```http
POST /households/:householdId/lists
```

Body:

```json
{
  "title": "Monthly List",
  "copyFromListId": "optional-list-uuid"
}
```

Behavior:

- archives the current active list
- creates a new active list
- if `copyFromListId` is provided, copies only items with `repeatInterval` set to `weekly` or `monthly`
- copied items start as `needed`

### Get Shopping List Summary

```http
GET /shopping-lists/:listId
```

Returns list metadata.

### Activate Shopping List

```http
PATCH /shopping-lists/:listId/activate
```

Behavior:

- makes this list active
- archives the previous active list in the same household

### Finish Shopping

```http
PATCH /shopping-lists/:listId/finish
```

Rules:

- list must be active
- list must have at least one item
- all active items must be in `picked` / `Have it`

Behavior:

- archives the finished list
- creates a new active list with the same title
- schedules weekly items to reappear after 7 days
- schedules monthly items to reappear after 1 month
- one-time items are not scheduled
- recurring items are automatically inserted into the active list later when their due date arrives

Returns:

```json
{
  "householdId": "uuid",
  "listId": "new-list-uuid",
  "title": "Weekly List",
  "scheduledItems": 4,
  "copiedItems": 0
}
```

### Delete Shopping List

```http
DELETE /shopping-lists/:listId
```

Behavior:

- deletes the list and its items/history
- if active list is deleted, another list is activated
- if no lists remain, a new empty active list is created

## Items

Items belong to shopping lists.

### List Items

```http
GET /lists/:listId/items?status=needed&category=Dairy&q=milk
```

Filters:

- `status`: `needed`, `picked`, or legacy `purchased`
- `category`: free text category such as `Dairy`, `Produce`, `Bakery`
- `q`: text search against item name

Returns active, non-deleted items. If the requested list is active, the backend first inserts any due recurring items into the list.

### List Removed Items

```http
GET /lists/:listId/items/removed
```

Returns soft-deleted items with `deletedAt`.

### Add Item

```http
POST /lists/:listId/items
```

Body:

```json
{
  "name": "Milk",
  "quantityAmount": "2",
  "quantityUnit": "liters",
  "category": "Dairy",
  "notes": "Low fat",
  "brandPreference": "Any",
  "repeatInterval": "weekly"
}
```

Backend stores quantity as:

```text
2 liters
```

Returns:

```json
{
  "item": {
    "itemId": "uuid",
    "listId": "uuid",
    "name": "Milk",
    "quantity": "2 liters",
    "category": "Dairy",
    "status": "needed",
    "notes": "Low fat",
    "brandPreference": "Any",
    "repeatInFutureLists": 1,
    "repeatInterval": "weekly",
    "recurrenceSeriesId": "uuid",
    "nextRepeatAt": null
  }
}
```

### Edit Item

```http
PUT /items/:itemId
```

Body supports partial updates:

```json
{
  "name": "Organic Milk",
  "quantityAmount": "3",
  "quantityUnit": "liters",
  "category": "Dairy",
  "notes": "Check expiry date",
  "brandPreference": "Lactel",
  "repeatInterval": "monthly"
}
```

### Update Item Status

```http
PATCH /items/:itemId/status
```

Body:

```json
{
  "status": "picked"
}
```

Current UI labels:

```text
needed = Need it
picked = Have it
```

Allowed transitions:

- `needed -> picked`
- `picked -> needed`
- legacy `purchased -> needed`

### Remove Item

```http
DELETE /items/:itemId
```

Soft deletes the item by setting `deletedAt`.

### Restore Item

```http
POST /items/:itemId/restore
```

Restores the item and resets status to `needed`.

## History

### Get History

```http
GET /lists/:listId/history
```

Returns the latest 50 item actions in reverse chronological order.

History records include:

- item name
- item metadata
- action
- member name
- timestamp

Actions include:

```text
added
picked
needed
removed
restored
```

## Notifications

### Register Notification Token

```http
POST /notifications/tokens
```

Body:

```json
{
  "token": "firebase-device-token",
  "platform": "android"
}
```

Stores or updates the authenticated user's Firebase Cloud Messaging token.

### Send Notification

```http
POST /notifications/send
```

Body:

```json
{
  "householdId": "uuid",
  "title": "Smart Grocery",
  "type": "item_added",
  "message": "Milk was added"
}
```

Current status:

- notification records are stored in MySQL
- if Firebase Admin credentials are configured, the backend dispatches push notifications to registered household member device tokens
- if Firebase credentials or device tokens are missing, the endpoint still records notifications and reports why push delivery was skipped

## Socket.IO

Socket authentication uses JWT:

```js
const socket = io("http://localhost:4000", {
  auth: { token }
});
```

Join household room:

```js
socket.emit("join_household", householdId);
```

Listen for updates:

```js
socket.on("list_updated", ({ item }) => {
  // update client store
});
```

Rooms use:

```text
household:{householdId}
```

## Temporary Lists

Temporary lists are frontend-only.

They do not use backend API routes.

Temporary-list behavior:

- stored in browser `localStorage`
- no household required
- no sharing
- no MySQL records
- supports add, edit, delete, and Need it / Have it toggle
- finish shopping resets repeating items and removes one-time items locally
