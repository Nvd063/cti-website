CREATE TABLE `AdminSession` (
    `tokenHash` CHAR(64) NOT NULL,
    `adminId` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastActivityAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`tokenHash`),
    INDEX `AdminSession_adminId_idx` (`adminId`),
    INDEX `AdminSession_expiresAt_idx` (`expiresAt`)
) DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;