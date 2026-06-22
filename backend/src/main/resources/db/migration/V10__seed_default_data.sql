-- ============================================================
-- V8: Seed initial data for development
-- EcoVision AI — Flyway Migration
-- NOTE: This migration seeds representative data for dev/demo.
--       In production, run only after confirming the environment.
-- ============================================================

-- ─── Additional campuses ──────────────────────────────────────
INSERT INTO campuses (name, code, address, city, country, total_area_sqm, student_count) VALUES
('North Campus',   'NORTH', '456 Innovation Drive',     'Bangalore', 'India', 250000.00, 2500),
('South Campus',   'SOUTH', '789 Research Boulevard',   'Mysore',    'India', 180000.00, 1800),
('East Campus',    'EAST',  '321 Technology Park',      'Pune',      'India', 120000.00,  900),
('West Campus',    'WEST',  '654 Green Valley Road',    'Chennai',   'India',  95000.00,  750);

-- ─── Demo users (password: Demo@123456 for all) ───────────────
-- BCrypt hash strength 12 for: Demo@123456
-- Hash: $2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi

INSERT INTO users (email, password_hash, full_name, role, department, campus_id, is_active, is_email_verified) VALUES
(
    'officer@ecovision.ai',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Priya Sharma',
    'SUSTAINABILITY_OFFICER',
    'Sustainability Office',
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    TRUE, TRUE
),
(
    'faculty@ecovision.ai',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Dr. Rajesh Kumar',
    'FACULTY',
    'Environmental Engineering',
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    TRUE, TRUE
),
(
    'student@ecovision.ai',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Ananya Patel',
    'STUDENT',
    'Computer Science',
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    TRUE, TRUE
),
(
    'north.officer@ecovision.ai',
    '$2a$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Vikram Singh',
    'SUSTAINABILITY_OFFICER',
    'Sustainability Office',
    (SELECT id FROM campuses WHERE code = 'NORTH'),
    TRUE, TRUE
);

-- ─── Sample sustainability metrics — Main Campus (52 weeks) ───
INSERT INTO sustainability_metrics (
    campus_id,
    metric_date,
    energy_kwh,
    water_liters,
    waste_kg,
    carbon_kg_co2e,
    renewable_energy_pct,
    sustainability_score
)
SELECT
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    (CURRENT_DATE - (n * 7 || ' days')::interval)::date,
    -- Energy (seasonal variation: higher in summer)
    (35000 + (5000  * SIN(n * 0.12)) + (random() * 8000))::DECIMAL(12,3),
    -- Water (baseline + noise)
    (850000 + (100000 * COS(n * 0.09)) + (random() * 200000))::DECIMAL(14,3),
    -- Waste (gradual improvement trend)
    (1500 - (n * 1.5) + (random() * 400))::DECIMAL(10,3),
    -- Carbon (correlated with energy)
    (15000 + (3000  * SIN(n * 0.12)) + (random() * 5000))::DECIMAL(12,3),
    -- Renewable energy (growing trend)
    LEAST(100.0, (20 + (n * 0.3) + (random() * 15)))::DECIMAL(5,2),
    -- Sustainability score (improving trend, 50–90 range)
    LEAST(90.0, GREATEST(50.0, (60 + (n * 0.15) + (random() * 10))))::DECIMAL(5,2)
FROM generate_series(0, 51) AS n;

-- ─── Sample sustainability metrics — North Campus (26 weeks) ──
INSERT INTO sustainability_metrics (
    campus_id,
    metric_date,
    energy_kwh,
    water_liters,
    waste_kg,
    carbon_kg_co2e,
    renewable_energy_pct,
    sustainability_score
)
SELECT
    (SELECT id FROM campuses WHERE code = 'NORTH'),
    (CURRENT_DATE - (n * 7 || ' days')::interval)::date,
    (18000 + (random() * 7000))::DECIMAL(12,3),
    (420000 + (random() * 130000))::DECIMAL(14,3),
    (700  + (random() * 350))::DECIMAL(10,3),
    (7500 + (random() * 3000))::DECIMAL(12,3),
    (30  + (random() * 30))::DECIMAL(5,2),
    (58  + (random() * 25))::DECIMAL(5,2)
FROM generate_series(0, 25) AS n;

-- ─── Sample carbon reports (last 6 months for student user) ───
INSERT INTO carbon_reports (
    user_id,
    campus_id,
    electricity_kwh,
    water_liters,
    transport_car_km,
    transport_bus_km,
    paper_kg,
    food_meat_kg,
    food_veg_kg,
    total_carbon_kg,
    electricity_carbon_kg,
    water_carbon_kg,
    transport_carbon_kg,
    food_carbon_kg,
    waste_carbon_kg,
    report_month,
    recommendations,
    ai_insights
) VALUES
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    180.5, 12000, 45.0, 200.0, 1.5, 4.0, 8.0,
    98.7, 42.1, 5.2, 18.9, 22.3, 10.2,
    DATE_TRUNC('month', CURRENT_DATE - INTERVAL '5 months'),
    '[{"category":"transport","tip":"Switch to electric bus for campus commute","impact_kg":12.5},{"category":"food","tip":"Reduce meat consumption by 2 meals/week","impact_kg":8.3}]',
    'Your carbon footprint is 15% below the campus average. Your biggest opportunity is in transportation — consider carpooling or using the campus shuttle service 3 days per week to reduce emissions by another 18 kg CO2e/month.'
),
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    165.2, 11500, 40.0, 220.0, 1.2, 3.5, 9.0,
    91.4, 38.5, 4.9, 17.1, 20.8, 10.1,
    DATE_TRUNC('month', CURRENT_DATE - INTERVAL '4 months'),
    '[{"category":"energy","tip":"Enable power saving mode on your laptop","impact_kg":5.2}]',
    'Great improvement! Your footprint dropped by 7.4% month-over-month. Your dietary shift toward more plant-based meals is making a measurable difference.'
),
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    170.8, 11800, 38.0, 230.0, 1.0, 3.0, 9.5,
    89.2, 39.8, 5.1, 16.3, 18.9, 9.1,
    DATE_TRUNC('month', CURRENT_DATE - INTERVAL '3 months'),
    '[{"category":"water","tip":"Reduce shower time by 2 minutes to save 18L/day","impact_kg":1.8}]',
    'You are in the top 20% of campus sustainability performers this month. Your consistent improvement streak has earned you the Green Champion badge!'
);

-- ─── Sample waste records ──────────────────────────────────────
INSERT INTO waste_records (
    user_id, campus_id,
    plastic_kg, paper_kg, food_kg, e_waste_kg, hazardous_kg, other_kg,
    recycling_impact_score, co2_saved_kg, trees_equivalent,
    ai_classification, disposal_recommendations
) VALUES
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    0.5, 1.2, 2.3, 0.0, 0.0, 0.3,
    72.5, 3.8, 0.17,
    '{"plastic":{"type":"PET","recyclable":true,"contamination_risk":"low"},"paper":{"type":"mixed","recyclable":true},"food":{"composable":true,"biogas_potential":"medium"}}',
    '[{"waste_type":"plastic","action":"Place in blue recycling bin"},{"waste_type":"food","action":"Use campus composting station in Block A"},{"waste_type":"paper","action":"Flatten and place in paper recycling bin"}]'
),
(
    (SELECT id FROM users WHERE email = 'faculty@ecovision.ai'),
    (SELECT id FROM campuses WHERE code = 'MAIN'),
    0.2, 3.5, 1.1, 0.8, 0.0, 0.5,
    81.0, 5.2, 0.24,
    '{"paper":{"type":"office_paper","recyclable":true},"e_waste":{"type":"batteries","hazardous":false,"special_disposal":true}}',
    '[{"waste_type":"e_waste","action":"Drop at e-waste collection point near Admin block — open Mon/Wed/Fri"},{"waste_type":"paper","action":"Shred sensitive documents before placing in recycling"}]'
);

-- ─── Sample notifications ─────────────────────────────────────
INSERT INTO notifications (user_id, type, title, message, action_url) VALUES
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    'REPORT_READY',
    'Your Carbon Report is Ready!',
    'Your carbon footprint report for last month has been generated. You have reduced your footprint by 7.4% — great work!',
    '/dashboard/carbon'
),
(
    (SELECT id FROM users WHERE email = 'student@ecovision.ai'),
    'ALERT',
    'Campus Energy Alert',
    'Main Campus energy consumption exceeded the weekly threshold by 12%. Consider turning off unused lab equipment.',
    '/dashboard/metrics'
),
(
    (SELECT id FROM users WHERE email = 'officer@ecovision.ai'),
    'THRESHOLD_EXCEEDED',
    'Water Consumption Alert — Main Campus',
    'Water usage on Main Campus exceeded the monthly budget by 8.3%. Please review irrigation schedules.',
    '/dashboard/metrics'
),
(
    (SELECT id FROM users WHERE email = 'officer@ecovision.ai'),
    'SYSTEM',
    'New Document Processed',
    'The GRIHA Rating Guidelines 2024 document has been successfully indexed and is available in the AI knowledge base.',
    '/documents'
);

-- ─── Verify seeded counts ──────────────────────────────────────
DO $$
DECLARE
    v_campuses  INTEGER;
    v_users     INTEGER;
    v_metrics   INTEGER;
    v_carbon    INTEGER;
    v_waste     INTEGER;
    v_notifs    INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_campuses  FROM campuses;
    SELECT COUNT(*) INTO v_users     FROM users;
    SELECT COUNT(*) INTO v_metrics   FROM sustainability_metrics;
    SELECT COUNT(*) INTO v_carbon    FROM carbon_reports;
    SELECT COUNT(*) INTO v_waste     FROM waste_records;
    SELECT COUNT(*) INTO v_notifs    FROM notifications;

    RAISE NOTICE '=== EcoVision AI — V8 Seed Summary ===';
    RAISE NOTICE 'Campuses:               %', v_campuses;
    RAISE NOTICE 'Users:                  %', v_users;
    RAISE NOTICE 'Sustainability Metrics: %', v_metrics;
    RAISE NOTICE 'Carbon Reports:         %', v_carbon;
    RAISE NOTICE 'Waste Records:          %', v_waste;
    RAISE NOTICE 'Notifications:          %', v_notifs;
    RAISE NOTICE '=======================================';
END;
$$;
