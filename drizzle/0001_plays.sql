CREATE TABLE `plays` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`artist` text DEFAULT '' NOT NULL,
	`title` text NOT NULL,
	`album` text DEFAULT '' NOT NULL,
	`text` text NOT NULL,
	`source` text NOT NULL,
	`played_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `plays_played_idx` ON `plays` (`played_at`);