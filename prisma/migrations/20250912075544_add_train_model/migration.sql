-- CreateTable
CREATE TABLE `Train` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `time_of_departure` DATETIME(3) NOT NULL,
    `startStationId` INTEGER NOT NULL,
    `endStationId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Train_time_of_departure_idx`(`time_of_departure`),
    INDEX `Train_startStationId_idx`(`startStationId`),
    INDEX `Train_endStationId_idx`(`endStationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Train` ADD CONSTRAINT `Train_startStationId_fkey` FOREIGN KEY (`startStationId`) REFERENCES `TrainStation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Train` ADD CONSTRAINT `Train_endStationId_fkey` FOREIGN KEY (`endStationId`) REFERENCES `TrainStation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
