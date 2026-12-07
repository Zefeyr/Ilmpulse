-- Adds per-step study resources (AI-suggested URLs: YouTube videos,
-- Codecademy, official docs, articles, websites, courses) to checklist
-- tasks as a jsonb array: [{ label, url, type }]. Default null keeps
-- existing plans valid — they simply render without resource links.

ALTER TABLE public.checklist_tasks
  ADD COLUMN IF NOT EXISTS resources jsonb;
