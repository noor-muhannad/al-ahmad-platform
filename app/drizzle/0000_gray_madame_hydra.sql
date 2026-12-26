CREATE TABLE `alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_phone` text NOT NULL,
	`type` text NOT NULL,
	`person` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`stage` integer DEFAULT 0 NOT NULL,
	`resolved` integer DEFAULT false NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`latitude` real,
	`longitude` real,
	`accuracy` real,
	`created_at` text NOT NULL,
	`updated_at` text
);
--> statement-breakpoint
CREATE TABLE `otp_requests` (
	`phone` text PRIMARY KEY NOT NULL,
	`otp_hash` text NOT NULL,
	`sent_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`phone` text PRIMARY KEY NOT NULL,
	`name_ar` text DEFAULT '' NOT NULL,
	`name_en` text DEFAULT '' NOT NULL,
	`passport` text DEFAULT '' NOT NULL,
	`room` text DEFAULT '' NOT NULL,
	`conditions` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reads` (
	`phone` text NOT NULL,
	`announcement_id` text NOT NULL,
	`read_at` text NOT NULL,
	PRIMARY KEY(`phone`, `announcement_id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`phone` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`last_login_at` text NOT NULL,
	`group_code` text
);
