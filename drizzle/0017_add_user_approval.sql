ALTER TABLE users ADD COLUMN approved integer NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE users SET approved = 1;
