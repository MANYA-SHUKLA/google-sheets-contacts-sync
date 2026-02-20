const { google } = require('googleapis');
const googleAuth = require('../utils/googleAuth');

class GoogleSheetsService {
  constructor() {
    this.sheets = google.sheets({ version: 'v4', auth: googleAuth.getAuthClient() });
    this.spreadsheetId = process.env.GOOGLE_SHEET_ID;
    this._sheetId = null;
  }

  async _getSheetId() {
    if (this._sheetId != null) return this._sheetId;
    const meta = await this.sheets.spreadsheets.get({
      spreadsheetId: this.spreadsheetId
    });
    const firstSheet = meta.data.sheets?.[0];
    this._sheetId = firstSheet?.properties?.sheetId ?? 0;
    return this._sheetId;
  }

  async initializeSheet() {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Sheet1!A1:D1',
      });

      if (!response.data.values) {
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: 'Sheet1!A1:D1',
          valueInputOption: 'RAW',
          resource: {
            values: [['Name', 'Phone Number', 'Email', 'Sync Status']]
          }
        });
      }
    } catch (error) {
      console.error('Error initializing sheet:', error);
    }
  }

  async addContact(contact, options = {}) {
    try {
      const withTimestamp = options.createdAt != null;
      const rowValues = [
        contact.name,
        contact.phoneNumber,
        contact.email || '',
        contact.syncStatus || 'Synced'
      ];
      if (withTimestamp) {
        rowValues.push(typeof options.createdAt === 'string' ? options.createdAt : new Date(options.createdAt).toISOString());
      }
      const range = withTimestamp ? 'Sheet1!A:E' : 'Sheet1!A:D';
      const response = await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range,
        valueInputOption: 'USER_ENTERED',
        resource: {
          values: [rowValues]
        }
      });

      const updates = response.data.updates;
      const rowNumber = updates.updatedRange.match(/A(\d+)/)[1];

      return {
        success: true,
        rowId: parseInt(rowNumber),
        rowNumber: parseInt(rowNumber)
      };
    } catch (error) {
      console.error('Error adding contact to sheet:', error);
      throw error;
    }
  }

  async getContacts() {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Sheet1!A:E',
      });

      const rows = response.data.values;
      if (rows && rows.length > 1) {
        return rows.slice(1).map((row, index) => ({
          rowNumber: index + 2,
          name: (row[0] || '').trim(),
          phoneNumber: (row[1] || '').trim(),
          email: (row[2] || '').trim(),
          syncStatus: (row[3] || 'Pending').trim(),
          created: row[4] || null
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting contacts from sheet:', error);
      throw error;
    }
  }

  async updateSyncStatus(rowNumber, status) {
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `Sheet1!D${rowNumber}`,
        valueInputOption: 'RAW',
        resource: {
          values: [[status]]
        }
      });
    } catch (error) {
      console.error('Error updating sync status:', error);
    }
  }

  async checkDuplicate(phoneNumber) {
    try {
      const contacts = await this.getContacts();
      return contacts.some(c => (c.phoneNumber || '').trim() === (phoneNumber || '').trim());
    } catch (error) {
      console.error('Error checking duplicate:', error);
      return false;
    }
  }

  async deleteRow(rowNumber) {
    try {
      const sheetId = await this._getSheetId();
      const startIndex = rowNumber - 1;
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: {
          requests: [{
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex,
                endIndex: startIndex + 1
              }
            }
          }]
        }
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting row:', error);
      throw error;
    }
  }

  async deleteRows(rowNumbers) {
    if (!rowNumbers || rowNumbers.length === 0) return { success: true };
    const sorted = [...rowNumbers].filter(n => n != null && n > 0).sort((a, b) => b - a);
    if (sorted.length === 0) return { success: true };
    try {
      const sheetId = await this._getSheetId();
      const requests = sorted.map(rowNumber => ({
        deleteDimension: {
          range: {
            sheetId,
            dimension: 'ROWS',
            startIndex: rowNumber - 1,
            endIndex: rowNumber
          }
        }
      }));
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: { requests }
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting rows:', error);
      throw error;
    }
  }
}


module.exports = new GoogleSheetsService();