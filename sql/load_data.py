#!/usr/bin/env python3
"""
CM3010 Databases Midterm: Data Loading Script
Loads Parkinson's Disease dataset from CSV into MySQL database

Usage:
    python load_data.py

Requirements:
    - mysql-connector-python (available in Coursera Labs)
    - parkinsons.data file in the same directory (download from UCI, see README)
    - MySQL 8.0.36 running with parkinsons_db created

Author: Original code for CM3010 coursework
"""

import csv
import os
import re
import mysql.connector
from mysql.connector import Error
from collections import defaultdict


def extract_patient_info(name):
    """
    Extract patient_id and recording_number from the name field.

    Example: 'phon_R01_S01_1' -> ('S01', 1)

    Args:
        name (str): Original name field from CSV

    Returns:
        tuple: (patient_id, recording_number)
    """
    # Pattern: phon_R01_Sxx_n where xx is patient number and n is recording number
    match = re.search(r'_(S\d+)_(\d+)$', name)
    if match:
        patient_id = match.group(1)
        recording_number = int(match.group(2))
        return patient_id, recording_number
    else:
        raise ValueError(f"Cannot parse patient info from name: {name}")


def connect_to_database():
    """
    Establish connection to MySQL database.

    Returns:
        connection object or None if connection fails
    """
    try:
        connection = mysql.connector.connect(
            host=os.environ.get('DB_HOST', 'localhost'),
            user=os.environ.get('DB_USER', 'root'),
            password=os.environ.get('DB_PASSWORD', ''),  # set DB_PASSWORD; see .env.example
            database=os.environ.get('DB_NAME', 'parkinsons_db')
        )
        if connection.is_connected():
            print(f"Successfully connected to MySQL database (version {connection.get_server_info()})")
            return connection
    except Error as e:
        print(f"Error connecting to MySQL: {e}")
        return None


def load_data(csv_file_path, connection):
    """
    Load data from CSV file into MySQL database.

    Args:
        csv_file_path (str): Path to parkinsons.data file
        connection: MySQL connection object
    """
    cursor = connection.cursor()

    # Track statistics
    stats = {
        'patients_inserted': 0,
        'recordings_inserted': 0,
        'frequency_inserted': 0,
        'jitter_inserted': 0,
        'shimmer_inserted': 0,
        'nonlinear_inserted': 0,
        'errors': 0
    }

    # Track patient status (to avoid duplicate inserts)
    patient_status_map = {}

    print(f"\nReading data from {csv_file_path}...")

    try:
        with open(csv_file_path, 'r') as csvfile:
            reader = csv.DictReader(csvfile)

            # Verify expected columns
            expected_cols = ['name', 'status', 'MDVP:Fo(Hz)', 'MDVP:Fhi(Hz)', 'MDVP:Flo(Hz)',
                           'MDVP:Jitter(%)', 'MDVP:Jitter(Abs)', 'MDVP:RAP', 'MDVP:PPQ', 'Jitter:DDP',
                           'MDVP:Shimmer', 'MDVP:Shimmer(dB)', 'Shimmer:APQ3', 'Shimmer:APQ5',
                           'MDVP:APQ', 'Shimmer:DDA', 'NHR', 'HNR', 'RPDE', 'DFA', 'spread1',
                           'spread2', 'D2', 'PPE']

            if not all(col in reader.fieldnames for col in expected_cols):
                missing = [col for col in expected_cols if col not in reader.fieldnames]
                print(f"WARNING: Missing expected columns: {missing}")

            print(f"Columns found: {len(reader.fieldnames)}")

            # Process each row
            row_count = 0
            for row in reader:
                row_count += 1

                try:
                    # Extract patient info from name field
                    name = row['name']
                    patient_id, recording_number = extract_patient_info(name)
                    status = int(row['status'])

                    # 1. Insert Patient (if not already inserted)
                    if patient_id not in patient_status_map:
                        patient_status_map[patient_id] = status

                        insert_patient_query = """
                        INSERT IGNORE INTO Patient (patient_id, status)
                        VALUES (%s, %s)
                        """
                        cursor.execute(insert_patient_query, (patient_id, status))

                        if cursor.rowcount > 0:
                            stats['patients_inserted'] += 1
                            print(f"  Inserted patient {patient_id} (status={status})")

                    # 2. Insert Recording
                    insert_recording_query = """
                    INSERT INTO Recording (patient_id, recording_number, raw_name)
                    VALUES (%s, %s, %s)
                    """
                    cursor.execute(insert_recording_query, (patient_id, recording_number, name))
                    recording_id = cursor.lastrowid
                    stats['recordings_inserted'] += 1

                    # 3. Insert FrequencyMeasure
                    insert_frequency_query = """
                    INSERT INTO FrequencyMeasure (recording_id, fo_hz, fhi_hz, flo_hz)
                    VALUES (%s, %s, %s, %s)
                    """
                    cursor.execute(insert_frequency_query, (
                        recording_id,
                        float(row['MDVP:Fo(Hz)']),
                        float(row['MDVP:Fhi(Hz)']),
                        float(row['MDVP:Flo(Hz)'])
                    ))
                    stats['frequency_inserted'] += 1

                    # 4. Insert JitterMeasure
                    insert_jitter_query = """
                    INSERT INTO JitterMeasure (recording_id, jitter_pct, jitter_abs, rap, ppq, ddp)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """
                    cursor.execute(insert_jitter_query, (
                        recording_id,
                        float(row['MDVP:Jitter(%)']),
                        float(row['MDVP:Jitter(Abs)']),
                        float(row['MDVP:RAP']),
                        float(row['MDVP:PPQ']),
                        float(row['Jitter:DDP'])
                    ))
                    stats['jitter_inserted'] += 1

                    # 5. Insert ShimmerMeasure
                    insert_shimmer_query = """
                    INSERT INTO ShimmerMeasure (recording_id, shimmer, shimmer_db, apq3, apq5, apq, dda)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """
                    cursor.execute(insert_shimmer_query, (
                        recording_id,
                        float(row['MDVP:Shimmer']),
                        float(row['MDVP:Shimmer(dB)']),
                        float(row['Shimmer:APQ3']),
                        float(row['Shimmer:APQ5']),
                        float(row['MDVP:APQ']),
                        float(row['Shimmer:DDA'])
                    ))
                    stats['shimmer_inserted'] += 1

                    # 6. Insert NonlinearMeasure
                    insert_nonlinear_query = """
                    INSERT INTO NonlinearMeasure (recording_id, nhr, hnr, rpde, dfa, spread1, spread2, d2, ppe)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """
                    cursor.execute(insert_nonlinear_query, (
                        recording_id,
                        float(row['NHR']),
                        float(row['HNR']),
                        float(row['RPDE']),
                        float(row['DFA']),
                        float(row['spread1']),
                        float(row['spread2']),
                        float(row['D2']),
                        float(row['PPE'])
                    ))
                    stats['nonlinear_inserted'] += 1

                    # Progress indicator
                    if row_count % 50 == 0:
                        print(f"  Processed {row_count} recordings...")

                except (ValueError, KeyError) as e:
                    print(f"  ERROR processing row {row_count} (name={row.get('name', 'unknown')}): {e}")
                    stats['errors'] += 1
                    continue

            # Commit all inserts
            connection.commit()
            print(f"\n{row_count} rows processed from CSV")

    except FileNotFoundError:
        print(f"ERROR: File not found: {csv_file_path}")
        return
    except Error as e:
        print(f"MySQL Error: {e}")
        connection.rollback()
        return
    finally:
        cursor.close()

    # Print summary
    print("\n" + "="*60)
    print("DATA LOADING SUMMARY")
    print("="*60)
    print(f"Patients inserted:           {stats['patients_inserted']}")
    print(f"Recordings inserted:         {stats['recordings_inserted']}")
    print(f"Frequency measures inserted: {stats['frequency_inserted']}")
    print(f"Jitter measures inserted:    {stats['jitter_inserted']}")
    print(f"Shimmer measures inserted:   {stats['shimmer_inserted']}")
    print(f"Nonlinear measures inserted: {stats['nonlinear_inserted']}")
    print(f"Errors encountered:          {stats['errors']}")
    print("="*60)


def verify_data(connection):
    """
    Verify that data was loaded correctly by counting rows in each table.

    Args:
        connection: MySQL connection object
    """
    cursor = connection.cursor()

    print("\nVERIFYING DATA LOAD...")
    print("-" * 60)

    tables = ['Patient', 'Recording', 'FrequencyMeasure', 'JitterMeasure',
              'ShimmerMeasure', 'NonlinearMeasure']

    for table in tables:
        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        count = cursor.fetchone()[0]
        print(f"{table:20s}: {count:4d} rows")

    print("-" * 60)

    # Sample query: patients with most recordings
    print("\nSample Query: Top 5 patients by recording count")
    cursor.execute("""
        SELECT p.patient_id, p.status, COUNT(r.recording_id) as recording_count
        FROM Patient p
        LEFT JOIN Recording r ON p.patient_id = r.patient_id
        GROUP BY p.patient_id, p.status
        ORDER BY recording_count DESC
        LIMIT 5
    """)

    print(f"{'Patient ID':<12} {'Status':<8} {'Recordings':<12}")
    print("-" * 40)
    for row in cursor.fetchall():
        print(f"{row[0]:<12} {row[1]:<8} {row[2]:<12}")

    cursor.close()


def main():
    """
    Main execution function.
    """
    print("="*60)
    print("CM3010 DATABASES MIDTERM: DATA LOADING SCRIPT")
    print("Parkinson's Disease Dataset")
    print("="*60)

    # Path to data file (assumes same directory as script)
    csv_file_path = 'parkinsons.data'

    # Connect to database
    connection = connect_to_database()
    if connection is None:
        print("\nFailed to connect to database. Exiting.")
        return

    try:
        # Load data
        load_data(csv_file_path, connection)

        # Verify data
        verify_data(connection)

        print("\nData loading completed successfully!")

    finally:
        if connection.is_connected():
            connection.close()
            print("\nMySQL connection closed.")


if __name__ == "__main__":
    main()
