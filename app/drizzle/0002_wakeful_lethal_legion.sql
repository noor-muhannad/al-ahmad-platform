CREATE TABLE `accounts` (
	`username` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`role` text NOT NULL,
	`password_salt` text NOT NULL,
	`password_hash` text NOT NULL,
	`must_change_password` integer DEFAULT true NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_accounts_role` ON `accounts` (`role`);--> statement-breakpoint
CREATE INDEX `idx_accounts_active` ON `accounts` (`active`);--> statement-breakpoint
ALTER TABLE `profiles` ADD `contact_phone` text DEFAULT '' NOT NULL;