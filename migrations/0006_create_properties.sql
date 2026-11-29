-- The remote database had an incompatible legacy PROPERTIES table (slug,
-- category, size_value, image_urls) with zero rows. SQLite cannot reshape an
-- existing table, so rebuild it with the typed listing schema used by both the
-- Worker API and the public/admin clients. Seed launch inventory only when the
-- rebuilt table is empty; static listing images are placeholders until an
-- admin uploads Cloudinary assets.

DROP TABLE IF EXISTS PROPERTIES_NEW;

CREATE TABLE PROPERTIES_NEW (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  society_id INTEGER REFERENCES SOCIETIES(id) ON DELETE SET NULL,
  society_name TEXT NOT NULL,
  corridor TEXT NOT NULL DEFAULT '',
  property_type TEXT NOT NULL CHECK (property_type IN ('Residential Plot', 'Commercial Plot', 'Plot File', 'Farmhouse')),
  plot_size TEXT NOT NULL DEFAULT '',
  price_display TEXT NOT NULL,
  price_pkr INTEGER NOT NULL CHECK (price_pkr >= 0),
  demand_unit TEXT NOT NULL DEFAULT 'Cr' CHECK (demand_unit IN ('Lac', 'Cr')),
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Reserved', 'Sold')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  location_details TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  features TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL DEFAULT '',
  cloudinary_public_id TEXT NOT NULL DEFAULT '',
  gallery_urls TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

DROP TABLE IF EXISTS PROPERTIES;

ALTER TABLE PROPERTIES_NEW RENAME TO PROPERTIES;

WITH seeds (
  title, society_name, corridor, property_type, plot_size,
  price_display, price_pkr, demand_unit, status, is_verified,
  is_featured, location_details, description, features, image_url
) AS (
  VALUES
    (
      'Prime Residential Plot (Sector B)',
      'Falcon Complex',
      'PAF Malir Cantt',
      'Residential Plot',
      '500 Sq. Yds',
      'PKR 4.85 Cr',
      48500000,
      'Cr',
      'Available',
      1,
      1,
      'Sector B, 40 ft road, ready possession',
      'Leased and demarcated 500 square yard plot on a wide internal road with immediate possession and strong cantonment-side resale demand.',
      '["40 ft Road","Leased","Ready Possession"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAbqUm1ODvq6VpRFu4SDUi7Vjw9haRg-okmZc_5Ix3CXU_ZhmNWrV0C8Aub068GzbdH_8G-GSGKdzbV_j-sNNNSdIQ-chON3snhvCQ9ssyBGXnngcp8HZCrQjkkNH53H8y-Et83jy1vYKTguzrsdXd13CLv7XltW1VXgnF_Z9d_4UL7kcL1w_tILOnT0ulC9IX71aLXZ0frvpy_990z4rPpzAd1KAq90KUR1e-acepi'
    ),
    (
      'West Open Park-Facing Plot',
      'Gulshan-e-Room',
      'Scheme 33',
      'Residential Plot',
      '250 Sq. Yds',
      'PKR 1.95 Cr',
      19500000,
      'Cr',
      'Available',
      1,
      1,
      'Near mosque and park, west open',
      'Park-facing west-open plot in the established Gulshan-e-Room pocket with leased titles, everyday utilities, and quick access to University Road.',
      '["West Open","Park Facing","Corner"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAe4FLnutDn1_TC9SG2LnGaUnP900oxfq3pfn6npdCLi1jGFDyf9ldT4mk-lxgLwWY0McxpgztpzpjjwVUYh8Y_W7iVeFl-QbwJkgcK8mPmfrF0PFW9YBqLsK5Iwu6g1mYUra_GSwEyYYm7vEIqmYuZPiV7YUWeYByP0Z9zHXEPQiUjXhfxHIxAzLMXYHWWI_u5hrMboylfka2jnlYupmOwACPiSJWKRdcvlT8lbKOC'
    ),
    (
      'Jinnah Avenue Commercial Boulevard',
      'Bahria Town Karachi (BTK)',
      'M-9 Super Highway',
      'Commercial Plot',
      '200 Sq. Yds',
      'PKR 6.20 Cr',
      62000000,
      'Cr',
      'Available',
      1,
      1,
      'Jinnah Avenue, G+8 approved belt',
      'Commercial boulevard plot approved for G+8 construction with immediate rental potential in one of BTK’s busiest high-street corridors.',
      '["Commercial Belt","G+8 Approved","Main Boulevard"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD7fKXXgKIDtjS14HX5J2y0Q9Rj-b_3ZEZ1-98UZ73613TiG-iWBI-HNm4MXXGzjLso-47jtpHTVCHAdNASxYBhSkpyyoge-fG-rAheWzlqhEjD3GbRy9hKKMqtdO1vH3Gd9DQt82csROk54suJait1mCBEYUThJj0w_lCNwFzbp41LZ-7hfkMnOULicc9eZ9ZjkZrHMMob2IuoInubykrVVQ4MdCY5S7DjH95WRayU'
    ),
    (
      'Executive Estate Golf Facing Plot',
      'DHA City Karachi (DCK)',
      'Sector 1–17, M-9 Corridor',
      'Residential Plot',
      '1000 Sq. Yds',
      'PKR 8.50 Cr',
      85000000,
      'Cr',
      'Reserved',
      1,
      0,
      'Sector 3 green belt, golf facing',
      'Premium golf-facing residential plot in Sector 3 with direct-transfer paperwork and a long-term master-planned outlook.',
      '["Golf Facing","Direct Transfer","Green Belt"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDhBewSXFKqoM1t3UaQRhEvupnhRxCKCR0X5YPEaxzgggy_P-Mbb3H4pnt6fhgyN_85om7J2W280qyIkerVZnYhLH5CtQWSt02l8d3WnEbVO_73M55rEF13fBNlnMLnThyPgYRKI3BKjBGMdPu0VT9_ZzMYi41U36sphGfAUQ3GRWhWJ3K7pfd7DfqJ_pqZQN0ol3K7FbnBGJ6NvCCTWfaAZbWgmyTC0M_8VjQ2uBOS'
    ),
    (
      'Compact Corner Plot Scheme 33',
      'Gulshan-e-Room',
      'Scheme 33',
      'Residential Plot',
      '120 Sq. Yds',
      'PKR 92 Lac',
      9200000,
      'Lac',
      'Available',
      1,
      0,
      'Corner plot near Saadi Town',
      'An entry-level leased corner plot near Saadi Town, ideal for a compact home with park access and strong rental liquidity.',
      '["Corner","Park Facing","Leased"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAe4FLnutDn1_TC9SG2LnGaUnP900oxfq3pfn6npdCLi1jGFDyf9ldT4mk-lxgLwWY0McxpgztpzpjjwVUYh8Y_W7iVeFl-QbwJkgcK8mPmfrF0PFW9YBqLsK5Iwu6g1mYUra_GSwEyYYm7vEIqmYuZPiV7YUWeYByP0Z9zHXEPQiUjXhfxHIxAzLMXYHWWI_u5hrMboylfka2jnlYupmOwACPiSJWKRdcvlT8lbKOC'
    ),
    (
      'Malir Cantt Family Plot',
      'Falcon Complex',
      'PAF Malir Cantt',
      'Residential Plot',
      '300 Sq. Yds',
      'PKR 2.40 Cr',
      24000000,
      'Cr',
      'Available',
      0,
      0,
      'Internal corner, wide carpeted road',
      'A well-located family plot on a corner with wide carpeted roads, gated surroundings, and steady demand from cantonment staff.',
      '["Corner","Wide Road","Gated"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAbqUm1ODvq6VpRFu4SDUi7Vjw9haRg-okmZc_5Ix3CXU_ZhmNWrV0C8Aub068GzbdH_8G-GSGKdzbV_j-sNNNSdIQ-chON3snhvCQ9ssyBGXnngcp8HZCrQjkkNH53H8y-Et83jy1vYKTguzrsdXd13CLv7XltW1VXgnF_Z9d_4UL7kcL1w_tILOnT0ulC9IX71aLXZ0frvpy_990z4rPpzAd1KAq90KUR1e-acepi'
    ),
    (
      'Precinct 12 Corner Plot',
      'Bahria Town Karachi (BTK)',
      'M-9 Super Highway',
      'Residential Plot',
      '250 Sq. Yds',
      'PKR 3.75 Cr',
      37500000,
      'Cr',
      'Available',
      1,
      0,
      'Precinct 12, corner near park',
      'A corner plot beside a neighbourhood park with utilities, security, and established resale activity in Precinct 12.',
      '["Corner","Park Facing","Utilities"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD7fKXXgKIDtjS14HX5J2y0Q9Rj-b_3ZEZ1-98UZ73613TiG-iWBI-HNm4MXXGzjLso-47jtpHTVCHAdNASxYBhSkpyyoge-fG-rAheWzlqhEjD3GbRy9hKKMqtdO1vH3Gd9DQt82csROk54suJait1mCBEYUThJj0w_lCNwFzbp41LZ-7hfkMnOULicc9eZ9ZjkZrHMMob2IuoInubykrVVQ4MdCY5S7DjH95WRayU'
    ),
    (
      'University Road Investment Plot',
      'Scheme 33 & Cantt Belts',
      'Saadi Town, ASF & Lawyers',
      'Residential Plot',
      '160 Sq. Yds',
      'PKR 88 Lac',
      8800000,
      'Lac',
      'Available',
      1,
      0,
      'Near University Road and Malir Express',
      'A compact mid-budget plot in the Saadi Town and Lawyers Society belt with everyday amenities and strong end-user demand.',
      '["Park Facing","Near University Road","Leased"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAe4FLnutDn1_TC9SG2LnGaUnP900oxfq3pfn6npdCLi1jGFDyf9ldT4mk-lxgLwWY0McxpgztpzpjjwVUYh8Y_W7iVeFl-QbwJkgcK8mPmfrF0PFW9YBqLsK5Iwu6g1mYUra_GSwEyYYm7vEIqmYuZPiV7YUWeYByP0Z9zHXEPQiUjXhfxHIxAzLMXYHWWI_u5hrMboylfka2jnlYupmOwACPiSJWKRdcvlT8lbKOC'
    ),
    (
      'Sector 7 Transferable File',
      'DHA City Karachi (DCK)',
      'Sector 1–17, M-9 Corridor',
      'Plot File',
      '400 Sq. Yds',
      'PKR 3.10 Cr',
      31000000,
      'Cr',
      'Reserved',
      0,
      0,
      'Sector 7 allocation, direct transfer',
      'Transferable plot file in Sector 7 with staged development progress and a clean direct-transfer process.',
      '["Direct Transfer","Staged Development"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDhBewSXFKqoM1t3UaQRhEvupnhRxCKCR0X5YPEaxzgggy_P-Mbb3H4pnt6fhgyN_85om7J2W280qyIkerVZnYhLH5CtQWSt02l8d3WnEbVO_73M55rEF13fBNlnMLnThyPgYRKI3BKjBGMdPu0VT9_ZzMYi41U36sphGfAUQ3GRWhWJ3K7pfd7DfqJ_pqZQN0ol3K7FbnBGJ6NvCCTWfaAZbWgmyTC0M_8VjQ2uBOS'
    ),
    (
      'Premium Farmhouse Parcel',
      'Bahria Town Karachi (BTK)',
      'M-9 Super Highway',
      'Farmhouse',
      '1000 Sq. Yds',
      'PKR 5.60 Cr',
      56000000,
      'Cr',
      'Available',
      1,
      1,
      'Farmhouse belt, boulevard access',
      'A premium farmhouse parcel with boulevard access, utility connections, and a peaceful setting inside a gated master-planned community.',
      '["Farmhouse Belt","Boulevard Access","Utilities"]',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD7fKXXgKIDtjS14HX5J2y0Q9Rj-b_3ZEZ1-98UZ73613TiG-iWBI-HNm4MXXGzjLso-47jtpHTVCHAdNASxYBhSkpyyoge-fG-rAheWzlqhEjD3GbRy9hKKMqtdO1vH3Gd9DQt82csROk54suJait1mCBEYUThJj0w_lCNwFzbp41LZ-7hfkMnOULicc9eZ9ZjkZrHMMob2IuoInubykrVVQ4MdCY5S7DjH95WRayU'
    )
)
INSERT INTO PROPERTIES (
  title, society_id, society_name, corridor, property_type, plot_size,
  price_display, price_pkr, demand_unit, status, is_verified, is_featured,
  location_details, description, features, image_url, cloudinary_public_id,
  gallery_urls, created_at, updated_at
)
SELECT
  seeds.title,
  (SELECT id FROM SOCIETIES WHERE name = seeds.society_name AND is_active = 1 LIMIT 1),
  seeds.society_name,
  seeds.corridor,
  seeds.property_type,
  seeds.plot_size,
  seeds.price_display,
  seeds.price_pkr,
  seeds.demand_unit,
  seeds.status,
  seeds.is_verified,
  seeds.is_featured,
  seeds.location_details,
  seeds.description,
  seeds.features,
  seeds.image_url,
  '',
  '[]',
  datetime('now'),
  datetime('now')
FROM seeds
WHERE NOT EXISTS (SELECT 1 FROM PROPERTIES);

CREATE INDEX IF NOT EXISTS idx_properties_featured_id
  ON PROPERTIES(is_featured DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_properties_society
  ON PROPERTIES(society_id);

CREATE INDEX IF NOT EXISTS idx_properties_type
  ON PROPERTIES(property_type);

CREATE INDEX IF NOT EXISTS idx_properties_status
  ON PROPERTIES(status);
