# Requirements Alignment

This document summarizes how the implemented Smart Grocery Shopping List system matches the original project objectives, plus the approved changes that were added during development.

## Main Objective

The project objective is to provide a grocery-list system that helps users manage household shopping collaboratively, track needed items, mark items as obtained, and avoid losing shopping progress.

The current implementation supports this objective through:

- authenticated user accounts
- household creation, joining, switching, and deletion
- shared household shopping lists
- temporary personal lists without a household
- item add, edit, delete, restore, and status toggle
- shopping completion and automatic next-list preparation
- shopping history
- real-time household item updates on the web app

## Implemented Functional Requirements

### User Authentication

Status: implemented.

- Users can register.
- Users can log in.
- Users can log out.
- Protected backend routes require a JWT token.

### Household Management

Status: implemented and extended.

- Users can create a household.
- Users can join a household using a join code.
- Users can belong to multiple households.
- Users can switch between households.
- Household admins can delete a household.
- New users are guided to create, join, or use a temporary list.

Approved extension:

- The original workflow focused mainly on joining or creating a household. The implemented system also supports multiple households and household deletion because this makes the workflow more flexible and avoids locking a user into one household forever.

### Temporary List

Status: implemented as an approved extension.

- A user can create a temporary list without joining or creating a household.
- Temporary lists are stored locally in the browser.
- Temporary lists support add, edit, delete, and Need it / Have it toggling.
- Temporary lists are not shared and do not create backend records.

Reason for extension:

- This keeps the app usable for quick shopping sessions when a user does not want to set up a household.

### Grocery Item Management

Status: implemented and extended.

- Users can add grocery items to a list.
- Users can edit existing items.
- Users can delete items.
- Users can restore removed items.
- Users can add item name, quantity amount, unit, category/type, brand preference, and notes.
- Quantity input is validated so letters cannot be used as numeric quantities.
- Notes are saved and displayed.

Approved improvements:

- Quantity was split into amount and unit in the UI to make entry clearer.
- Brand preference is separated from quantity/category so the user can distinguish item details more easily.
- The item form includes validation and clearer labels to reduce invalid entries.

### Item State

Status: implemented with approved simplification.

The implemented user-facing states are:

- Need it
- Have it

The backend accepts the existing technical statuses, but the UI intentionally treats `picked` as the completed state and displays it as `Have it`.

Approved change:

- The original flow included more shopping states. The current system removes the separate final purchased state from the user workflow because the goal is simply to show whether the household still needs the item or already has it.
- Users can toggle an item from Need it to Have it and back again.

### Visual Organization

Status: implemented.

- Items are separated by state first: Need it and Have it.
- Inside each state, items are grouped by product type/category.
- This keeps both important dimensions visible: whether the item is still needed and what kind of product it is.

### Shopping List Lifecycle

Status: implemented and extended.

- A household can have multiple shopping lists.
- Users can create new lists.
- Users can open previous lists.
- Users can delete lists.
- Users can finish a shopping session.
- Finishing shopping archives the current list and creates the next list automatically.
- Finish Shopping is only available when all current active items are marked Have it.

Approved extension:

- Previous shopping lists are preserved instead of being overwritten, so users can review past weekly or monthly shopping sessions.

### Repeating vs One-Time Items

Status: implemented as an approved extension.

When adding or editing an item, the user can choose whether the item should repeat in future lists.

- Repeating item: copied into the next list after Finish Shopping.
- One-time item: removed from the next list after Finish Shopping.

Reason for extension:

- Monthly or weekly lists often contain regular items, but sometimes include temporary one-time purchases. This feature keeps future lists cleaner and avoids forcing the user to manually delete temporary items later.

### Shopping History

Status: implemented.

- Users can view recent item actions.
- History includes item activity such as added, picked, needed, removed, and restored.
- Users can add previous items again from history.

### Real-Time Updates

Status: implemented for household web lists.

- Socket.IO sends list update events to household members.
- Household rooms are joined by household ID.
- The web client listens for list update events.

### Notifications

Status: partially implemented.

- Notification records are stored in MySQL.
- Full Firebase Cloud Messaging push delivery is not completed.

This should be documented as a known limitation unless push notifications become required for final submission.

### Mobile Interface

Status: starter implementation only.

- The mobile project exists as an Expo React Native app.
- The web app currently has the complete feature set.
- Mobile does not yet have full parity with the web app.

If mobile is required for final delivery, the next development task should be checking the current mobile UI and deciding which web features must be ported.

## Workflow Changes From Original Plan

The following changes were made intentionally:

- `Purchased` was removed from the visible workflow and replaced by `Have it`.
- Users can toggle items back from Have it to Need it.
- Users can create temporary lists without households.
- Users can delete households and shopping lists.
- Users can manage multiple lists per household.
- Finishing shopping now archives the completed list and prepares the next one automatically.
- Items can be marked as repeating or one-time.

These changes do not break the main project objective. They make the grocery workflow more practical while keeping the original purpose: manage household shopping lists and track what still needs to be bought.

## Remaining Necessary Work

The main web/backend objectives are implemented.

The remaining necessary work depends on final course expectations:

- verify the mobile interface and decide whether mobile parity is required
- prepare final screenshots for the report/demo
- document Firebase push notifications as incomplete, or implement them if required
- optionally create an automated/Postman API test collection from `docs/api-tests.md`

## Submission Recommendation

For the final report or demo, present the web app as the primary completed system.

Mention the following as deliberate design decisions:

- Need it / Have it is simpler and clearer than a three-state shopping flow.
- Finish Shopping preserves completed lists and prepares the next list automatically.
- Repeating vs one-time items supports weekly/monthly shopping without cluttering future lists.
- Temporary lists let users use the app before committing to a household.
