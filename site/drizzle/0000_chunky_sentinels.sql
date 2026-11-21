CREATE TABLE `fee_adjustments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`student_id` text NOT NULL,
	`session_student_id` text NOT NULL,
	`amount_vnd` integer NOT NULL,
	`reason` text NOT NULL,
	`kind` text NOT NULL,
	`period_month` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`session_student_id`) REFERENCES `session_students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `adjustments_owner_attendance` ON `fee_adjustments` (`user_id`,`session_student_id`);--> statement-breakpoint
CREATE TABLE `session_students` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`session_id` text NOT NULL,
	`student_id` text NOT NULL,
	`status` text NOT NULL,
	`actual_start_at` text,
	`actual_minutes` integer,
	`rate_snapshot_vnd_per_hour` integer,
	`charge_vnd` integer DEFAULT 0 NOT NULL,
	`makeup_for_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_session_student` ON `session_students` (`session_id`,`student_id`);--> statement-breakpoint
CREATE INDEX `attendance_owner_student` ON `session_students` (`user_id`,`student_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `attendance_makeup_once` ON `session_students` (`makeup_for_id`);--> statement-breakpoint
CREATE TABLE `audit_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`action` text NOT NULL,
	`detail_json` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_owner_time` ON `audit_events` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `rate_history` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`student_id` text NOT NULL,
	`effective_from` text NOT NULL,
	`rate_vnd_per_hour` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rate_student_day` ON `rate_history` (`student_id`,`effective_from`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`planned_start_at` text NOT NULL,
	`planned_end_at` text NOT NULL,
	`planned_minutes` integer NOT NULL,
	`mode` text NOT NULL,
	`location` text,
	`meeting_url` text,
	`notes` text,
	`deleted_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_owner_window` ON `sessions` (`user_id`,`planned_start_at`,`planned_end_at`);--> statement-breakpoint
CREATE TABLE `students` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`contact` text,
	`notes` text,
	`archived_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `students_owner_name` ON `students` (`user_id`,`name`);