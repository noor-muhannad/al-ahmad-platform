PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_accounts` (
	`username` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`role` text NOT NULL,
	`password_salt` text NOT NULL,
	`password_hash` text NOT NULL,
	`must_change_password` integer DEFAULT false NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`failed_login_attempts` integer DEFAULT 0 NOT NULL,
	`locked_until` integer,
	`last_login_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_accounts`("username", "display_name", "role", "password_salt", "password_hash", "must_change_password", "active", "failed_login_attempts", "locked_until", "last_login_at", "created_at", "updated_at") SELECT "username", "display_name", "role", "password_salt", "password_hash", "must_change_password", "active", "failed_login_attempts", "locked_until", "last_login_at", "created_at", "updated_at" FROM `accounts`;--> statement-breakpoint
DROP TABLE `accounts`;--> statement-breakpoint
ALTER TABLE `__new_accounts` RENAME TO `accounts`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `idx_accounts_role` ON `accounts` (`role`);--> statement-breakpoint
CREATE INDEX `idx_accounts_active` ON `accounts` (`active`);