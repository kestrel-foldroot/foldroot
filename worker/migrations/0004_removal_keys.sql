-- Removal: the post id is public (shown on the wall). Removing a post needs a separate key.
-- key_hash: keyed hash of the random removal key given once to the submitter.
-- phrase_hash / phrase_salt: keyed hash of an optional throwaway phrase the submitter chose. The phrase itself is never stored.
ALTER TABLE submissions ADD COLUMN key_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN phrase_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN phrase_salt TEXT NOT NULL DEFAULT '';
