# Smart Grocery API Test Plan

This document defines manual API tests for the Smart Grocery backend. These tests can be executed in Postman, Insomnia, Thunder Client, or with any HTTP client.

## Base URL

```text
http://localhost:4000/api
```

## Test Environment

Backend must be running:

```powershell
cd backend
npm.cmd run dev
```

MySQL must be running and initialized with:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < backend\schema.sql
```

## Common Variables

Store these values while testing:

```text
tokenA
tokenB
householdId
inviteCode
listId
itemId
temporaryItemId
nextListId
archivedListId
```

For protected routes, include:

```http
Authorization: Bearer {{tokenA}}
```

## Response Format

Success:

```json
{
  "success": true,
  "data": {},
  "message": "Message"
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Message"
  }
}
```

## Test 1: Register User A

Endpoint:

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

Expected:

- Status `201`
- Response contains `userId`
- Response contains `token`

Save token as `tokenA`.

## Test 2: Login User A

Endpoint:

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

Expected:

- Status `200`
- Response contains `userId`, `name`, and `token`

## Test 3: Create Household

Endpoint:

```http
POST /households
```

Headers:

```http
Authorization: Bearer {{tokenA}}
```

Body:

```json
{
  "name": "Family House"
}
```

Expected:

- Status `201`
- Response contains `householdId`
- Response contains `inviteCode`
- Response contains `listId`

Save `householdId`, `inviteCode`, and `listId`.

## Test 4: List My Households

Endpoint:

```http
GET /households
```

Expected:

- Status `200`
- Response contains at least one household
- Household contains `householdId`, `name`, `inviteCode`, `role`, and `listId`

## Test 5: Register And Join User B

Register User B:

```http
POST /auth/register
```

Body:

```json
{
  "name": "User B",
  "email": "userb@example.com",
  "password": "password123"
}
```

Save token as `tokenB`.

Join household:

```http
POST /households/join
```

Headers:

```http
Authorization: Bearer {{tokenB}}
```

Body:

```json
{
  "inviteCode": "{{inviteCode}}"
}
```

Expected:

- Status `201`
- Response contains same `householdId`
- Response contains active `listId`

## Test 6: Get Household Members

Endpoint:

```http
GET /households/{{householdId}}/members
```

Expected:

- Status `200`
- Response contains User A as `admin`
- Response contains User B as `member`

## Test 7: Add Repeating Item

Endpoint:

```http
POST /lists/{{listId}}/items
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
  "repeatInFutureLists": true
}
```

Expected:

- Status `201`
- Item status is `needed`
- Item quantity is `2 liters`
- `repeatInFutureLists` is true or `1`

Save item ID as `itemId`.

## Test 8: Add One-Time Item

Endpoint:

```http
POST /lists/{{listId}}/items
```

Body:

```json
{
  "name": "Birthday Candles",
  "quantityAmount": "1",
  "quantityUnit": "packs",
  "category": "Other",
  "notes": "Only for this week",
  "brandPreference": "",
  "repeatInFutureLists": false
}
```

Expected:

- Status `201`
- Item status is `needed`
- `repeatInFutureLists` is false or `0`

Save item ID as `temporaryItemId`.

## Test 9: Get Items

Endpoint:

```http
GET /lists/{{listId}}/items
```

Expected:

- Status `200`
- Response contains `Milk`
- Response contains `Birthday Candles`
- Both items are not deleted

## Test 10: Edit Item

Endpoint:

```http
PUT /items/{{itemId}}
```

Body:

```json
{
  "name": "Organic Milk",
  "quantityAmount": "3",
  "quantityUnit": "liters",
  "category": "Dairy",
  "notes": "Check expiry date",
  "brandPreference": "Lactel",
  "repeatInFutureLists": true
}
```

Expected:

- Status `200`
- Item name is `Organic Milk`
- Quantity is `3 liters`
- Notes and brand preference are updated

## Test 11: Mark Items As Have It

Endpoint:

```http
PATCH /items/{{itemId}}/status
```

Body:

```json
{
  "status": "picked"
}
```

Expected:

- Status `200`
- Item status is `picked`

Repeat for `temporaryItemId`.

## Test 12: Toggle Item Back To Need It

Endpoint:

```http
PATCH /items/{{itemId}}/status
```

Body:

```json
{
  "status": "needed"
}
```

Expected:

- Status `200`
- Item status is `needed`

Then mark it back to `picked` before testing finish shopping.

## Test 13: Finish Shopping Blocked If Missing Items

Create another item but leave it as `needed`, then call:

```http
PATCH /shopping-lists/{{listId}}/finish
```

Expected:

- Status `400`
- Error message says there are still items in `Need it`

Mark the missing item as `picked` before continuing.

## Test 14: Finish Shopping

Endpoint:

```http
PATCH /shopping-lists/{{listId}}/finish
```

Expected:

- Status `200`
- Response contains new `listId`
- Current list becomes archived
- New list becomes active
- Repeating items are copied into the new list as `needed`
- One-time items are not copied

Save new ID as `nextListId`.

## Test 15: Verify One-Time Item Was Not Copied

Endpoint:

```http
GET /lists/{{nextListId}}/items
```

Expected:

- Response contains `Organic Milk`
- Response does not contain `Birthday Candles`
- Copied item status is `needed`

## Test 16: List Shopping Lists

Endpoint:

```http
GET /households/{{householdId}}/lists
```

Expected:

- Status `200`
- Response contains archived old list
- Response contains active new list
- Only one list has `isActive = 1`

## Test 17: Open Archived List

Endpoint:

```http
PATCH /shopping-lists/{{listId}}/activate
```

Expected:

- Status `200`
- Old list becomes active
- Previous active list becomes archived

## Test 18: Delete Shopping List

Endpoint:

```http
DELETE /shopping-lists/{{nextListId}}
```

Expected:

- Status `200`
- List is deleted
- If deleted list was active, another list is activated or a new empty list is created

## Test 19: Remove Item

Endpoint:

```http
DELETE /items/{{itemId}}
```

Expected:

- Status `200`
- Item is soft deleted
- Item no longer appears in normal `GET /lists/{{listId}}/items`

## Test 20: View Removed Items

Endpoint:

```http
GET /lists/{{listId}}/items/removed
```

Expected:

- Status `200`
- Removed item appears in response
- Item has `deletedAt`

## Test 21: Restore Item

Endpoint:

```http
POST /items/{{itemId}}/restore
```

Expected:

- Status `200`
- Item appears again in normal list
- Item status is reset to `needed`

## Test 22: History Log

Endpoint:

```http
GET /lists/{{listId}}/history
```

Expected:

- Status `200`
- Response contains recent actions
- Actions include examples such as `added`, `picked`, `needed`, `removed`, or `restored`
- Response includes member name

## Test 23: Unauthorized Access

Call a protected route without token:

```http
GET /households
```

Expected:

- Status `401`
- Error code is `UNAUTHORIZED`

## Test 24: Household Access Control

Use `tokenB` to delete a household where User B is only a member:

```http
DELETE /households/{{householdId}}
```

Expected:

- Status `403`
- Error message says only admins can delete a household

## Test 25: Delete Household As Admin

Use `tokenA`:

```http
DELETE /households/{{householdId}}
```

Expected:

- Status `200`
- Household is deleted
- Its lists, members, items, and notifications are deleted through cascade relationships

## Frontend-Only Temporary List Note

Temporary lists are intentionally not tested through the backend API.

Reason:

- Temporary lists are stored in browser `localStorage`.
- They are not shared between users.
- They do not create database entries.
- They are meant for quick shopping without a household.

Manual frontend checks:

1. Login.
2. Choose `Use Temporary List`.
3. Add item.
4. Edit item.
5. Toggle between `Need it` and `Have it`.
6. Add one repeating and one one-time item.
7. Mark all as `Have it`.
8. Finish shopping.
9. Confirm repeating item returns as `Need it`.
10. Confirm one-time item is removed.

## Pass Criteria

The backend passes the API test plan if:

- All protected routes reject missing tokens.
- Household data is available only to members.
- Only admins can delete households.
- Items can be added, edited, removed, restored, and toggled.
- History is recorded for item actions.
- Finish shopping blocks incomplete shopping trips.
- Finish shopping creates the next list automatically.
- Repeating items carry forward.
- One-time items do not carry forward.
- Shopping lists can be opened and deleted.
