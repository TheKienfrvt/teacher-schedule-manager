CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`student_id` text NOT NULL,
	`period_month` text NOT NULL,
	`kind` text NOT NULL,
	`amount_vnd` integer NOT NULL,
	`paid_on` text NOT NULL,
	`method` text,
	`note` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `payments_owner_student_period` ON `payments` (`user_id`,`student_id`,`period_month`);