-- Read-only verification for risk snapshots schema
-- 1) Confirm table exists
SELECT to_regclass('public.client_risk_snapshots') AS table_exists;

-- 2) Confirm expected indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'client_risk_snapshots'
  AND indexname IN ('IDX_risk_client', 'IDX_risk_calculatedAt');

-- 3) Confirm FK to clients(id)
SELECT tc.constraint_name,
       kcu.column_name,
       ccu.table_name AS foreign_table,
       ccu.column_name AS foreign_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name = 'client_risk_snapshots';
