-- What would draw a visitor here, and what would make it worth returning to. Private; used to gauge interest.
ALTER TABLE submissions ADD COLUMN interest TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN wish TEXT NOT NULL DEFAULT '';
