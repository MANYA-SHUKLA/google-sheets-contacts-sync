const { google } = require('googleapis');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

const SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/contacts.readonly'
];

const envPath = path.join(__dirname, '.env');

if (!fs.existsSync(envPath)) {
  console.log('❌ Please create a .env file with your CLIENT_ID and CLIENT_SECRET first');
  console.log('\nTemplate .env:');
  console.log(`
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
PORT=5001
  `);
  process.exit(1);
}

require('dotenv').config();

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.log('❌ GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET not found in .env');
  process.exit(1);
}

const port = process.env.PORT || 5001;
const redirectUri = `http://localhost:${port}/auth/google/setup-callback`;

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  redirectUri
);

async function setupGoogleAuth() {
  console.log('\n🔐 Google OAuth Setup\n');

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    include_granted_scopes: true
  });

  console.log('Add BOTH redirect URIs in Google Cloud Console → Credentials → your OAuth client → Authorized redirect URIs:');
  console.log('  1. http://localhost:' + (process.env.PORT || 5001) + '/auth/google/callback');
  console.log('  2. http://localhost:' + (process.env.PORT || 5001) + '/auth/google/setup-callback');
  console.log('(See backend/GOOGLE_OAUTH_SETUP.md if you get redirect_uri_mismatch.)\n');
  console.log('Step 1: Make sure the backend is running (npm start in another terminal).');
  console.log('Step 2: Open this URL in your browser:');
  console.log('\n' + authUrl + '\n');
  console.log('Step 3: After you allow access, a page will show a code. Copy it and paste below.\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.question('Step 4: Paste the code here: ', async (code) => {
    try {
      const { tokens } = await oauth2Client.getToken(code);

      console.log('\n✅ Success! Tokens received.\n');

      let envContent = fs.readFileSync(envPath, 'utf8');

      if (envContent.includes('GOOGLE_REFRESH_TOKEN=')) {
        envContent = envContent.replace(/GOOGLE_REFRESH_TOKEN=.*/g, `GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
      } else {
        envContent += `\nGOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`;
      }

      if (!envContent.includes('GOOGLE_SHEET_ID=')) {
        envContent += `\nGOOGLE_SHEET_ID=your_google_sheet_id_here`;
      }

      fs.writeFileSync(envPath, envContent);

      console.log('✅ .env file updated with refresh token\n');

      console.log('Step 3: Get your Google Sheet ID (if not set yet)');
      console.log('  1. Go to https://sheets.google.com');
      console.log('  2. Create or open a spreadsheet');
      console.log('  3. Copy the ID from the URL:');
      console.log('     https://docs.google.com/spreadsheets/d/[THIS_IS_YOUR_SHEET_ID]/edit\n');

      console.log('🎉 Setup complete! Your .env now has:');
      console.log('  ✓ GOOGLE_CLIENT_ID');
      console.log('  ✓ GOOGLE_CLIENT_SECRET');
      console.log('  ✓ GOOGLE_REFRESH_TOKEN');
      console.log('  ⚠️  GOOGLE_SHEET_ID (update if still a placeholder)\n');

      rl.close();
    } catch (error) {
      console.error('❌ Error getting tokens:', error.message);
      rl.close();
    }
  });
}

setupGoogleAuth();
