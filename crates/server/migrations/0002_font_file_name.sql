-- The name of the file as the owner uploaded it, for display and downloads.
ALTER TABLE fonts ADD COLUMN file_name TEXT NOT NULL DEFAULT '';
