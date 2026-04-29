-- Fix: Allow anonymous read/write access to demands table
-- Run this in Supabase SQL Editor

-- Option A: Disable RLS entirely (simplest for demo/internal tool)
ALTER TABLE demands DISABLE ROW LEVEL SECURITY;

-- Option B: If you want to keep RLS enabled, use these policies instead:
-- ALTER TABLE demands ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow anon select" ON demands FOR SELECT TO anon USING (true);
-- CREATE POLICY "Allow anon insert" ON demands FOR INSERT TO anon WITH CHECK (true);
-- CREATE POLICY "Allow anon update" ON demands FOR UPDATE TO anon USING (true) WITH CHECK (true);
-- CREATE POLICY "Allow anon delete" ON demands FOR DELETE TO anon USING (true);
