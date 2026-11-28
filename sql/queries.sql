-- ============================================================================
-- CM3010 Databases Midterm: SQL Queries
-- Research Questions RQ1-RQ5 + Bonus Queries
-- MySQL 8.0.36 Compatible
-- ============================================================================

USE parkinsons_db;

-- ============================================================================
-- RQ1: Mean and standard deviation of fundamental frequency (MDVP:Fo)
--      for patients with Parkinson's vs healthy controls
-- ============================================================================
-- Research Question: What are the average fundamental frequency (MDVP:Fo)
-- values for patients with vs without Parkinson's?
--
-- Expected Output: Two rows (status=0 for healthy, status=1 for Parkinson's)
-- with average and standard deviation of fundamental frequency
--
-- Clinical Context: Parkinson's disease may affect vocal cord function,
-- potentially altering fundamental frequency patterns

SELECT
    p.status,
    CASE
        WHEN p.status = 0 THEN 'Healthy Control'
        WHEN p.status = 1 THEN 'Parkinson\'s Disease'
    END AS diagnosis,
    COUNT(DISTINCT p.patient_id) AS patient_count,
    COUNT(r.recording_id) AS recording_count,
    ROUND(AVG(f.fo_hz), 2) AS avg_fo_hz,
    ROUND(STDDEV(f.fo_hz), 2) AS stddev_fo_hz,
    ROUND(MIN(f.fo_hz), 2) AS min_fo_hz,
    ROUND(MAX(f.fo_hz), 2) AS max_fo_hz
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN FrequencyMeasure f ON r.recording_id = f.recording_id
GROUP BY p.status
ORDER BY p.status;


-- ============================================================================
-- RQ2: Patients with the most voice recordings, and their average shimmer values
-- ============================================================================
-- Research Question: Which patients have the most recordings, and how do their
-- shimmer values vary across recordings?
--
-- Expected Output: Patient list ordered by recording count (descending) with
-- average shimmer statistics
--
-- Clinical Context: Patients with more recordings may show different patterns
-- of amplitude variability, either due to disease progression or measurement artifacts

SELECT
    p.patient_id,
    CASE
        WHEN p.status = 0 THEN 'Healthy'
        WHEN p.status = 1 THEN 'Parkinson\'s'
    END AS diagnosis,
    COUNT(r.recording_id) AS recording_count,
    ROUND(AVG(s.shimmer), 5) AS avg_shimmer,
    ROUND(STDDEV(s.shimmer), 5) AS stddev_shimmer,
    ROUND(MIN(s.shimmer), 5) AS min_shimmer,
    ROUND(MAX(s.shimmer), 5) AS max_shimmer
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
GROUP BY p.patient_id, p.status
ORDER BY recording_count DESC, p.patient_id
LIMIT 10;


-- ============================================================================
-- RQ3: Distribution of HNR (Harmonics-to-Noise Ratio) scores
--      grouped by Parkinson's status
-- ============================================================================
-- Research Question: What is the distribution of HNR scores across all patients
-- grouped by Parkinson's status?
--
-- Expected Output: MIN, MAX, AVG, STDDEV of HNR grouped by status
--
-- Clinical Context: HNR quantifies vocal breathiness and is a key indicator
-- of voice quality. Lower HNR suggests more noise relative to harmonic content,
-- which may be characteristic of Parkinson's-related vocal dysfunction

SELECT
    p.status,
    CASE
        WHEN p.status = 0 THEN 'Healthy Control'
        WHEN p.status = 1 THEN 'Parkinson\'s Disease'
    END AS diagnosis,
    COUNT(r.recording_id) AS recording_count,
    ROUND(AVG(n.hnr), 3) AS avg_hnr,
    ROUND(STDDEV(n.hnr), 3) AS stddev_hnr,
    ROUND(MIN(n.hnr), 3) AS min_hnr,
    ROUND(MAX(n.hnr), 3) AS max_hnr,
    ROUND(VARIANCE(n.hnr), 3) AS variance_hnr
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
GROUP BY p.status
ORDER BY p.status;


-- ============================================================================
-- RQ4: Recordings with PPE values above the dataset mean,
--      showing Parkinson's proportion
-- ============================================================================
-- Research Question: Which recordings have the highest PPE (Pitch Period Entropy)
-- values, and are they associated with Parkinson's?
--
-- Expected Output: Count of recordings above mean PPE, proportion with status=1
--
-- Clinical Context: PPE is a nonlinear measure of vocal irregularity.
-- Higher PPE suggests greater pitch period variability, which may discriminate
-- between Parkinson's patients and healthy controls

-- First, compute the mean PPE across all recordings
WITH ppe_stats AS (
    SELECT
        AVG(ppe) AS mean_ppe,
        STDDEV(ppe) AS stddev_ppe
    FROM NonlinearMeasure
),
above_mean_recordings AS (
    SELECT
        r.recording_id,
        r.raw_name,
        p.patient_id,
        p.status,
        n.ppe
    FROM Recording r
    JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
    JOIN Patient p ON r.patient_id = p.patient_id
    CROSS JOIN ppe_stats
    WHERE n.ppe > ppe_stats.mean_ppe
)
SELECT
    (SELECT ROUND(mean_ppe, 6) FROM ppe_stats) AS dataset_mean_ppe,
    COUNT(*) AS recordings_above_mean,
    SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) AS parkinsons_count,
    SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) AS healthy_count,
    ROUND(100.0 * SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) / COUNT(*), 2) AS parkinsons_percentage
FROM above_mean_recordings;

-- Detailed view: Top 10 recordings with highest PPE
SELECT
    r.raw_name,
    p.patient_id,
    CASE
        WHEN p.status = 0 THEN 'Healthy'
        WHEN p.status = 1 THEN 'Parkinson\'s'
    END AS diagnosis,
    ROUND(n.ppe, 6) AS ppe_value,
    ROUND(n.rpde, 6) AS rpde_value,
    ROUND(n.dfa, 6) AS dfa_value
FROM Recording r
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
JOIN Patient p ON r.patient_id = p.patient_id
ORDER BY n.ppe DESC
LIMIT 10;


-- ============================================================================
-- RQ5: Average jitter and shimmer by Parkinson's status
--      across all recordings
-- ============================================================================
-- Research Question: How do jitter and shimmer co-vary across recordings
-- for individual patients?
--
-- Expected Output: Two rows with multiple average columns for jitter and shimmer
--
-- Clinical Context: Jitter and shimmer measure complementary aspects of vocal
-- instability (frequency vs amplitude). Examining their co-variation reveals
-- whether Parkinson's affects both dimensions similarly

SELECT
    p.status,
    CASE
        WHEN p.status = 0 THEN 'Healthy Control'
        WHEN p.status = 1 THEN 'Parkinson\'s Disease'
    END AS diagnosis,
    COUNT(DISTINCT p.patient_id) AS patient_count,
    COUNT(r.recording_id) AS recording_count,
    -- Jitter measures
    ROUND(AVG(j.jitter_pct), 5) AS avg_jitter_pct,
    ROUND(STDDEV(j.jitter_pct), 5) AS stddev_jitter_pct,
    ROUND(AVG(j.rap), 5) AS avg_rap,
    ROUND(AVG(j.ppq), 5) AS avg_ppq,
    -- Shimmer measures
    ROUND(AVG(s.shimmer), 5) AS avg_shimmer,
    ROUND(STDDEV(s.shimmer), 5) AS stddev_shimmer,
    ROUND(AVG(s.apq), 5) AS avg_apq,
    -- Ratio of jitter to shimmer (exploratory)
    ROUND(AVG(j.jitter_pct) / AVG(s.shimmer), 3) AS jitter_shimmer_ratio
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN JitterMeasure j ON r.recording_id = j.recording_id
JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
GROUP BY p.status
ORDER BY p.status;


-- ============================================================================
-- BONUS QUERY 1: GROUP BY with HAVING clause
-- ============================================================================
-- Find patients who have high variability in their fundamental frequency
-- across recordings (STDDEV > 10 Hz), indicating inconsistent vocal patterns
--
-- Demonstrates: GROUP BY, HAVING, aggregate functions, multi-table JOIN

SELECT
    p.patient_id,
    CASE
        WHEN p.status = 0 THEN 'Healthy'
        WHEN p.status = 1 THEN 'Parkinson\'s'
    END AS diagnosis,
    COUNT(r.recording_id) AS recording_count,
    ROUND(AVG(f.fo_hz), 2) AS avg_fo_hz,
    ROUND(STDDEV(f.fo_hz), 2) AS stddev_fo_hz,
    ROUND(MIN(f.fo_hz), 2) AS min_fo_hz,
    ROUND(MAX(f.fo_hz), 2) AS max_fo_hz,
    ROUND(MAX(f.fo_hz) - MIN(f.fo_hz), 2) AS fo_range_hz
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN FrequencyMeasure f ON r.recording_id = f.recording_id
GROUP BY p.patient_id, p.status
HAVING STDDEV(f.fo_hz) > 10 AND COUNT(r.recording_id) >= 3
ORDER BY stddev_fo_hz DESC;


-- ============================================================================
-- BONUS QUERY 2: Window Function - Running Average
-- ============================================================================
-- Calculate running average of HNR for each patient across their recordings
-- (ordered by recording_number)
--
-- Demonstrates: Window functions (MySQL 8.0), partitioning, ordering
--
-- Clinical Context: Running averages can reveal trends within a patient's
-- recordings, potentially indicating disease progression or adaptation

SELECT
    p.patient_id,
    CASE
        WHEN p.status = 0 THEN 'Healthy'
        WHEN p.status = 1 THEN 'Parkinson\'s'
    END AS diagnosis,
    r.recording_number,
    r.raw_name,
    ROUND(n.hnr, 3) AS hnr,
    ROUND(AVG(n.hnr) OVER (
        PARTITION BY p.patient_id
        ORDER BY r.recording_number
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ), 3) AS running_avg_hnr,
    ROUND(n.hnr - AVG(n.hnr) OVER (PARTITION BY p.patient_id), 3) AS deviation_from_patient_mean
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
WHERE p.patient_id IN ('S01', 'S02', 'S07', 'S16')  -- Sample patients
ORDER BY p.patient_id, r.recording_number;


-- ============================================================================
-- BONUS QUERY 3: Complex Subquery - Identifying Outlier Recordings
-- ============================================================================
-- Identify recordings where BOTH jitter and shimmer are in the top quartile
-- (indicating high vocal instability on both frequency and amplitude dimensions)
--
-- Demonstrates: Subqueries, PERCENTILE calculation, complex WHERE conditions

WITH jitter_quartiles AS (
    SELECT
        PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY jitter_pct) AS jitter_q3
    FROM JitterMeasure
),
shimmer_quartiles AS (
    SELECT
        PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY shimmer) AS shimmer_q3
    FROM ShimmerMeasure
)
SELECT
    r.raw_name,
    p.patient_id,
    CASE
        WHEN p.status = 0 THEN 'Healthy'
        WHEN p.status = 1 THEN 'Parkinson\'s'
    END AS diagnosis,
    ROUND(j.jitter_pct, 5) AS jitter_pct,
    ROUND(s.shimmer, 5) AS shimmer,
    ROUND(n.hnr, 3) AS hnr,
    ROUND(n.ppe, 6) AS ppe
FROM Recording r
JOIN Patient p ON r.patient_id = p.patient_id
JOIN JitterMeasure j ON r.recording_id = j.recording_id
JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
CROSS JOIN jitter_quartiles
CROSS JOIN shimmer_quartiles
WHERE j.jitter_pct >= jitter_quartiles.jitter_q3
  AND s.shimmer >= shimmer_quartiles.shimmer_q3
ORDER BY p.status, j.jitter_pct DESC;


-- ============================================================================
-- BONUS QUERY 4: Correlation Analysis (Simplified)
-- ============================================================================
-- Examine correlation between different nonlinear measures for Parkinson's patients
-- Uses a simplified correlation approach via aggregated statistics
--
-- Demonstrates: Complex JOIN, calculated fields, analytical SQL

SELECT
    'RPDE vs DFA' AS comparison,
    ROUND(AVG(n.rpde), 6) AS avg_rpde,
    ROUND(AVG(n.dfa), 6) AS avg_dfa,
    ROUND(STDDEV(n.rpde), 6) AS stddev_rpde,
    ROUND(STDDEV(n.dfa), 6) AS stddev_dfa,
    -- Covariance approximation
    ROUND(
        AVG((n.rpde - (SELECT AVG(rpde) FROM NonlinearMeasure)) *
            (n.dfa - (SELECT AVG(dfa) FROM NonlinearMeasure)))
    , 8) AS covariance_estimate
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
WHERE p.status = 1  -- Parkinson's patients only

UNION ALL

SELECT
    'PPE vs HNR' AS comparison,
    ROUND(AVG(n.ppe), 6) AS avg_ppe,
    ROUND(AVG(n.hnr), 6) AS avg_hnr,
    ROUND(STDDEV(n.ppe), 6) AS stddev_ppe,
    ROUND(STDDEV(n.hnr), 6) AS stddev_hnr,
    ROUND(
        AVG((n.ppe - (SELECT AVG(ppe) FROM NonlinearMeasure WHERE recording_id IN (SELECT recording_id FROM Recording WHERE patient_id IN (SELECT patient_id FROM Patient WHERE status = 1)))) *
            (n.hnr - (SELECT AVG(hnr) FROM NonlinearMeasure WHERE recording_id IN (SELECT recording_id FROM Recording WHERE patient_id IN (SELECT patient_id FROM Patient WHERE status = 1)))))
    , 8) AS covariance_estimate
FROM Patient p
JOIN Recording r ON p.patient_id = r.patient_id
JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
WHERE p.status = 1;


-- ============================================================================
-- UTILITY QUERY: Full Data Summary
-- ============================================================================
-- Comprehensive summary statistics across all measures for report

SELECT
    'Dataset Overview' AS metric,
    COUNT(DISTINCT p.patient_id) AS total_patients,
    SUM(CASE WHEN p.status = 1 THEN 1 ELSE 0 END) AS parkinsons_patients,
    SUM(CASE WHEN p.status = 0 THEN 1 ELSE 0 END) AS healthy_patients,
    COUNT(r.recording_id) AS total_recordings,
    ROUND(COUNT(r.recording_id) / COUNT(DISTINCT p.patient_id), 1) AS avg_recordings_per_patient
FROM Patient p
LEFT JOIN Recording r ON p.patient_id = r.patient_id;

-- ============================================================================
-- END OF QUERIES
-- ============================================================================
