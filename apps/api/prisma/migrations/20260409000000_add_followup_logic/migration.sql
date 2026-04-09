ALTER TABLE `Lead`
ADD COLUMN `followUpAt` DATETIME(3) NULL;

CREATE INDEX `Lead_followUpAt_idx` ON `Lead`(`followUpAt`);
