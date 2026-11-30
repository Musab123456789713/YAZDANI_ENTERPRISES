-- The remote database already carries a legacy INQUIRIES table (name, phone,
-- email, message, status, source) that predates the admin inbox. SQLite cannot
-- reshape a table in place, so copy its rows into the typed schema and swap the
-- tables. The CREATE below is a no-op when the legacy table exists and gives a
-- fresh database a compatible source table before the copy runs. Property and
-- society labels are denormalized so an inquiry stays readable if the related
-- listing or corridor is renamed or removed later.

CREATE TABLE IF NOT EXISTS INQUIRIES (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER,
  society_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'New',
  source TEXT NOT NULL DEFAULT 'Website',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

DROP TABLE IF EXISTS INQUIRIES_NEXT;

CREATE TABLE INQUIRIES_NEXT (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  property_id INTEGER REFERENCES PROPERTIES(id) ON DELETE SET NULL,
  property_title TEXT NOT NULL DEFAULT '',
  society_id INTEGER REFERENCES SOCIETIES(id) ON DELETE SET NULL,
  society_name TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'website',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Visit Scheduled', 'Closed')),
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO INQUIRIES_NEXT (
  id,
  full_name,
  email,
  phone,
  message,
  property_id,
  property_title,
  society_id,
  society_name,
  source,
  status,
  admin_notes,
  created_at,
  updated_at
)
SELECT
  i.id,
  i.name,
  COALESCE(i.email, ''),
  i.phone,
  COALESCE(i.message, ''),
  CASE WHEN p.id IS NULL THEN NULL ELSE i.property_id END,
  COALESCE(p.title, ''),
  CASE WHEN s.id IS NULL THEN NULL ELSE i.society_id END,
  COALESCE(s.name, p.society_name, ''),
  CASE WHEN i.source = 'Website' THEN 'website' ELSE i.source END,
  CASE
    WHEN i.status IN ('New', 'Contacted', 'Visit Scheduled', 'Closed') THEN i.status
    ELSE 'New'
  END,
  '',
  i.created_at,
  i.created_at
FROM INQUIRIES i
LEFT JOIN PROPERTIES p ON p.id = i.property_id
LEFT JOIN SOCIETIES s ON s.id = i.society_id;

DROP TABLE INQUIRIES;
ALTER TABLE INQUIRIES_NEXT RENAME TO INQUIRIES;

CREATE INDEX IF NOT EXISTS idx_inquiries_status_id
  ON INQUIRIES(status, id DESC);

CREATE INDEX IF NOT EXISTS idx_inquiries_property
  ON INQUIRIES(property_id);

CREATE INDEX IF NOT EXISTS idx_inquiries_society
  ON INQUIRIES(society_id);
