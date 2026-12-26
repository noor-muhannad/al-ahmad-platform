CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`code` text NOT NULL,
	`hotel` text DEFAULT '' NOT NULL,
	`gathering` text DEFAULT '' NOT NULL,
	`hotel_latitude` real,
	`hotel_longitude` real,
	`gathering_latitude` real,
	`gathering_longitude` real,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `campaigns_code_unique` ON `campaigns` (`code`);--> statement-breakpoint
CREATE INDEX `idx_campaigns_active` ON `campaigns` (`active`);--> statement-breakpoint
CREATE INDEX `idx_campaigns_code` ON `campaigns` (`code`);--> statement-breakpoint
ALTER TABLE `accounts` ADD `campaign_id` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `age` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `gender` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `illness` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `medications` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_accounts_campaign_id` ON `accounts` (`campaign_id`);--> statement-breakpoint
ALTER TABLE `alerts` ADD `campaign_id` text;--> statement-breakpoint
CREATE INDEX `idx_alerts_campaign_id` ON `alerts` (`campaign_id`);