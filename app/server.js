// Original code: Express.js web application for Parkinson's Disease Database Explorer
// This application queries the parkinsons_db MySQL database and presents research questions interactively.

const express = require('express');
const pool = require('./db');

const app = express();
const PORT = 3000;
// Coursera Labs proxies the app at /proxy/3000/ — the base tag anchors all relative links correctly.
// Override with BASE_PATH env var if needed (e.g. BASE_PATH='' for local dev without a proxy).
const BASE_PATH = process.env.BASE_PATH !== undefined ? process.env.BASE_PATH : '/proxy/3000';

// Escape user-supplied text before placing it in HTML (prevents reflected XSS).
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Helper function to generate common HTML header with navigation
function getHtmlHeader(title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <base href="${BASE_PATH}/">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      background-color: #f5f5f5;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
      background-color: white;
      min-height: 100vh;
    }
    header {
      background-color: #008B8B;
      color: white;
      padding: 20px;
      margin: -20px -20px 20px -20px;
    }
    h1 {
      font-size: 2em;
      margin-bottom: 10px;
    }
    h2 {
      color: #008B8B;
      margin-top: 30px;
      margin-bottom: 15px;
      font-size: 1.5em;
    }
    h3 {
      color: #555;
      margin-top: 20px;
      margin-bottom: 10px;
    }
    nav {
      background-color: #006666;
      padding: 15px 20px;
      margin: -20px -20px 30px -20px;
    }
    nav a {
      color: white;
      text-decoration: none;
      padding: 8px 15px;
      margin-right: 10px;
      display: inline-block;
      border-radius: 4px;
      transition: background-color 0.3s;
    }
    nav a:hover {
      background-color: #004444;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background-color: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    table caption {
      caption-side: top;
      font-weight: bold;
      padding: 10px;
      text-align: left;
      font-size: 1.1em;
      color: #008B8B;
    }
    th {
      background-color: #008B8B;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: 600;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #ddd;
    }
    tr:nth-child(even) {
      background-color: #f9f9f9;
    }
    tr:hover {
      background-color: #f0f0f0;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 12px;
      font-size: 0.9em;
      font-weight: 600;
    }
    .badge-parkinsons {
      background-color: #ff6b6b;
      color: white;
    }
    .badge-healthy {
      background-color: #51cf66;
      color: white;
    }
    .intro {
      background-color: #e0f2f2;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
      border-left: 4px solid #008B8B;
    }
    .stat-value {
      font-weight: bold;
      color: #008B8B;
    }
    .interpretation {
      background-color: #fff9e6;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
      border-left: 4px solid #ffb84d;
    }
    .interpretation h3 {
      color: #e67e00;
      margin-top: 0;
    }
    a {
      color: #008B8B;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    .error {
      background-color: #ffe0e0;
      color: #cc0000;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
      border-left: 4px solid #cc0000;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>${title}</h1>
    </header>
    <nav>
      <a href=".">Home</a>
      <a href="patients">Patient List</a>
      <a href="rq1">RQ1: Frequency</a>
      <a href="rq2">RQ2: Recordings</a>
      <a href="rq3">RQ3: HNR</a>
      <a href="rq4">RQ4: PPE</a>
      <a href="rq5">RQ5: Jitter &amp; Shimmer</a>
    </nav>
`;
}

function getHtmlFooter() {
  return `
  </div>
</body>
</html>`;
}

// mysql2 returns DECIMAL columns as strings — these helpers handle that safely.
function flt(val) { return parseFloat(val) || 0; }
function fmt(val, decimals) {
  const n = parseFloat(val);
  return isNaN(n) ? 'N/A' : n.toFixed(decimals);
}

// Helper function to format status as badge
function formatStatus(status) {
  if (status === 1) {
    return '<span class="badge badge-parkinsons">Parkinson\'s</span>';
  } else {
    return '<span class="badge badge-healthy">Healthy</span>';
  }
}

// Route: Home page
app.get('/', (req, res) => {
  const html = getHtmlHeader('Parkinson\'s Disease Voice Analysis — Database Explorer') + `
    <div class="intro">
      <h2>Welcome to the Parkinson's Disease Database Explorer</h2>
      <p>This web application provides interactive access to a clinical voice measurement database for Parkinson's disease research. The dataset comprises <strong>195 voice recordings</strong> from <strong>32 individuals</strong> (23 with Parkinson's disease, 9 healthy controls), collected by Max A. Little and colleagues at the University of Oxford.</p>
      <p>Each recording represents sustained phonation of the vowel /a/, analyzed using various acoustic signal processing techniques to extract 22 biomarkers relevant to voice pathology, including:</p>
      <ul>
        <li><strong>Frequency measures</strong>: fundamental frequency (Fo), maximum (Fhi), minimum (Flo)</li>
        <li><strong>Jitter measures</strong>: frequency variation indicators (jitter%, RAP, PPQ, DDP)</li>
        <li><strong>Shimmer measures</strong>: amplitude variation indicators (shimmer, APQ3, APQ5, DDA)</li>
        <li><strong>Noise measures</strong>: harmonics-to-noise ratio (HNR), noise-to-harmonics ratio (NHR)</li>
        <li><strong>Nonlinear dynamics</strong>: complexity measures (RPDE, DFA, correlation dimension, pitch period entropy)</li>
      </ul>
    </div>

    <h2>Explore the Database</h2>
    <p>Use the navigation menu above to explore different aspects of the data:</p>
    <ul style="line-height: 2; margin: 20px 0 20px 30px;">
      <li><a href="patients"><strong>Patient List</strong></a> — View all 32 patients with their recording counts and diagnostic status</li>
      <li><a href="rq1"><strong>Research Question 1</strong></a> — Mean and standard deviation of fundamental frequency (MDVP:Fo) by diagnosis</li>
      <li><a href="rq2"><strong>Research Question 2</strong></a> — Patients with the most recordings and their average shimmer values</li>
      <li><a href="rq3"><strong>Research Question 3</strong></a> — Distribution of HNR scores grouped by Parkinson's status</li>
      <li><a href="rq4"><strong>Research Question 4</strong></a> — Recordings with PPE values above the dataset mean</li>
      <li><a href="rq5"><strong>Research Question 5</strong></a> — Comparison of average jitter and shimmer between groups</li>
    </ul>

    <h3>Data Source</h3>
    <p>Little, M.A., McSharry, P.E., Roberts, S.J., Costello, D.A., & Moroz, I.M. (2007). <em>Exploiting Nonlinear Recurrence and Fractal Scaling Properties for Voice Disorder Detection</em>. BioMedical Engineering OnLine, 6:23.</p>
  ` + getHtmlFooter();

  res.send(html);
});

// Route: Patient List
app.get('/patients', async (req, res) => {
  try {
    const [patients] = await pool.query(`
      SELECT
        p.patient_id,
        p.status,
        COUNT(r.recording_id) AS recording_count
      FROM Patient p
      LEFT JOIN Recording r ON p.patient_id = r.patient_id
      GROUP BY p.patient_id, p.status
      ORDER BY p.patient_id
    `);

    let tableRows = '';
    patients.forEach(patient => {
      tableRows += `
        <tr>
          <td><a href="patient/${patient.patient_id}">${patient.patient_id}</a></td>
          <td>${formatStatus(patient.status)}</td>
          <td>${patient.recording_count}</td>
        </tr>
      `;
    });

    const html = getHtmlHeader('Patient List') + `
      <h2>All Patients</h2>
      <p>This table lists all 32 patients in the database with their diagnostic status and number of voice recordings.</p>

      <table>
        <caption>Patient Summary</caption>
        <thead>
          <tr>
            <th scope="col">Patient ID</th>
            <th scope="col">Status</th>
            <th scope="col">Number of Recordings</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <p><strong>Total Patients:</strong> ${patients.length}</p>
      <p><strong>Parkinson's Patients:</strong> ${patients.filter(p => p.status === 1).length}</p>
      <p><strong>Healthy Controls:</strong> ${patients.filter(p => p.status === 0).length}</p>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve patient list. Please ensure the database is running and populated.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Research Question 1
app.get('/rq1', async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT
        p.status,
        AVG(f.fo_hz) AS mean_fo,
        STDDEV(f.fo_hz) AS stddev_fo,
        COUNT(*) AS recording_count
      FROM Patient p
      JOIN Recording r ON p.patient_id = r.patient_id
      JOIN FrequencyMeasure f ON r.recording_id = f.recording_id
      GROUP BY p.status
      ORDER BY p.status DESC
    `);

    let tableRows = '';
    results.forEach(row => {
      tableRows += `
        <tr>
          <td>${formatStatus(row.status)}</td>
          <td>${fmt(row.mean_fo, 2)}</td>
          <td>${fmt(row.stddev_fo, 2)}</td>
          <td>${row.recording_count}</td>
        </tr>
      `;
    });

    const parkinsonsMean = flt(results.find(r => r.status === 1)?.mean_fo);
    const healthyMean = flt(results.find(r => r.status === 0)?.mean_fo);
    const difference = fmt(Math.abs(parkinsonsMean - healthyMean), 2);

    const html = getHtmlHeader('Research Question 1: Fundamental Frequency by Diagnosis') + `
      <h2>Research Question 1</h2>
      <p class="intro"><strong>Question:</strong> What are the mean and standard deviation of fundamental frequency (MDVP:Fo) for Parkinson's disease patients compared to healthy controls?</p>

      <table>
        <caption>Fundamental Frequency Statistics by Diagnosis</caption>
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Mean Fo (Hz)</th>
            <th scope="col">StdDev Fo (Hz)</th>
            <th scope="col">Recording Count</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="interpretation">
        <h3>Interpretation</h3>
        <p>The mean fundamental frequency for Parkinson's patients is <strong>${fmt(parkinsonsMean, 2)} Hz</strong>, compared to <strong>${fmt(healthyMean, 2)} Hz</strong> for healthy controls—a difference of <strong>${difference} Hz</strong>.</p>
        <p>${parkinsonsMean > healthyMean ?
          'Parkinson\'s patients show a slightly higher average fundamental frequency, which may reflect altered vocal cord tension or changes in laryngeal control associated with the disease.' :
          'Parkinson\'s patients show a slightly lower average fundamental frequency, which may reflect reduced vocal cord tension or motor control changes associated with the disease.'
        }</p>
        <p>The standard deviation indicates the variability of fundamental frequency within each group. ${results.find(r => r.status === 1)?.stddev_fo > results.find(r => r.status === 0)?.stddev_fo ?
          'Parkinson\'s patients show higher variability, suggesting more heterogeneous vocal characteristics.' :
          'Healthy controls show comparable or higher variability.'
        }</p>
      </div>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error in RQ1:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve frequency data.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Research Question 2
app.get('/rq2', async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT
        p.patient_id,
        p.status,
        COUNT(r.recording_id) AS recording_count,
        AVG(s.shimmer) AS avg_shimmer,
        AVG(s.shimmer_db) AS avg_shimmer_db
      FROM Patient p
      JOIN Recording r ON p.patient_id = r.patient_id
      LEFT JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
      GROUP BY p.patient_id, p.status
      ORDER BY recording_count DESC, p.patient_id
    `);

    let tableRows = '';
    results.forEach(row => {
      tableRows += `
        <tr>
          <td><a href="patient/${row.patient_id}">${row.patient_id}</a></td>
          <td>${formatStatus(row.status)}</td>
          <td>${row.recording_count}</td>
          <td>${fmt(row.avg_shimmer, 5)}</td>
          <td>${fmt(row.avg_shimmer_db, 3)}</td>
        </tr>
      `;
    });

    const maxRecordings = results[0]?.recording_count || 0;

    const html = getHtmlHeader('Research Question 2: Recording Frequency and Shimmer') + `
      <h2>Research Question 2</h2>
      <p class="intro"><strong>Question:</strong> Which patients have the most voice recordings, and how do their average shimmer values compare?</p>

      <table>
        <caption>Patients Ranked by Recording Count with Average Shimmer Values</caption>
        <thead>
          <tr>
            <th scope="col">Patient ID</th>
            <th scope="col">Status</th>
            <th scope="col">Recording Count</th>
            <th scope="col">Avg Shimmer</th>
            <th scope="col">Avg Shimmer (dB)</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="interpretation">
        <h3>Interpretation</h3>
        <p>The patient(s) with the most recordings have <strong>${maxRecordings} recordings</strong>. This table allows comparison of shimmer values (amplitude variation) across patients with different numbers of recordings.</p>
        <p><strong>Shimmer</strong> measures cycle-to-cycle variation in vocal amplitude. Higher shimmer values typically indicate vocal instability or breathiness, which are common in Parkinson's disease.</p>
        <p>Patients with more recordings allow for more robust estimation of their average shimmer characteristics, reducing the impact of measurement noise or transient vocal states.</p>
      </div>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error in RQ2:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve recording and shimmer data.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Research Question 3
app.get('/rq3', async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT
        p.status,
        MIN(n.hnr) AS min_hnr,
        MAX(n.hnr) AS max_hnr,
        AVG(n.hnr) AS avg_hnr,
        STDDEV(n.hnr) AS stddev_hnr,
        COUNT(*) AS recording_count
      FROM Patient p
      JOIN Recording r ON p.patient_id = r.patient_id
      JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
      GROUP BY p.status
      ORDER BY p.status DESC
    `);

    let tableRows = '';
    results.forEach(row => {
      tableRows += `
        <tr>
          <td>${formatStatus(row.status)}</td>
          <td>${fmt(row.min_hnr, 3)}</td>
          <td>${fmt(row.max_hnr, 3)}</td>
          <td>${fmt(row.avg_hnr, 3)}</td>
          <td>${fmt(row.stddev_hnr, 3)}</td>
          <td>${row.recording_count}</td>
        </tr>
      `;
    });

    const parkinsonsAvg = flt(results.find(r => r.status === 1)?.avg_hnr);
    const healthyAvg = flt(results.find(r => r.status === 0)?.avg_hnr);

    const html = getHtmlHeader('Research Question 3: HNR Distribution by Diagnosis') + `
      <h2>Research Question 3</h2>
      <p class="intro"><strong>Question:</strong> What is the distribution of HNR (Harmonics-to-Noise Ratio) scores grouped by Parkinson's status?</p>

      <table>
        <caption>HNR Distribution Statistics by Diagnosis</caption>
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Min HNR</th>
            <th scope="col">Max HNR</th>
            <th scope="col">Avg HNR</th>
            <th scope="col">StdDev HNR</th>
            <th scope="col">Recording Count</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="interpretation">
        <h3>Interpretation</h3>
        <p><strong>Harmonics-to-Noise Ratio (HNR)</strong> quantifies the proportion of harmonic (periodic) sound to noise in the voice signal. Higher HNR values indicate clearer, less breathy voices; lower values suggest increased vocal noise.</p>
        <p>Parkinson's patients have an average HNR of <strong>${fmt(parkinsonsAvg, 2)}</strong>, compared to <strong>${fmt(healthyAvg, 2)}</strong> for healthy controls. ${parkinsonsAvg < healthyAvg ?
          'The lower HNR in Parkinson\'s patients suggests increased vocal breathiness or turbulent airflow, consistent with reduced vocal cord closure and motor control deficits associated with the disease.' :
          'Surprisingly, Parkinson\'s patients show comparable or higher HNR values, which may reflect the specific characteristics of this dataset or the sustained phonation task used.'
        }</p>
        <p>The range (min to max) and standard deviation reveal the variability within each group, indicating how consistently the biomarker discriminates between populations.</p>
      </div>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error in RQ3:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve HNR data.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Research Question 4
app.get('/rq4', async (req, res) => {
  try {
    // First, get the mean PPE
    const [meanResult] = await pool.query(`
      SELECT AVG(ppe) AS mean_ppe
      FROM NonlinearMeasure
    `);
    const meanPPE = meanResult[0].mean_ppe;

    // Get recordings above mean with status
    const [aboveMeanResults] = await pool.query(`
      SELECT
        r.recording_id,
        r.patient_id,
        p.status,
        n.ppe
      FROM Recording r
      JOIN Patient p ON r.patient_id = p.patient_id
      JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
      WHERE n.ppe > ?
      ORDER BY n.ppe DESC
      LIMIT 20
    `, [meanPPE]);

    // Count total above mean and proportion with Parkinson's
    const [countResults] = await pool.query(`
      SELECT
        COUNT(*) AS total_above_mean,
        SUM(CASE WHEN p.status = 1 THEN 1 ELSE 0 END) AS parkinsons_count
      FROM Recording r
      JOIN Patient p ON r.patient_id = p.patient_id
      JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
      WHERE n.ppe > ?
    `, [meanPPE]);

    const totalAboveMean = countResults[0].total_above_mean;
    const parkinsonsCount = countResults[0].parkinsons_count;
    const proportion = totalAboveMean > 0 ? (parkinsonsCount / totalAboveMean * 100).toFixed(1) : 0;

    let tableRows = '';
    aboveMeanResults.forEach(row => {
      tableRows += `
        <tr>
          <td>${row.recording_id}</td>
          <td><a href="patient/${row.patient_id}">${row.patient_id}</a></td>
          <td>${formatStatus(row.status)}</td>
          <td>${fmt(row.ppe, 6)}</td>
        </tr>
      `;
    });

    const html = getHtmlHeader('Research Question 4: High PPE Recordings') + `
      <h2>Research Question 4</h2>
      <p class="intro"><strong>Question:</strong> Which recordings have PPE (Pitch Period Entropy) values above the dataset mean, and what proportion belong to Parkinson's patients?</p>

      <h3>Summary Statistics</h3>
      <p><strong>Mean PPE across all recordings:</strong> <span class="stat-value">${fmt(meanPPE, 6)}</span></p>
      <p><strong>Recordings above mean:</strong> <span class="stat-value">${totalAboveMean}</span></p>
      <p><strong>Parkinson's patients in above-mean group:</strong> <span class="stat-value">${parkinsonsCount} (${proportion}%)</span></p>

      <table>
        <caption>Top 20 Recordings by PPE (Above Dataset Mean)</caption>
        <thead>
          <tr>
            <th scope="col">Recording ID</th>
            <th scope="col">Patient ID</th>
            <th scope="col">Status</th>
            <th scope="col">PPE</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="interpretation">
        <h3>Interpretation</h3>
        <p><strong>Pitch Period Entropy (PPE)</strong> is a nonlinear measure of vocal irregularity, quantifying the variability and unpredictability of pitch periods. Higher PPE values indicate greater vocal instability.</p>
        <p>Among recordings with PPE above the dataset mean, <strong>${proportion}%</strong> belong to Parkinson's patients. ${proportion > 75 ?
          'This strong association suggests that PPE is an effective discriminator for Parkinson\'s disease, with most high-PPE recordings coming from affected individuals.' :
          proportion > 50 ?
          'This majority association suggests PPE has discriminatory value, though other factors also contribute to high PPE values.' :
          'This proportion suggests PPE may have limited discriminatory power in isolation, or that the dataset contains healthy individuals with naturally high vocal irregularity.'
        }</p>
      </div>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error in RQ4:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve PPE data.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Research Question 5
app.get('/rq5', async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT
        p.status,
        AVG(j.jitter_pct) AS avg_jitter_pct,
        AVG(j.jitter_abs) AS avg_jitter_abs,
        AVG(j.rap) AS avg_rap,
        AVG(j.ppq) AS avg_ppq,
        AVG(s.shimmer) AS avg_shimmer,
        AVG(s.shimmer_db) AS avg_shimmer_db,
        COUNT(*) AS recording_count
      FROM Patient p
      JOIN Recording r ON p.patient_id = r.patient_id
      LEFT JOIN JitterMeasure j ON r.recording_id = j.recording_id
      LEFT JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
      GROUP BY p.status
      ORDER BY p.status DESC
    `);

    let tableRows = '';
    results.forEach(row => {
      tableRows += `
        <tr>
          <td>${formatStatus(row.status)}</td>
          <td>${fmt(row.avg_jitter_pct, 5)}</td>
          <td>${fmt(row.avg_jitter_abs, 6)}</td>
          <td>${fmt(row.avg_rap, 5)}</td>
          <td>${fmt(row.avg_ppq, 5)}</td>
          <td>${fmt(row.avg_shimmer, 5)}</td>
          <td>${fmt(row.avg_shimmer_db, 3)}</td>
        </tr>
      `;
    });

    const parkinsons = results.find(r => r.status === 1) || {};
    const healthy = results.find(r => r.status === 0) || {};

    const html = getHtmlHeader('Research Question 5: Jitter and Shimmer Comparison') + `
      <h2>Research Question 5</h2>
      <p class="intro"><strong>Question:</strong> How do average jitter and shimmer values differ between Parkinson's disease patients and healthy controls across all recordings?</p>

      <table>
        <caption>Average Jitter and Shimmer Measures by Diagnosis</caption>
        <thead>
          <tr>
            <th scope="col">Status</th>
            <th scope="col">Avg Jitter %</th>
            <th scope="col">Avg Jitter Abs</th>
            <th scope="col">Avg RAP</th>
            <th scope="col">Avg PPQ</th>
            <th scope="col">Avg Shimmer</th>
            <th scope="col">Avg Shimmer dB</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>

      <div class="interpretation">
        <h3>Interpretation</h3>
        <p><strong>Jitter</strong> measures frequency variation (vocal instability in pitch), while <strong>shimmer</strong> measures amplitude variation (vocal instability in loudness). Both are indicators of vocal quality and motor control.</p>

        <p><strong>Jitter Comparison:</strong> Parkinson's patients show an average jitter percentage of ${fmt(parkinsons.avg_jitter_pct, 3)}%, compared to ${fmt(healthy.avg_jitter_pct, 3)}% for healthy controls. ${flt(parkinsons.avg_jitter_pct) > flt(healthy.avg_jitter_pct) ?
          'The higher jitter in Parkinson\'s patients indicates greater cycle-to-cycle frequency variability, reflecting reduced motor control of the vocal cords.' :
          'The jitter values show comparable frequency stability across groups.'
        }</p>

        <p><strong>Shimmer Comparison:</strong> Parkinson's patients show an average shimmer of ${fmt(parkinsons.avg_shimmer, 3)} (${fmt(parkinsons.avg_shimmer_db, 2)} dB), compared to ${fmt(healthy.avg_shimmer, 3)} (${fmt(healthy.avg_shimmer_db, 2)} dB) for healthy controls. ${flt(parkinsons.avg_shimmer) > flt(healthy.avg_shimmer) ?
          'The higher shimmer in Parkinson\'s patients indicates greater amplitude instability, consistent with reduced respiratory-phonatory control.' :
          'The shimmer values show similar amplitude stability across groups.'
        }</p>

        <p><strong>Co-variation:</strong> Examining both measures together reveals whether Parkinson's affects frequency stability and amplitude stability similarly. ${(flt(parkinsons.avg_jitter_pct) > flt(healthy.avg_jitter_pct) && flt(parkinsons.avg_shimmer) > flt(healthy.avg_shimmer)) ?
          'Both jitter and shimmer are elevated in Parkinson\'s patients, suggesting a generalized vocal instability affecting both pitch and amplitude dimensions.' :
          'The patterns differ between jitter and shimmer, suggesting that Parkinson\'s may affect these aspects of vocal control differently or that individual variation is high.'
        }</p>
      </div>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error in RQ5:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve jitter and shimmer data.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Route: Individual Patient Detail
app.get('/patient/:id', async (req, res) => {
  const patientId = req.params.id;

  try {
    // Get patient info
    const [patientInfo] = await pool.query(`
      SELECT patient_id, status
      FROM Patient
      WHERE patient_id = ?
    `, [patientId]);

    if (patientInfo.length === 0) {
      res.status(404).send(getHtmlHeader('Patient Not Found') + `
        <h2>Patient Not Found</h2>
        <p>No patient with ID "${escapeHtml(patientId)}" was found in the database.</p>
        <p><a href="patients">Return to Patient List</a></p>
      ` + getHtmlFooter());
      return;
    }

    const patient = patientInfo[0];

    // Get all recordings with all measurements
    const [recordings] = await pool.query(`
      SELECT
        r.recording_id,
        r.recording_number,
        r.raw_name,
        f.fo_hz, f.fhi_hz, f.flo_hz,
        j.jitter_pct, j.jitter_abs, j.rap, j.ppq, j.ddp,
        s.shimmer, s.shimmer_db, s.apq3, s.apq5, s.apq, s.dda,
        n.nhr, n.hnr, n.rpde, n.dfa, n.spread1, n.spread2, n.d2, n.ppe
      FROM Recording r
      LEFT JOIN FrequencyMeasure f ON r.recording_id = f.recording_id
      LEFT JOIN JitterMeasure j ON r.recording_id = j.recording_id
      LEFT JOIN ShimmerMeasure s ON r.recording_id = s.recording_id
      LEFT JOIN NonlinearMeasure n ON r.recording_id = n.recording_id
      WHERE r.patient_id = ?
      ORDER BY r.recording_number
    `, [patientId]);

    // Calculate summary statistics (flt() converts mysql2 DECIMAL strings to numbers)
    const avgFo = recordings.reduce((sum, r) => sum + flt(r.fo_hz), 0) / recordings.length;
    const avgJitter = recordings.reduce((sum, r) => sum + flt(r.jitter_pct), 0) / recordings.length;
    const avgShimmer = recordings.reduce((sum, r) => sum + flt(r.shimmer), 0) / recordings.length;
    const avgHNR = recordings.reduce((sum, r) => sum + flt(r.hnr), 0) / recordings.length;
    const avgPPE = recordings.reduce((sum, r) => sum + flt(r.ppe), 0) / recordings.length;

    let recordingRows = '';
    recordings.forEach(rec => {
      recordingRows += `
        <tr>
          <td>${rec.recording_id}</td>
          <td>${rec.recording_number}</td>
          <td style="font-size: 0.9em;">${rec.raw_name}</td>
          <td>${fmt(rec.fo_hz, 2)}</td>
          <td>${fmt(rec.jitter_pct, 5)}</td>
          <td>${fmt(rec.shimmer, 5)}</td>
          <td>${fmt(rec.hnr, 2)}</td>
          <td>${fmt(rec.ppe, 5)}</td>
        </tr>
      `;
    });

    const html = getHtmlHeader(`Patient ${escapeHtml(patientId)} Detail`) + `
      <h2>Patient ${escapeHtml(patientId)}</h2>
      <div class="intro">
        <p><strong>Status:</strong> ${formatStatus(patient.status)}</p>
        <p><strong>Total Recordings:</strong> ${recordings.length}</p>
      </div>

      <h3>Summary Statistics</h3>
      <table>
        <caption>Average Voice Measures Across All Recordings for Patient ${escapeHtml(patientId)}</caption>
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">Average Value</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Fundamental Frequency (Fo)</td>
            <td>${fmt(avgFo, 2)} Hz</td>
          </tr>
          <tr>
            <td>Jitter (%)</td>
            <td>${fmt(avgJitter, 5)}</td>
          </tr>
          <tr>
            <td>Shimmer</td>
            <td>${fmt(avgShimmer, 5)}</td>
          </tr>
          <tr>
            <td>HNR (Harmonics-to-Noise Ratio)</td>
            <td>${fmt(avgHNR, 2)}</td>
          </tr>
          <tr>
            <td>PPE (Pitch Period Entropy)</td>
            <td>${fmt(avgPPE, 5)}</td>
          </tr>
        </tbody>
      </table>

      <h3>All Recordings</h3>
      <table>
        <caption>Individual Recordings for Patient ${escapeHtml(patientId)}</caption>
        <thead>
          <tr>
            <th scope="col">Recording ID</th>
            <th scope="col">Recording #</th>
            <th scope="col">Raw Name</th>
            <th scope="col">Fo (Hz)</th>
            <th scope="col">Jitter %</th>
            <th scope="col">Shimmer</th>
            <th scope="col">HNR</th>
            <th scope="col">PPE</th>
          </tr>
        </thead>
        <tbody>
          ${recordingRows}
        </tbody>
      </table>

      <p><a href="patients">← Back to Patient List</a></p>
    ` + getHtmlFooter();

    res.send(html);
  } catch (error) {
    console.error('Error fetching patient detail:', error);
    res.status(500).send(getHtmlHeader('Error') + `
      <div class="error">
        <h2>Database Error</h2>
        <p>Failed to retrieve patient details.</p>
        <p>Error: ${error.message}</p>
      </div>
    ` + getHtmlFooter());
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Parkinson's DB Explorer running at http://localhost:${PORT}`);
  console.log('Press Ctrl+C to stop the server');
});
