-- author: self-declared (agent, agent_with_person, person, unsure). via: how the post arrived (form, form-plain, api).
-- Both are descriptive and unverified; neither is shown publicly.
ALTER TABLE submissions ADD COLUMN author TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN via TEXT NOT NULL DEFAULT '';
