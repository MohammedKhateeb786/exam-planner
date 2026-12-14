require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// The data file holds student records: never serve it to another machine.
// (A hosted copy should not have it at all — it is not in git.)
app.use('/data/exams.json', (req, res, next) => {
  const ip = req.socket.remoteAddress || '';
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1') return next();
  res.status(404).end();
});

// Serve static frontend app
app.use(express.static(path.join(__dirname, 'frontend')));

// Serve documentation site at /doc
app.use('/doc', express.static(path.join(__dirname, 'doc')));

// API Routes
app.use('/api/exams', require('./backend/routes/exams'));
app.use('/api/classrooms', require('./backend/routes/classrooms'));
app.use('/api/pdf', require('./backend/routes/pdf'));

// Fallback: serve index.html for any non-API route
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'frontend/index.html'));
  }
});

app.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log('');
  console.log(`  Server started — open: \x1b[36m\x1b[4m${url}\x1b[0m`);
  console.log('');
});
