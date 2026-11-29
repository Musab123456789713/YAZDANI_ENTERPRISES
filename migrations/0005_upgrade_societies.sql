-- SOCIETIES began as a generic API table (name, description, address,
-- is_active, sort_order). SQLite cannot reshape a table in place, so rebuild
-- it with the rich fields used by the public corridors section and admin CRUD.
-- Existing rows are preserved and mapped to the new columns. The five launch
-- societies are seeded only when the table is empty.

CREATE TABLE IF NOT EXISTS SOCIETIES (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  address TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

DROP TABLE IF EXISTS SOCIETIES_NEW;

CREATE TABLE SOCIETIES_NEW (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  subtitle TEXT NOT NULL DEFAULT '',
  active_plots_label TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'building',
  overview TEXT NOT NULL DEFAULT '',
  highlights TEXT NOT NULL DEFAULT '[]',
  price_range TEXT NOT NULL DEFAULT '',
  development_status TEXT NOT NULL DEFAULT 'Possession & Leasing Open',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO SOCIETIES_NEW (
  id, name, subtitle, active_plots_label, icon_name, overview, highlights,
  price_range, development_status, display_order, is_active, created_at, updated_at
)
SELECT
  id,
  name,
  COALESCE(
    NULLIF(address, ''),
    CASE name
      WHEN 'Gulshan-e-Room' THEN 'Scheme 33'
      WHEN 'Falcon Complex' THEN 'PAF Malir Cantt'
      WHEN 'Pir Ahmed Zaman' THEN 'Malir & Scheme 33 Belt'
      WHEN 'Sohni Golf View' THEN 'Super Highway Corridor'
      WHEN 'Sachal Sarmast Town' THEN 'Malir District'
      ELSE 'Karachi Growth Corridor'
    END
  ),
  CASE name
    WHEN 'Gulshan-e-Room' THEN '180+ Active Plots'
    WHEN 'Falcon Complex' THEN '95+ Active Plots'
    WHEN 'Pir Ahmed Zaman' THEN '60+ Active Plots'
    WHEN 'Sohni Golf View' THEN '75+ Active Plots'
    WHEN 'Sachal Sarmast Town' THEN '70+ Active Plots'
    ELSE 'Verified Inventory'
  END,
  CASE name
    WHEN 'Gulshan-e-Room' THEN 'apartment'
    WHEN 'Falcon Complex' THEN 'shield'
    WHEN 'Pir Ahmed Zaman' THEN 'building'
    WHEN 'Sohni Golf View' THEN 'compass'
    WHEN 'Sachal Sarmast Town' THEN 'landmark'
    ELSE 'apartment'
  END,
  COALESCE(
    NULLIF(description, ''),
    'Verified residential and commercial plot opportunities in Karachi with direct transfer support.'
  ),
  CASE name
    WHEN 'Gulshan-e-Room'
      THEN '["Scheme 33 main boulevard frontage","Leased and demarcated plots","West-open and park-facing units","Close to Saadi Town and University Road"]'
    WHEN 'Falcon Complex'
      THEN '["PAF Malir Cantt address","Gated and secure residential environment","Wide carpeted roads and utilities","Strong rental demand from cantonment staff"]'
    ELSE '["Verified listings","Direct transfer support","Site visits available"]'
  END,
  CASE name
    WHEN 'Gulshan-e-Room' THEN 'PKR 85 Lac – 3.2 Cr'
    WHEN 'Falcon Complex' THEN 'PKR 1.1 Cr – 4.6 Cr'
    WHEN 'Pir Ahmed Zaman' THEN 'PKR 80 Lac – 2.9 Cr'
    WHEN 'Sohni Golf View' THEN 'PKR 95 Lac – 3.5 Cr'
    WHEN 'Sachal Sarmast Town' THEN 'PKR 72 Lac – 2.6 Cr'
    ELSE 'Price on request'
  END,
  'Possession & Leasing Open',
  COALESCE(sort_order, 0),
  CASE WHEN is_active = 1 THEN 1 ELSE 0 END,
  COALESCE(created_at, datetime('now')),
  COALESCE(updated_at, datetime('now'))
FROM SOCIETIES;

INSERT INTO SOCIETIES_NEW (
  name, subtitle, active_plots_label, icon_name, overview, highlights,
  price_range, development_status, display_order, is_active, created_at, updated_at
)
SELECT
  seeds.name,
  seeds.subtitle,
  seeds.active_plots_label,
  seeds.icon_name,
  seeds.overview,
  seeds.highlights,
  seeds.price_range,
  seeds.development_status,
  seeds.display_order,
  1,
  datetime('now'),
  datetime('now')
FROM (
  SELECT
    1 AS display_order,
    'Gulshan-e-Room' AS name,
    'Scheme 33' AS subtitle,
    '180+ Active Plots' AS active_plots_label,
    'apartment' AS icon_name,
    'A proven Scheme 33 address with steady end-user demand, leased plots, and fast access to University Road, Saadi Town, and the Malir Express corridor. Its established neighbourhood infrastructure makes it a reliable choice for both possession-ready homes and mid-term capital growth.' AS overview,
    '["Scheme 33 main boulevard frontage","Leased and demarcated plots","West-open and park-facing units","Close to Saadi Town and University Road"]' AS highlights,
    'PKR 85 Lac – 3.2 Cr' AS price_range,
    'Possession & Leasing Open' AS development_status

  UNION ALL

  SELECT
    2,
    'Falcon Complex',
    'PAF Malir Cantt',
    '95+ Active Plots',
    'shield',
    'A secure, well-planned cantonment-side community in Malir with wide carpeted roads and strong rental demand from PAF and cantonment staff. Limited resale inventory and a disciplined layout keep Falcon Complex on the shortlist for buyers who value security and liquidity.',
    '["PAF Malir Cantt address","Gated and secure residential environment","Wide carpeted roads and utilities","Strong rental demand from cantonment staff"]',
    'PKR 1.1 Cr – 4.6 Cr',
    'Possession & Leasing Open'

  UNION ALL

  SELECT
    3,
    'Bahria Town Karachi (BTK)',
    'M-9 Super Highway',
    '340+ Active Plots',
    'building',
    'Karachi''s largest master-planned destination, connected to the M-9 Super Highway with gated sectors, wide boulevards, utilities, schools, and commercial belts. BTK offers the widest choice of plot sizes and buyer profiles, from entry-level files to premium corner plots.',
    '["M-9 Super Highway access","Gated sectors with 24/7 security","Schools, parks, and commercial belts","Deep resale market across multiple precincts"]',
    'PKR 1.4 Cr – 7.8 Cr',
    'Possession & File Transfers Open'

  UNION ALL

  SELECT
    4,
    'DHA City Karachi (DCK)',
    'Sector 1–17, M-9 Corridor',
    '210+ Active Plots',
    'landmark',
    'A large-scale DHA-branded development on the M-9 corridor with staged sector handovers and a long-term master plan. Green belts, golf-facing plots, and direct-transfer inventory appeal to buyers seeking premium planned living and patient capital appreciation.',
    '["DHA-branded master plan","Sector 1–17 staged development","Golf-facing and corner inventory","Long-horizon capital appreciation"]',
    'PKR 2.4 Cr – 9.5 Cr',
    'File & Plot Transfers Open'

  UNION ALL

  SELECT
    5,
    'Scheme 33 & Cantt Belts',
    'Saadi Town, ASF & Lawyers',
    '150+ Active Plots',
    'map',
    'A high-liquidity belt covering Saadi Town, ASF Society, Lawyers Society, and adjoining cantonment pockets. Buyers benefit from multiple possession and file options, established utilities, and everyday access to University Road and the growing Malir express network.',
    '["Saadi Town, ASF and Lawyers Society belt","Multiple possession and file options","Close to University Road and Malir Express","High liquidity for mid-budget buyers"]',
    'PKR 75 Lac – 2.8 Cr',
    'Possession & Leasing Open'
) AS seeds
WHERE NOT EXISTS (SELECT 1 FROM SOCIETIES_NEW);

DROP TABLE SOCIETIES;

ALTER TABLE SOCIETIES_NEW RENAME TO SOCIETIES;

CREATE INDEX IF NOT EXISTS idx_societies_active_order
  ON SOCIETIES(is_active, display_order, id);
