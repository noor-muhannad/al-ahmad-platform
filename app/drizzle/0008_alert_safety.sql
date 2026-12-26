ALTER TABLE `accounts` ADD `session_version` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `alerts` ADD `location_captured_at` text;--> statement-breakpoint
ALTER TABLE `alerts` ADD `pressed_at` text;