const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bodyParser = require('body-parser');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger');

dotenv.config();

const syncRoutes = require('./routes/syncRoutes');
const googleSheetsService = require('./services/googleSheetsService');
const googleAuth = require('./utils/googleAuth');

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

googleAuth.setCredentials();

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Sheets & Contacts Sync API',
}));

app.use('/api/sync', syncRoutes);

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Google Sheets Contacts Sync API</title>
    </head>
    <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0d9488,#6366f1);font-family:system-ui,-apple-system,sans-serif;">
      <div style="text-align:center;color:#fff;">
        <h1 style="font-size:2rem;margin-bottom:0.5rem;">Google Sheets Contacts Sync API</h1>
        <p style="font-size:1.1rem;opacity:0.9;margin-bottom:2rem;">The backend server is up and running 🚀</p>
        <p style="font-size:0.95rem;opacity:0.75;">Made with ❤️ by Manya Shukla © 2026</p>
      </div>
    </body>
    </html>
  `);
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

app.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const tokens = await googleAuth.getTokens(code);
    googleAuth.setCredentials(tokens.refresh_token);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?auth=success`);
  } catch (error) {
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?auth=failed`);
  }
});

app.get('/auth/google/setup-callback', (req, res) => {
  const { code } = req.query;
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  if (!code) {
    return res.redirect(frontendUrl + '?auth=failed');
  }
  res.setHeader('Content-Type', 'text/html');
  res.send(`
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>Copy code</title></head>
    <body style="font-family: system-ui; max-width: 560px; margin: 48px auto; padding: 24px;">
      <h1 style="color: #0d9488;">Step 2: Copy the code</h1>
      <p>Copy the entire code below and paste it into the terminal where the script is waiting.</p>
      <textarea id="code" readonly style="width:100%; height:80px; font-size:12px; padding:12px;">${code}</textarea>
      <p><button onclick="navigator.clipboard.writeText(document.getElementById('code').value); this.textContent='Copied!'">Copy to clipboard</button></p>
      <p><a href="${frontendUrl}">Continue to app</a></p>
    </body>
    </html>
  `);
});

mongoose.connect(process.env.MONGODB_URI)
.then(async () => {
  console.log('Connected to MongoDB');

  await googleSheetsService.initializeSheet();
  
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  process.exit(1);
});