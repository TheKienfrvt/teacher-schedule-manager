CREATE TABLE `weekly_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`student_id` text NOT NULL,
	`weekday` integer NOT NULL,
	`local_time` text NOT NULL,
	`minutes` integer NOT NULL,
	`mode` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `weekly_rules_owner_student` ON `weekly_rules` (`user_id`,`student_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `weekly_rules_unique_start` ON `weekly_rules` (`user_id`,`student_id`,`weekday`,`local_time`,`start_date`);--> statement-breakpoint
ALTER TABLE `sessions` ADD `weekly_rule_id` text REFERENCES weekly_rules(id);--> statement-breakpoint
ALTER TABLE `sessions` ADD `recurrence_date` text;--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_weekly_occurrence` ON `sessions` (`weekly_rule_id`,`recurrence_date`);