-- Per-field publishing. role: what the visitor usually does. public_fields: which answers the visitor chose to show (JSON list).
-- wall.fields: the public answers as JSON, so the wall can show exactly what was chosen and nothing else.
ALTER TABLE submissions ADD COLUMN role TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN public_fields TEXT NOT NULL DEFAULT '[]';
ALTER TABLE wall ADD COLUMN fields TEXT NOT NULL DEFAULT '{}';
-- redacted: kinds of personal data replaced by placeholders in the public copy (email address, phone number, IP address, handle).
ALTER TABLE submissions ADD COLUMN redacted TEXT NOT NULL DEFAULT '';
