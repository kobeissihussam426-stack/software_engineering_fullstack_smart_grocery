# Smart Grocery Postman Tests

This folder contains a Postman collection for manually testing the Smart Grocery backend API.

## Files

- `smart-grocery.postman_collection.json`: API requests in the correct test order.
- `smart-grocery-local.postman_environment.json`: local variables such as API URL, token, household ID, list ID, and item IDs.

## Before Testing

Start the backend:

```powershell
cd "C:\Users\kobei\OneDrive - Lebanese American University\semesters\spring 2026\Softwar Engineering\se_project\backend"
npm.cmd run dev
```

Backend health check:

```text
http://localhost:4000/health
```

## Import Into Postman

1. Open Postman.
2. Click `Import`.
3. Import both files:
   - `smart-grocery.postman_collection.json`
   - `smart-grocery-local.postman_environment.json`
4. In the top-right environment dropdown, choose `Smart Grocery Local`.

## How To Run

Run the requests from top to bottom.

Recommended order:

1. `Health Check`
2. `Register User`
3. `Create Household`
4. `List My Households`
5. `Add Repeating Item`
6. `Add One-Time Item`
7. `List Items`
8. `Edit Repeating Item`
9. `Mark Repeating Item Have It`
10. `Mark One-Time Item Have It`
11. `Finish Shopping`
12. `List New Items After Finish`

The collection automatically saves important values:

- JWT token
- household ID
- invite code
- active list ID
- item IDs
- new list ID after finishing shopping

## Notes

- The collection creates a new user using a timestamp email.
- The collection writes real test data into your local MySQL database.
- Delete household/list requests are included in the cleanup folder and should be run only when you want to remove test data.
