CREATE DATABASE IF NOT EXISTS smart_grocery
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_grocery;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS notification_tokens;
DROP TABLE IF EXISTS purchase_history;
DROP TABLE IF EXISTS grocery_items;
DROP TABLE IF EXISTS shopping_lists;
DROP TABLE IF EXISTS household_members;
DROP TABLE IF EXISTS households;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  userId CHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  passwordHash VARCHAR(255) NOT NULL,
  createdAt DATETIME DEFAULT NOW()
) ENGINE=InnoDB;

CREATE TABLE households (
  householdId CHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  inviteCode VARCHAR(20) UNIQUE,
  createdBy CHAR(36) NOT NULL,
  createdAt DATETIME DEFAULT NOW(),
  CONSTRAINT fk_households_created_by
    FOREIGN KEY (createdBy) REFERENCES users(userId)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE household_members (
  memberId CHAR(36) PRIMARY KEY,
  householdId CHAR(36) NOT NULL,
  userId CHAR(36) NOT NULL,
  role ENUM('admin','member') NOT NULL,
  joinedAt DATETIME DEFAULT NOW(),
  UNIQUE KEY uq_household_user (householdId, userId),
  CONSTRAINT fk_members_household
    FOREIGN KEY (householdId) REFERENCES households(householdId)
    ON DELETE CASCADE,
  CONSTRAINT fk_members_user
    FOREIGN KEY (userId) REFERENCES users(userId)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE shopping_lists (
  listId CHAR(36) PRIMARY KEY,
  householdId CHAR(36) NOT NULL,
  title VARCHAR(100) NOT NULL,
  isActive BOOLEAN DEFAULT TRUE,
  lastUpdated DATETIME DEFAULT NOW() ON UPDATE NOW(),
  INDEX idx_lists_household_active (householdId, isActive),
  CONSTRAINT fk_lists_household
    FOREIGN KEY (householdId) REFERENCES households(householdId)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE grocery_items (
  itemId CHAR(36) PRIMARY KEY,
  listId CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  quantity VARCHAR(50) NULL,
  category VARCHAR(50) NULL,
  status ENUM('needed','picked','purchased') DEFAULT 'needed',
  notes TEXT NULL,
  brandPreference VARCHAR(100) NULL,
  repeatInFutureLists BOOLEAN DEFAULT TRUE,
  repeatInterval ENUM('none','weekly','monthly') DEFAULT 'none',
  recurrenceSeriesId CHAR(36) NULL,
  nextRepeatAt DATETIME NULL,
  addedBy CHAR(36) NOT NULL,
  deletedAt DATETIME NULL,
  updatedAt DATETIME DEFAULT NOW() ON UPDATE NOW(),
  CONSTRAINT fk_items_list
    FOREIGN KEY (listId) REFERENCES shopping_lists(listId)
    ON DELETE CASCADE,
  CONSTRAINT fk_items_added_by
    FOREIGN KEY (addedBy) REFERENCES users(userId)
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE purchase_history (
  historyId CHAR(36) PRIMARY KEY,
  itemId CHAR(36) NOT NULL,
  action VARCHAR(50) NOT NULL,
  changedBy CHAR(36) NOT NULL,
  timestamp DATETIME DEFAULT NOW(),
  CONSTRAINT fk_history_item
    FOREIGN KEY (itemId) REFERENCES grocery_items(itemId)
    ON DELETE CASCADE,
  CONSTRAINT fk_history_user
    FOREIGN KEY (changedBy) REFERENCES users(userId)
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE notifications (
  notifId CHAR(36) PRIMARY KEY,
  userId CHAR(36) NOT NULL,
  householdId CHAR(36) NOT NULL,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  sentAt DATETIME DEFAULT NOW(),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (userId) REFERENCES users(userId)
    ON DELETE CASCADE,
  CONSTRAINT fk_notifications_household
    FOREIGN KEY (householdId) REFERENCES households(householdId)
    ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notification_tokens (
  tokenId CHAR(36) PRIMARY KEY,
  userId CHAR(36) NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  platform VARCHAR(30) NULL,
  createdAt DATETIME DEFAULT NOW(),
  updatedAt DATETIME DEFAULT NOW() ON UPDATE NOW(),
  CONSTRAINT fk_notification_tokens_user
    FOREIGN KEY (userId) REFERENCES users(userId)
    ON DELETE CASCADE
) ENGINE=InnoDB;
