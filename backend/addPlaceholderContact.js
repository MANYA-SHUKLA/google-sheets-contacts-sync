require('dotenv').config();
const googleSheetsService = require('./services/googleSheetsService');
const googleAuth = require('./utils/googleAuth');

googleAuth.setCredentials();

async function addPlaceholderContact() {
  try {
    const contact = {
      name: 'manya shukla',
      phoneNumber: '8005586588',
      email: 'shuklamanya99@gmail.com',
      syncStatus: 'Pending'
    };

    const result = await googleSheetsService.addContact(contact);
    console.log('✅ Placeholder contact added to sheet at row:', result.rowNumber);
    console.log('Contact:', contact);
  } catch (error) {
    console.error('❌ Error adding contact:', error.message);
    process.exit(1);
  }
}

addPlaceholderContact();
