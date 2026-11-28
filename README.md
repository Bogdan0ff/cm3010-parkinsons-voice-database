# Parkinson's Voice Database (CM3010 Databases and Advanced Data Techniques)

University of London (BSc Computer Science, Machine Learning and AI) midterm coursework for module CM3010. It is submitted, assessed work published as a portfolio. If you are a current student, please do not copy it.

A normalised MySQL schema (6 tables) and a small Node.js/Express web app over the public UCI Parkinson's voice dataset (195 recordings, 32 patients), answering five research questions in SQL.

## Stack

MySQL 8, Node.js, Express 4, mysql2, Python 3 (mysql-connector-python) for the loader. HTML is rendered server side.

## Layout

- `sql/create_tables.sql` schema (Patient, Recording, Frequency/Jitter/Shimmer/Nonlinear measure tables, keys and indexes)
- `sql/load_data.py` loads `parkinsons.data` into MySQL; `sql/generate_inserts.py` generates plain INSERT statements instead; `sql/example_inserts.sql` shows sample rows (a handful of dataset rows)
- `sql/queries.sql` the five research-question queries and extras
- `app/` the Express app (8 routes); see `app/README.md`
- `docs/er-diagram.png` Chen-notation ER diagram

## Dataset (not included)

Little, M.A., McSharry, P.E., Roberts, S.J., Costello, D.A., Moroz, I.M. (2007), "Exploiting Nonlinear Recurrence and Fractal Scaling Properties for Voice Disorder Detection", BioMedical Engineering OnLine 6:23. Download "Parkinsons" from the UCI Machine Learning Repository (https://archive.ics.uci.edu/dataset/174/parkinsons) and save it as `parkinsons.data` in `sql/`. Check the dataset page for its current licence terms. I did not collect this data.

## How to run

```bash
mysql -u root -p < sql/create_tables.sql
export DB_USER=root DB_PASSWORD='your-password'
python3 sql/load_data.py          # run from the folder containing parkinsons.data
cd app && npm install && BASE_PATH='' npm start   # http://localhost:3000
```

Database credentials come from environment variables (see `.env.example`); nothing is hard-coded.

## Caveats

- This stores and aggregates voice measurements. It does not predict or diagnose anything and no machine learning is used. Dataset is small (195 rows), so no performance claims are made.
- The app is a coursework demo, not production code. Queries are parameterised; reflected user input (the patient id on the 404 page and patient pages) is HTML-escaped. There is no authentication.
- The `3NF` claim comes from my own analysis in the written report (not included).
- Built with AI coding assistants; I reviewed the schema and queries.
- The written report, briefs and screenshots are not included.
