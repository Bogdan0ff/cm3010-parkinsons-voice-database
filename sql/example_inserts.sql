-- ============================================================================
-- CM3010 Databases Midterm: Example Instance Data
-- Sample INSERT statements for the first 5 recordings (patient S01)
-- ============================================================================

USE parkinsons_db;

-- ============================================================================
-- PATIENT INSERTS
-- ============================================================================
-- Insert patient S01 (Parkinson's disease, status=1)
-- This patient has multiple recordings, but the patient record is inserted only once

INSERT INTO Patient (patient_id, status)
VALUES ('S01', 1);

-- ============================================================================
-- RECORDING INSERTS
-- ============================================================================
-- Insert 5 recordings for patient S01
-- Each recording has a unique recording_id (auto-generated) and raw_name

INSERT INTO Recording (patient_id, recording_number, raw_name)
VALUES
    ('S01', 1, 'phon_R01_S01_1'),
    ('S01', 2, 'phon_R01_S01_2'),
    ('S01', 3, 'phon_R01_S01_3'),
    ('S01', 4, 'phon_R01_S01_4'),
    ('S01', 5, 'phon_R01_S01_5');

-- Note: After these inserts, recording_id values will be auto-generated.
-- For demonstration purposes, we assume recording_ids 1-5 for these examples.

-- ============================================================================
-- FREQUENCY MEASURE INSERTS
-- ============================================================================
-- Insert fundamental frequency measurements for each recording
-- Columns: fo_hz (average), fhi_hz (maximum), flo_hz (minimum)

INSERT INTO FrequencyMeasure (recording_id, fo_hz, fhi_hz, flo_hz)
VALUES
    (1, 119.99200, 157.30200, 74.99700),
    (2, 122.40000, 148.65000, 113.81900),
    (3, 116.68200, 131.11100, 111.55500),
    (4, 116.67600, 137.87100, 111.36600),
    (5, 116.01400, 141.78100, 110.65500);

-- ============================================================================
-- JITTER MEASURE INSERTS
-- ============================================================================
-- Insert jitter (frequency variation) measurements
-- Columns: jitter_pct, jitter_abs, rap, ppq, ddp

INSERT INTO JitterMeasure (recording_id, jitter_pct, jitter_abs, rap, ppq, ddp)
VALUES
    (1, 0.00784, 0.00007, 0.00370, 0.00554, 0.01109),
    (2, 0.00968, 0.00008, 0.00465, 0.00696, 0.01394),
    (3, 0.01050, 0.00009, 0.00544, 0.00781, 0.01633),
    (4, 0.00997, 0.00009, 0.00502, 0.00698, 0.01505),
    (5, 0.01284, 0.00011, 0.00655, 0.00908, 0.01966);

-- ============================================================================
-- SHIMMER MEASURE INSERTS
-- ============================================================================
-- Insert shimmer (amplitude variation) measurements
-- Columns: shimmer, shimmer_db, apq3, apq5, apq, dda

INSERT INTO ShimmerMeasure (recording_id, shimmer, shimmer_db, apq3, apq5, apq, dda)
VALUES
    (1, 0.04374, 0.42600, 0.02182, 0.03130, 0.02971, 0.06545),
    (2, 0.06134, 0.62600, 0.03134, 0.04518, 0.04368, 0.09403),
    (3, 0.05233, 0.48200, 0.02757, 0.03858, 0.03590, 0.08270),
    (4, 0.05492, 0.51700, 0.02924, 0.04005, 0.03772, 0.08771),
    (5, 0.06425, 0.58400, 0.03490, 0.04825, 0.04465, 0.10470);

-- ============================================================================
-- NONLINEAR MEASURE INSERTS
-- ============================================================================
-- Insert nonlinear dynamics and noise measurements
-- Columns: nhr, hnr, rpde, dfa, spread1, spread2, d2, ppe

INSERT INTO NonlinearMeasure (recording_id, nhr, hnr, rpde, dfa, spread1, spread2, d2, ppe)
VALUES
    (1, 0.02211, 21.03300, 0.414783, 0.815285, -4.813031, 0.266482, 2.301442, 0.284654),
    (2, 0.01929, 19.08500, 0.458359, 0.819521, -4.075192, 0.335590, 2.486855, 0.368674),
    (3, 0.01309, 20.65100, 0.429895, 0.825288, -4.443179, 0.311173, 2.342259, 0.332634),
    (4, 0.01353, 20.64400, 0.434969, 0.819235, -4.117501, 0.334147, 2.405554, 0.368975),
    (5, 0.01767, 19.64900, 0.417356, 0.823484, -3.747787, 0.234513, 2.332180, 0.410335);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify patient count
SELECT COUNT(*) AS patient_count FROM Patient;
-- Expected: 1

-- Verify recording count for patient S01
SELECT COUNT(*) AS recording_count
FROM Recording
WHERE patient_id = 'S01';
-- Expected: 5

-- Verify complete data for first recording
SELECT
    p.patient_id,
    p.status,
    r.raw_name,
    f.fo_hz,
    j.jitter_pct,
    s.shimmer,
    n.hnr
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN FrequencyMeasure f ON r.recording_id = f.recording_id
JOIN JitterMeasure j ON r.recording_id = j.recording_id
JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
WHERE r.raw_name = 'phon_R01_S01_1';
-- Expected: 1 row with all measures for first recording

-- ============================================================================
-- NOTES
-- ============================================================================
-- 1. These INSERT statements demonstrate the correct FK-dependency order:
--    Patient first, then Recording, then all measure tables
--
-- 2. The recording_id values (1-5) are for illustration only. In practice,
--    AUTO_INCREMENT will assign these automatically
--
-- 3. To load the full dataset (195 recordings, 32 patients), use the
--    load_data.py Python script
--
-- 4. Data source: parkinsons.data (UCI ML Repository / Kaggle)
--    Original publication: Little et al. (2007), BioMedical Engineering OnLine
-- ============================================================================
