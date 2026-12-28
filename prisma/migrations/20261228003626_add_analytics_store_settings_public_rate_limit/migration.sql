-- AlterTable
ALTER TABLE `admin_audit_log` MODIFY `category` ENUM('AUTH', 'SECURITY', 'PRODUCT', 'TESTIMONIAL', 'MEDIA', 'SETTINGS', 'EXPORT') NOT NULL;

-- CreateTable
CREATE TABLE `outbound_click_daily` (
    `id` VARCHAR(191) NOT NULL,
    `dateKey` VARCHAR(10) NOT NULL,
    `target` ENUM('SHOPEE_PDP', 'TOKOPEDIA_PDP', 'WHATSAPP_FOOTER', 'EMAIL_FOOTER') NOT NULL,
    `productId` VARCHAR(191) NULL,
    `productKey` VARCHAR(128) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `outbound_click_daily_dateKey_target_idx`(`dateKey`, `target`),
    INDEX `outbound_click_daily_productId_dateKey_idx`(`productId`, `dateKey`),
    INDEX `outbound_click_daily_target_dateKey_idx`(`target`, `dateKey`),
    UNIQUE INDEX `uq_outbound_click_daily_bucket`(`dateKey`, `target`, `productKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `store_setting` (
    `id` VARCHAR(32) NOT NULL DEFAULT 'default',
    `contactEmail` VARCHAR(255) NOT NULL,
    `whatsappNumber` VARCHAR(20) NOT NULL,
    `addressId` VARCHAR(300) NOT NULL,
    `addressEn` VARCHAR(300) NOT NULL,
    `hoursId` VARCHAR(160) NOT NULL,
    `hoursEn` VARCHAR(160) NOT NULL,
    `officialShopeeUrl` VARCHAR(500) NULL,
    `officialTokopediaUrl` VARCHAR(500) NULL,
    `announcementEnabled` BOOLEAN NOT NULL DEFAULT false,
    `announcementTextId` VARCHAR(160) NULL,
    `announcementTextEn` VARCHAR(160) NULL,
    `announcementHref` VARCHAR(500) NULL,
    `announcementCtaId` VARCHAR(60) NULL,
    `announcementCtaEn` VARCHAR(60) NULL,
    `announcementTone` ENUM('COPPER', 'SUBTLE') NOT NULL DEFAULT 'COPPER',
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `public_event_rate_limit` (
    `key` VARCHAR(191) NOT NULL,
    `points` INTEGER NOT NULL DEFAULT 0,
    `expire` BIGINT NULL,

    INDEX `public_event_rate_limit_expire_idx`(`expire`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `ProductImage_publicId_idx` ON `ProductImage`(`publicId`);

-- AddForeignKey
ALTER TABLE `outbound_click_daily` ADD CONSTRAINT `outbound_click_daily_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
