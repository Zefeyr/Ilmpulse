-- Adds completion timestamps to checklist_tasks, enabling real weekly
-- completion stats and day-streak calculations. Backfills existing checked
-- tasks so stats work immediately after applying.

ALTER TABLE public.checklist_tasks
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

UPDATE public.checklist_tasks
SET completed_at = now()
WHERE is_completed AND completed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_checklist_tasks_user_completed_at
  ON public.checklist_tasks (user_id, completed_at);
