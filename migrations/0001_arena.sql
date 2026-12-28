CREATE TABLE `players` (
	`room` text NOT NULL,
	`id` text NOT NULL,
	`token` text NOT NULL,
	`name` text NOT NULL,
	`skin` integer NOT NULL,
	`x` real NOT NULL,
	`y` real NOT NULL,
	`angle` real DEFAULT 0 NOT NULL,
	`hp` integer DEFAULT 100 NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`seen` integer NOT NULL,
	`shot` integer DEFAULT 0 NOT NULL,
	`shot_angle` real DEFAULT 0 NOT NULL,
	`voice` integer DEFAULT 0 NOT NULL,
	`hits` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`room`, `id`)
);
--> statement-breakpoint
CREATE INDEX `players_seen` ON `players` (`room`,`seen`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host` text NOT NULL,
	`created` integer NOT NULL,
	`started` integer DEFAULT 0 NOT NULL,
	`duration` integer DEFAULT 120000 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `signals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`room` text NOT NULL,
	`sender` text NOT NULL,
	`receiver` text NOT NULL,
	`data` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `signal_receiver` ON `signals` (`room`,`receiver`,`id`);