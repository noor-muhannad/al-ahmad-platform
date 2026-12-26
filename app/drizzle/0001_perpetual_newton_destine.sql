CREATE INDEX `idx_alerts_owner_phone` ON `alerts` (`owner_phone`);--> statement-breakpoint
CREATE INDEX `idx_alerts_created_at` ON `alerts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_reads_phone` ON `reads` (`phone`);