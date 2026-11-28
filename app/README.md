# Parkinson's DB Explorer

A web application for exploring the Parkinson's Disease voice analysis database. Built with Node.js and Express, this application provides interactive access to clinical voice measurements and research question analysis.

## Prerequisites

- Node.js (version 12 or higher)
- MySQL 8.0.36 running locally
- Database `parkinsons_db` populated with data

## Setup Instructions

### 1. Navigate to the Application Directory

```bash
cd app
```

### 2. Install Dependencies

```bash
npm install
```

This will install:
- `express` (version ^4.18.0) - Web application framework
- `mysql2` (version ^3.6.0) - MySQL database driver with promise support

### 3. Ensure Database is Running

Before starting the application, ensure MySQL is running and the `parkinsons_db` database is populated:

```bash
# Start MySQL (if not already running)
mysql.server start

# Verify database exists
mysql -u root -p -e "SHOW DATABASES LIKE 'parkinsons_db';"
```

If the database doesn't exist, run:

```bash
# Create tables
mysql -u root -p < ../sql/create_tables.sql

# Load data (requires Python)
python3 ../sql/load_data.py
```

### 4. Configure Database Connection

`db.js` and `../sql/load_data.py` read these environment variables (defaults in brackets): `DB_HOST` [localhost], `DB_USER` [root], `DB_PASSWORD` [empty], `DB_NAME` [parkinsons_db]. See `../.env.example`.

```bash
export DB_USER=root DB_PASSWORD='your-password'
export BASE_PATH=''   # local dev; the default '/proxy/3000' is for a Coursera Labs proxy
```

### 5. Start the Server

```bash
npm start
```

Or directly:

```bash
node server.js
```

You should see:

```
Parkinson's DB Explorer running at http://localhost:3000
Press Ctrl+C to stop the server
```

### 6. Open in Browser

Navigate to http://localhost:3000 in your web browser.

## Application Structure

```
app/
├── package.json          # Project configuration and dependencies
├── db.js                 # Database connection module
├── server.js             # Express application with all routes
├── README.md             # This file
└── screenshots-guide.md  # Guide for taking report screenshots
```

## Available Routes

| Route | Description |
|-------|-------------|
| `GET /` | Home page with dataset overview and navigation |
| `GET /patients` | List of all 32 patients with recording counts |
| `GET /patient/:id` | Individual patient detail page with all recordings |
| `GET /rq1` | Research Question 1: Mean/StdDev of fundamental frequency by diagnosis |
| `GET /rq2` | Research Question 2: Patients with most recordings and shimmer comparison |
| `GET /rq3` | Research Question 3: HNR score distribution by diagnosis |
| `GET /rq4` | Research Question 4: Recordings with PPE above dataset mean |
| `GET /rq5` | Research Question 5: Jitter and shimmer comparison by diagnosis |

## Features

- **Semantic HTML5**: All pages use proper HTML5 structure with accessibility attributes
- **Inline CSS**: Clean, responsive design with no external dependencies
- **Parameterised Queries**: All SQL queries use `?` placeholders to prevent SQL injection
- **Error Handling**: Graceful error messages if database connection fails
- **Status Badges**: Visual indicators for Parkinson's (red) vs Healthy (green) status
- **Interactive Navigation**: All patients are clickable links to detail pages
- **Interpretations**: Each research question includes plain-English interpretation of results

## Original Code Declaration

All code in this application is original work by the student:

- **server.js**: Original Express.js application with all routes, HTML generation, and SQL queries
- **db.js**: Database connection module
- **package.json**: Project configuration

## External Dependencies

All external dependencies are standard, open-source packages:

- **express** (version ^4.18.0)
  - License: MIT
  - Purpose: Web application framework for routing and HTTP handling
  - Source: https://www.npmjs.com/package/express

- **mysql2** (version ^3.6.0)
  - License: MIT
  - Purpose: MySQL database driver for Node.js with promise support
  - Source: https://www.npmjs.com/package/mysql2

No other external libraries, frameworks, or code snippets are used.

## Database Schema

The application expects the following tables in the `parkinsons_db` database:

1. **Patient** (patient_id, status)
2. **Recording** (recording_id, patient_id, recording_number, raw_name)
3. **FrequencyMeasure** (measure_id, recording_id, fo_hz, fhi_hz, flo_hz)
4. **JitterMeasure** (measure_id, recording_id, jitter_pct, jitter_abs, rap, ppq, ddp)
5. **ShimmerMeasure** (measure_id, recording_id, shimmer, shimmer_db, apq3, apq5, apq, dda)
6. **NonlinearMeasure** (measure_id, recording_id, nhr, hnr, rpde, dfa, spread1, spread2, d2, ppe)

See `../sql/create_tables.sql` for full schema definitions.

## Troubleshooting

### Error: "Cannot connect to database"

1. Ensure MySQL is running: `mysql.server status`
2. Verify the `DB_*` environment variables match your MySQL configuration
3. Check that `parkinsons_db` database exists: `mysql -u root -p -e "SHOW DATABASES;"`

### Error: "Table doesn't exist"

Run the database creation script:

```bash
mysql -u root -p < ../sql/create_tables.sql
```

### Error: "No data returned"

Ensure the database is populated with data:

```bash
python3 ../sql/load_data.py
```

Then verify:

```bash
mysql -u root -p parkinsons_db -e "SELECT COUNT(*) FROM Patient;"
```

Should return 32 patients.

### Port 3000 already in use

Change the PORT constant in `server.js`:

```javascript
const PORT = 3001; // or any available port
```

## Development Notes

- The application uses CommonJS modules (`require()`) not ES modules (`import`) for maximum compatibility with Coursera Labs
- All HTML is generated server-side (no client-side JavaScript)
- CSS is inlined in the HTML to avoid CSP issues and simplify deployment
- The application is stateless (no sessions or cookies)
- All database queries use connection pooling for efficiency

## License

This application is submitted as coursework for CM3010 Databases and Advanced Data Techniques. All original code is the work of the student.

The dataset used is from:
Little, M.A., McSharry, P.E., Roberts, S.J., Costello, D.A., & Moroz, I.M. (2007). *Exploiting Nonlinear Recurrence and Fractal Scaling Properties for Voice Disorder Detection*. BioMedical Engineering OnLine, 6:23.
