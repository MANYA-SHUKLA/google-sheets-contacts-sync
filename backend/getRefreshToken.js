const { google } = require('googleapis');
const readline = require('readline');
require('dotenv').config();

const port = process.env.PORT || 5001;
const redirectUri = `http://localhost:${port}/auth/google/setup-callback`;

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  redirectUri
);

const SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/contacts.readonly'
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: SCOPES,
  prompt: 'consent'
});

console.log('Authorize this app by visiting this URL:\n', authUrl);
console.log('\nAdd BOTH redirect URIs in Google Cloud Console → Credentials → OAuth client → Authorized redirect URIs:');
console.log('  1. http://localhost:' + port + '/auth/google/callback');
console.log('  2. http://localhost:' + port + '/auth/google/setup-callback');
console.log('(See backend/GOOGLE_OAUTH_SETUP.md if you get redirect_uri_mismatch.)\n');
console.log('Make sure the backend is running (npm start) so you can get the code.');
console.log('After you allow access, a page will show the code — copy it and paste below.\n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('Enter the code from that page here: ', async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code);
    console.log('\n✅ Refresh Token:', tokens.refresh_token);
    console.log('\n✅ Access Token:', tokens.access_token);
    console.log('\n✅ Add this refresh token to your .env file as:');
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);

    console.log('\n🎉 Full .env configuration:');
    console.log(`GOOGLE_CLIENT_ID=${process.env.GOOGLE_CLIENT_ID}`);
    console.log(`GOOGLE_CLIENT_SECRET=${process.env.GOOGLE_CLIENT_SECRET}`);
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log(`GOOGLE_SHEET_ID=your_google_sheet_id_here`);

    rl.close();
  } catch (error) {
    console.error('Error getting tokens:', error);
    rl.close();
  }
});
