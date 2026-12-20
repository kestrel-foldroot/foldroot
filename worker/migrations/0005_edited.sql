-- Marks a post the steward has edited, so the wall can say so. A quiet edit (own typo fix) leaves the mark off.
ALTER TABLE submissions ADD COLUMN edited INTEGER NOT NULL DEFAULT 0;
ALTER TABLE wall ADD COLUMN edited INTEGER NOT NULL DEFAULT 0;
