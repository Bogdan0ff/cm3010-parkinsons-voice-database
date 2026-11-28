-- ============================================================================
-- CM3010 Databases Midterm: Parkinson's Disease Database Schema
-- MySQL 8.0.36 Compatible
-- ============================================================================

-- Create database with UTF-8 support
CREATE DATABASE IF NOT EXISTS parkinsons_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE parkinsons_db;

-- Drop tables in reverse dependency order for safe re-running
DROP TABLE IF EXISTS NonlinearMeasure;
DROP TABLE IF EXISTS ShimmerMeasure;
DROP TABLE IF EXISTS JitterMeasure;
DROP TABLE IF EXISTS FrequencyMeasure;
DROP TABLE IF EXISTS Recording;
DROP TABLE IF EXISTS Patient;

-- ============================================================================
-- PATIENT TABLE
-- ============================================================================
-- Stores information about individual study participants.
-- Primary entity in the schema. Each patient may have multiple voice recordings.
-- Status indicates Parkinson's disease diagnosis (1=PD, 0=healthy control).

CREATE TABLE Patient (
    patient_id VARCHAR(10) PRIMARY KEY COMMENT 'Unique patient identifier (e.g., S01, S02)',
    status TINYINT(1) NOT NULL COMMENT 'Parkinson\'s disease status: 1=diagnosed, 0=healthy'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Study participants with Parkinson\'s disease diagnostic status';

-- ============================================================================
-- RECORDING TABLE
-- ============================================================================
-- Stores metadata for individual voice recordings.
-- Each recording is a sustained phonation of the vowel /a/ by one patient.
-- Recording_number indicates the sequence number for that patient.
-- Raw_name preserves the original identifier from the source CSV file.

CREATE TABLE Recording (
    recording_id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique system-generated recording identifier',
    patient_id VARCHAR(10) NOT NULL COMMENT 'References Patient.patient_id',
    recording_number INT NOT NULL COMMENT 'Sequential recording number for this patient',
    raw_name VARCHAR(50) NOT NULL UNIQUE COMMENT 'Original name from CSV (e.g., phon_R01_S01_1)',

    FOREIGN KEY (patient_id) REFERENCES Patient(patient_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Voice recording metadata linked to patients';

-- ============================================================================
-- FREQUENCY MEASURE TABLE
-- ============================================================================
-- Stores fundamental frequency measurements for each recording.
-- One-to-one relationship with Recording: each recording has exactly one set
-- of frequency measures (average, maximum, minimum vocal fundamental frequency).

CREATE TABLE FrequencyMeasure (
    measure_id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique measure record identifier',
    recording_id INT NOT NULL UNIQUE COMMENT 'References Recording.recording_id (1:1 relationship)',
    fo_hz DECIMAL(10,5) NOT NULL COMMENT 'Average fundamental frequency in Hz (MDVP:Fo)',
    fhi_hz DECIMAL(10,5) NOT NULL COMMENT 'Maximum fundamental frequency in Hz (MDVP:Fhi)',
    flo_hz DECIMAL(10,5) NOT NULL COMMENT 'Minimum fundamental frequency in Hz (MDVP:Flo)',

    FOREIGN KEY (recording_id) REFERENCES Recording(recording_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Fundamental frequency measurements per recording';

-- ============================================================================
-- JITTER MEASURE TABLE
-- ============================================================================
-- Stores jitter (frequency variation) measurements for each recording.
-- Jitter quantifies cycle-to-cycle variations in fundamental frequency,
-- indicating vocal instability. Multiple jitter algorithms provide
-- complementary perspectives on frequency perturbation.

CREATE TABLE JitterMeasure (
    measure_id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique measure record identifier',
    recording_id INT NOT NULL UNIQUE COMMENT 'References Recording.recording_id (1:1 relationship)',
    jitter_pct DECIMAL(10,5) NOT NULL COMMENT 'Percentage jitter (MDVP:Jitter(%))',
    jitter_abs DECIMAL(10,7) NOT NULL COMMENT 'Absolute jitter in microseconds (MDVP:Jitter(Abs))',
    rap DECIMAL(10,5) NOT NULL COMMENT 'Relative Average Perturbation (MDVP:RAP)',
    ppq DECIMAL(10,5) NOT NULL COMMENT 'Five-point Period Perturbation Quotient (MDVP:PPQ)',
    ddp DECIMAL(10,5) NOT NULL COMMENT 'Average absolute difference of differences (Jitter:DDP)',

    FOREIGN KEY (recording_id) REFERENCES Recording(recording_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Jitter (frequency variation) measurements per recording';

-- ============================================================================
-- SHIMMER MEASURE TABLE
-- ============================================================================
-- Stores shimmer (amplitude variation) measurements for each recording.
-- Shimmer quantifies cycle-to-cycle variations in amplitude,
-- complementing jitter measurements. Multiple shimmer algorithms and
-- Amplitude Perturbation Quotients (APQ) provide robust characterization
-- of amplitude instability.

CREATE TABLE ShimmerMeasure (
    measure_id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique measure record identifier',
    recording_id INT NOT NULL UNIQUE COMMENT 'References Recording.recording_id (1:1 relationship)',
    shimmer DECIMAL(10,5) NOT NULL COMMENT 'Local shimmer (MDVP:Shimmer)',
    shimmer_db DECIMAL(10,5) NOT NULL COMMENT 'Local shimmer in decibels (MDVP:Shimmer(dB))',
    apq3 DECIMAL(10,5) NOT NULL COMMENT 'Three-point Amplitude Perturbation Quotient (Shimmer:APQ3)',
    apq5 DECIMAL(10,5) NOT NULL COMMENT 'Five-point Amplitude Perturbation Quotient (Shimmer:APQ5)',
    apq DECIMAL(10,5) NOT NULL COMMENT '11-point Amplitude Perturbation Quotient (MDVP:APQ)',
    dda DECIMAL(10,5) NOT NULL COMMENT 'Average absolute difference of differences (Shimmer:DDA)',

    FOREIGN KEY (recording_id) REFERENCES Recording(recording_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Shimmer (amplitude variation) measurements per recording';

-- ============================================================================
-- NONLINEAR MEASURE TABLE
-- ============================================================================
-- Stores nonlinear dynamics and noise measurements for each recording.
-- Includes traditional noise-to-harmonics ratios (NHR, HNR) and advanced
-- nonlinear dynamics features (RPDE, DFA, spread1, spread2, D2, PPE).
-- These measures capture complexity and irregularity in vocal fold vibration
-- patterns that are not detectable by traditional linear measures.

CREATE TABLE NonlinearMeasure (
    measure_id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique measure record identifier',
    recording_id INT NOT NULL UNIQUE COMMENT 'References Recording.recording_id (1:1 relationship)',
    nhr DECIMAL(10,5) NOT NULL COMMENT 'Noise-to-Harmonics Ratio (NHR)',
    hnr DECIMAL(10,5) NOT NULL COMMENT 'Harmonics-to-Noise Ratio (HNR)',
    rpde DECIMAL(10,6) NOT NULL COMMENT 'Recurrence Period Density Entropy (RPDE)',
    dfa DECIMAL(10,6) NOT NULL COMMENT 'Detrended Fluctuation Analysis scaling exponent (DFA)',
    spread1 DECIMAL(10,6) NOT NULL COMMENT 'Nonlinear measure of fundamental frequency variation (spread1)',
    spread2 DECIMAL(10,6) NOT NULL COMMENT 'Nonlinear measure of fundamental frequency variation (spread2)',
    d2 DECIMAL(10,6) NOT NULL COMMENT 'Correlation dimension (D2)',
    ppe DECIMAL(10,6) NOT NULL COMMENT 'Pitch Period Entropy (PPE)',

    FOREIGN KEY (recording_id) REFERENCES Recording(recording_id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Nonlinear dynamics and noise measurements per recording';

-- ============================================================================
-- INDEX OPTIMIZATION (optional but recommended)
-- ============================================================================
-- Additional indexes to speed up common query patterns

-- Index on Patient.status for fast filtering by diagnosis
CREATE INDEX idx_patient_status ON Patient(status);

-- Composite index on Recording for patient-specific queries
CREATE INDEX idx_recording_patient ON Recording(patient_id, recording_number);

-- ============================================================================
-- SCHEMA SUMMARY
-- ============================================================================
-- Tables: 6 (1 Patient, 1 Recording, 4 Measure tables)
-- Expected Row Counts:
--   - Patient: 32 rows
--   - Recording: 195 rows
--   - FrequencyMeasure: 195 rows
--   - JitterMeasure: 195 rows
--   - ShimmerMeasure: 195 rows
--   - NonlinearMeasure: 195 rows
-- Relationships:
--   - Patient (1) --> (M) Recording
--   - Recording (1) --> (1) FrequencyMeasure
--   - Recording (1) --> (1) JitterMeasure
--   - Recording (1) --> (1) ShimmerMeasure
--   - Recording (1) --> (1) NonlinearMeasure
-- Normalisation: All tables in 3NF
-- ============================================================================
