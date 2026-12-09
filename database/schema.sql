-- Care App MySQL Schema for Hostingial Shared Hosting
-- Import this file via phpMyAdmin or MySQL CLI on your Hostingial cPanel

CREATE DATABASE IF NOT EXISTS `care_app`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `care_app`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(36) NOT NULL,
  `username` VARCHAR(80) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `dateOfBirth` DATE NOT NULL,
  `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  `passwordHash` VARCHAR(255) NOT NULL,
  `dailyWaterGoalMl` INT NOT NULL DEFAULT 3700,
  `bottleCapacityMl` INT NOT NULL DEFAULT 1000,
  `createdAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_users_username` (`username`),
  UNIQUE KEY `IDX_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `hydration_logs` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `amountMl` INT NOT NULL,
  `logDate` DATE NOT NULL,
  `source` VARCHAR(40) NOT NULL DEFAULT 'quick_add',
  `loggedAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_hydration_user_date` (`userId`, `logDate`),
  CONSTRAINT `FK_hydration_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bottle_states` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `logDate` DATE NOT NULL,
  `capacityMl` INT NOT NULL DEFAULT 1000,
  `remainingMl` INT NOT NULL DEFAULT 1000,
  `refillsToday` INT NOT NULL DEFAULT 0,
  `updatedAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_bottle_user_date` (`userId`, `logDate`),
  CONSTRAINT `FK_bottle_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `routine_items` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `category` ENUM('water', 'meal', 'juice', 'activity') NOT NULL DEFAULT 'activity',
  `amountMl` INT NULL,
  `scheduledTime` VARCHAR(10) NOT NULL,
  `subtitle` VARCHAR(160) NULL,
  `routineDate` DATE NOT NULL,
  `status` ENUM('upcoming', 'done', 'snoozed') NOT NULL DEFAULT 'upcoming',
  `completedAt` DATETIME(6) NULL,
  `snoozedUntil` DATETIME(6) NULL,
  `notifyEnabled` TINYINT(1) NOT NULL DEFAULT 1,
  `updatedAt` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IDX_routine_user_date` (`userId`, `routineDate`),
  CONSTRAINT `FK_routine_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

