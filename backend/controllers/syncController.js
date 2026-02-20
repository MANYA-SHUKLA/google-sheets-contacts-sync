const Contact = require('../models/Contact');
const SyncHistory = require('../models/SyncHistory');
const googleSheetsService = require('../services/googleSheetsService');
const googleContactsService = require('../services/googleContactsService');

function successRes(res, statusCode, data, message) {
  return res.status(statusCode).json({ success: true, message: message || null, data: data !== undefined ? data : null });
}

function errorRes(res, statusCode, message, errorDetail) {
  return res.status(statusCode).json({
    success: false,
    message: message || 'An error occurred',
    error: errorDetail || null
  });
}

async function syncIncomingContactToSheet(personResourceName, name, phoneNumber, email) {
  const duplicateSheet = await googleSheetsService.checkDuplicate(phoneNumber);
  const existingDb = await Contact.findOne({ phoneNumber: phoneNumber.trim() });
  if (duplicateSheet || existingDb) {
    return { skipped: true, reason: 'Duplicate contact' };
  }

  const createdAt = new Date();
  const sheetResult = await googleSheetsService.addContact(
    {
      name,
      phoneNumber,
      email: email || '',
      syncStatus: 'Synced'
    },
    { createdAt }
  );

  const contact = new Contact({
    name,
    phoneNumber,
    email: email || '',
    syncStatus: 'Synced',
    source: 'contacts',
    googleContactId: personResourceName,
    sheetRowId: sheetResult.rowId,
    label: 'EDXSO Incoming'
  });
  await contact.save();

  await SyncHistory.create({
    direction: 'contacts-to-sheets',
    contactId: contact._id,
    phoneNumber,
    name,
    status: 'success',
    message: 'Synced from Google Contacts (EDXSO Incoming)',
    label: 'EDXSO Incoming',
    source: 'contacts'
  });

  return { skipped: false, contact };
}

class SyncController {
  async syncSheetToContacts(req, res) {
    try {
      const { name, phoneNumber, email } = req.body;

      if (!name || !phoneNumber) {
        return errorRes(res, 400, 'Name and phone number are required');
      }

      const existingContact = await Contact.findOne({ phoneNumber: phoneNumber.trim() });
      if (existingContact) {
        await SyncHistory.create({
          direction: 'sheets-to-contacts',
          phoneNumber,
          name,
          status: 'skipped',
          message: 'Contact already exists',
          source: 'sheets'
        });
        return errorRes(res, 400, 'Contact with this phone number already exists');
      }

      let contactResult;
      try {
        contactResult = await googleContactsService.createContact(
          { name, phoneNumber, email: email || '' },
          'EDXSO Sync'
        );
      } catch (err) {
        if (err.duplicate) {
          await SyncHistory.create({
            direction: 'sheets-to-contacts',
            phoneNumber,
            name,
            status: 'skipped',
            message: err.message,
            source: 'sheets'
          });
          return errorRes(res, 400, err.message);
        }
        throw err;
      }

      let sheetResult;
      try {
        sheetResult = await googleSheetsService.addContact({
          name,
          phoneNumber,
          email: email || '',
          syncStatus: 'Synced'
        });
      } catch (sheetErr) {
        await SyncHistory.create({
          direction: 'sheets-to-contacts',
          phoneNumber,
          name,
          status: 'failed',
          message: sheetErr.message,
          source: 'sheets'
        });
        return errorRes(res, 500, 'Error adding contact to sheet', sheetErr.message);
      }

      const contact = new Contact({
        name,
        phoneNumber,
        email: email || '',
        syncStatus: 'Synced',
        source: 'sheets',
        googleContactId: contactResult.contactId,
        sheetRowId: sheetResult.rowId,
        label: 'EDXSO Sync'
      });
      await contact.save();

      await SyncHistory.create({
        direction: 'sheets-to-contacts',
        contactId: contact._id,
        phoneNumber,
        name,
        status: 'success',
        message: 'Synced to Google Contacts and Sheet',
        label: 'EDXSO Sync',
        source: 'sheets'
      });

      return successRes(res, 201, contact, 'Contact synced successfully');
    } catch (error) {
      console.error('Sync error:', error);
      await SyncHistory.create({
        direction: 'sheets-to-contacts',
        phoneNumber: req.body?.phoneNumber,
        name: req.body?.name,
        status: 'failed',
        message: error.message,
        source: 'sheets'
      }).catch(() => {});
      return errorRes(res, 500, 'Error syncing contact', error.message);
    }
  }

  async syncContactsToSheet(req, res) {
    try {
      const { name, phoneNumber, email } = req.body;

      if (!name || !phoneNumber) {
        return errorRes(res, 400, 'Name and phone number are required');
      }

      const duplicateSheet = await googleSheetsService.checkDuplicate(phoneNumber);
      const existingDb = await Contact.findOne({ phoneNumber: phoneNumber.trim() });
      if (duplicateSheet || existingDb) {
        await SyncHistory.create({
          direction: 'contacts-to-sheets',
          phoneNumber,
          name,
          status: 'skipped',
          message: 'Duplicate contact',
          source: 'contacts'
        });
        return errorRes(res, 400, 'Contact with this phone number already exists');
      }

      const createdAt = new Date();
      const sheetResult = await googleSheetsService.addContact(
        {
          name,
          phoneNumber,
          email: email || '',
          syncStatus: 'Synced'
        },
        { createdAt }
      );

      let contactResult;
      try {
        contactResult = await googleContactsService.createContact(
          { name, phoneNumber, email: email || '' },
          'EDXSO Incoming'
        );
      } catch (err) {
        if (err.duplicate) {
          await googleSheetsService.updateSyncStatus(sheetResult.rowNumber, 'Failed').catch(() => {});
          await SyncHistory.create({
            direction: 'contacts-to-sheets',
            phoneNumber,
            name,
            status: 'failed',
            message: err.message,
            source: 'contacts'
          });
          return errorRes(res, 400, err.message);
        }
        await googleSheetsService.updateSyncStatus(sheetResult.rowNumber, 'Failed').catch(() => {});
        throw err;
      }

      const contact = new Contact({
        name,
        phoneNumber,
        email: email || '',
        syncStatus: 'Synced',
        source: 'contacts',
        googleContactId: contactResult.contactId,
        sheetRowId: sheetResult.rowId,
        label: 'EDXSO Incoming'
      });
      await contact.save();

      await SyncHistory.create({
        direction: 'contacts-to-sheets',
        contactId: contact._id,
        phoneNumber,
        name,
        status: 'success',
        message: 'Synced to Sheet and Google Contacts (EDXSO Incoming)',
        label: 'EDXSO Incoming',
        source: 'contacts'
      });

      return successRes(res, 201, contact, 'Contact synced from Contacts to Sheets');
    } catch (error) {
      console.error('Sync error:', error);
      await SyncHistory.create({
        direction: 'contacts-to-sheets',
        phoneNumber: req.body?.phoneNumber,
        name: req.body?.name,
        status: 'failed',
        message: error.message,
        source: 'contacts'
      }).catch(() => {});
      return errorRes(res, 500, 'Error syncing contact', error.message);
    }
  }

  async batchSyncSheetsToContacts(req, res) {
    try {
      const { contacts } = req.body;

      if (!contacts || !Array.isArray(contacts)) {
        return errorRes(res, 400, 'Invalid request: contacts array is required');
      }

      const results = [];

      for (const c of contacts) {
        const name = (c.name || '').trim();
        const phoneNumber = (c.phoneNumber || '').trim();
        const email = (c.email || '').trim();

        if (!name || !phoneNumber) {
          results.push({
            name,
            phoneNumber,
            email,
            status: 'failed',
            message: 'Name and phone number are required'
          });
          await SyncHistory.create({
            direction: 'batch',
            phoneNumber,
            name,
            status: 'failed',
            message: 'Name and phone number are required',
            source: 'batch'
          }).catch(() => {});
          continue;
        }

        try {
          const existing = await Contact.findOne({ phoneNumber });
          if (existing) {
            results.push({
              name,
              phoneNumber,
              email,
              status: 'skipped',
              message: 'Contact already exists'
            });
            await SyncHistory.create({
              direction: 'batch',
              contactId: existing._id,
              phoneNumber,
              name,
              status: 'skipped',
              message: 'Contact already exists',
              source: 'batch'
            }).catch(() => {});
            continue;
          }

          let contactResult;
          try {
            contactResult = await googleContactsService.createContact(
              { name, phoneNumber, email },
              'EDXSO Sync'
            );
          } catch (err) {
            if (err.duplicate) {
              results.push({
                name,
                phoneNumber,
                email,
                status: 'skipped',
                message: 'Contact already exists in Google Contacts'
              });
              await SyncHistory.create({
                direction: 'batch',
                phoneNumber,
                name,
                status: 'skipped',
                message: err.message,
                source: 'batch'
              }).catch(() => {});
              continue;
            }
            throw err;
          }

          const sheetResult = await googleSheetsService.addContact({
            name,
            phoneNumber,
            email,
            syncStatus: 'Synced'
          });

          const newContact = new Contact({
            name,
            phoneNumber,
            email,
            syncStatus: 'Synced',
            source: 'sheets',
            googleContactId: contactResult.contactId,
            sheetRowId: sheetResult.rowId,
            label: 'EDXSO Sync'
          });
          await newContact.save();

          await SyncHistory.create({
            direction: 'batch',
            contactId: newContact._id,
            phoneNumber,
            name,
            status: 'success',
            message: 'Batch synced to Google Contacts and Sheet',
            label: 'EDXSO Sync',
            source: 'batch'
          }).catch(() => {});

          results.push({
            name,
            phoneNumber,
            email,
            status: 'success',
            message: 'Contact synced successfully'
          });
        } catch (error) {
          console.error('Batch item error:', error);
          results.push({
            name,
            phoneNumber,
            email,
            status: 'failed',
            message: error.message || 'Sync failed'
          });
          await SyncHistory.create({
            direction: 'batch',
            phoneNumber,
            name,
            status: 'failed',
            message: error.message,
            source: 'batch'
          }).catch(() => {});
        }
      }

      return successRes(res, 200, results, 'Batch sync completed');
    } catch (error) {
      console.error('Batch sync error:', error);
      return errorRes(res, 500, 'Error during batch sync', error.message);
    }
  }

  async syncSheetToContactsBulk(req, res) {
    try {
      const sheetRows = await googleSheetsService.getContacts();
      const results = { created: 0, skipped: 0, failed: 0, details: [] };

      for (const row of sheetRows) {
        const { rowNumber, name, phoneNumber, email, syncStatus } = row;
        if (!name || !phoneNumber) {
          results.skipped++;
          results.details.push({ rowNumber, name, phoneNumber, status: 'skipped', message: 'Missing name or phone' });
          continue;
        }
        if ((syncStatus || '').toLowerCase() === 'synced') {
          results.skipped++;
          results.details.push({ rowNumber, name, phoneNumber, status: 'skipped', message: 'Already synced' });
          continue;
        }

        const existingDb = await Contact.findOne({ phoneNumber: phoneNumber.trim() });
        if (existingDb) {
          results.skipped++;
          results.details.push({ rowNumber, name, phoneNumber, status: 'skipped', message: 'Contact already exists' });
          await googleSheetsService.updateSyncStatus(rowNumber, 'Synced').catch(() => {});
          continue;
        }

        try {
          const contactResult = await googleContactsService.createContact(
            { name, phoneNumber, email: email || '' },
            'EDXSO Sync'
          );
          const contact = new Contact({
            name,
            phoneNumber,
            email: email || '',
            syncStatus: 'Synced',
            source: 'sheets',
            googleContactId: contactResult.contactId,
            sheetRowId: rowNumber,
            label: 'EDXSO Sync'
          });
          await contact.save();
          await googleSheetsService.updateSyncStatus(rowNumber, 'Synced');
          await SyncHistory.create({
            direction: 'sheets-to-contacts',
            contactId: contact._id,
            phoneNumber,
            name,
            status: 'success',
            message: 'Synced from sheet row to Google Contacts',
            label: 'EDXSO Sync',
            source: 'sheets'
          }).catch(() => {});
          results.created++;
          results.details.push({ rowNumber, name, phoneNumber, status: 'success', message: 'Created in Google Contacts' });
        } catch (err) {
          await googleSheetsService.updateSyncStatus(rowNumber, 'Failed').catch(() => {});
          await SyncHistory.create({
            direction: 'sheets-to-contacts',
            rowNumber,
            phoneNumber,
            name,
            status: 'failed',
            message: err.message,
            source: 'sheets'
          }).catch(() => {});
          results.failed++;
          results.details.push({ rowNumber, name, phoneNumber, status: 'failed', message: err.message || 'Sync failed' });
        }
      }

      return successRes(res, 200, {
        ...results,
        message: `Sheet sync complete: ${results.created} created, ${results.skipped} skipped, ${results.failed} failed.`
      });
    } catch (error) {
      console.error('Sync from sheet error:', error);
      return errorRes(res, 500, 'Error syncing from sheet', error.message);
    }
  }

  async getContacts(req, res) {
    try {
      const contacts = await Contact.find().sort({ createdAt: -1 }).lean();
      const data = contacts.map(c => ({
        _id: c._id,
        name: c.name,
        phoneNumber: c.phoneNumber,
        email: c.email,
        syncStatus: c.syncStatus,
        source: c.source,
        label: c.label,
        sheetRowId: c.sheetRowId || null,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt
      }));
      return successRes(res, 200, data);
    } catch (error) {
      console.error('Get contacts error:', error);
      return errorRes(res, 500, 'Error fetching contacts', error.message);
    }
  }

  async getSyncHistory(req, res) {
    try {
      const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
      const history = await SyncHistory.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      return successRes(res, 200, history);
    } catch (error) {
      console.error('Get sync history error:', error);
      return errorRes(res, 500, 'Error fetching sync history', error.message);
    }
  }

  async deleteContact(req, res) {
    try {
      const { id } = req.params;
      if (!id) return errorRes(res, 400, 'Contact ID is required');

      const contact = await Contact.findById(id);
      if (!contact) return errorRes(res, 404, 'Contact not found');

      if (!contact.sheetRowId) {
        return errorRes(res, 400, 'Contact is not in the sheet. Only contacts in the sheet can be deleted.');
      }

      const { googleContactId, sheetRowId, name, phoneNumber } = contact;

      if (googleContactId) {
        try {
          await googleContactsService.deleteContact(googleContactId);
        } catch (err) {
          console.error('Error deleting from Google Contacts:', err.message);
        }
      }

      if (sheetRowId) {
        try {
          await googleSheetsService.deleteRow(sheetRowId);
        } catch (err) {
          console.error('Error deleting row from sheet:', err.message);
        }
      }

      await Contact.findByIdAndDelete(id);

      await SyncHistory.create({
        direction: 'delete',
        phoneNumber,
        name,
        status: 'success',
        message: 'Contact deleted from app, sheet, and Google Contacts',
        source: 'manual'
      }).catch(() => {});

      return successRes(res, 200, null, 'Contact deleted successfully');
    } catch (error) {
      console.error('Delete contact error:', error);
      return errorRes(res, 500, 'Error deleting contact', error.message);
    }
  }

  async deleteByRows(req, res) {
    try {
      const { rowNumbers } = req.body;
      if (!rowNumbers || !Array.isArray(rowNumbers)) {
        return errorRes(res, 400, 'rowNumbers array is required');
      }

      const rows = rowNumbers.map(r => parseInt(r, 10)).filter(n => !isNaN(n) && n > 1);
      if (rows.length === 0) {
        return errorRes(res, 400, 'Provide valid row numbers (e.g. 2, 3, 5). Row 1 is header.');
      }

      const contacts = await Contact.find({ sheetRowId: { $in: rows } }).lean();
      const foundRows = new Set(contacts.map(c => c.sheetRowId));
      const notFound = rows.filter(r => !foundRows.has(r));

      const rowIdsToDelete = [];
      for (const c of contacts) {
        if (c.googleContactId) {
          try {
            await googleContactsService.deleteContact(c.googleContactId);
          } catch (err) {
            console.error('Error deleting contact from Google:', err.message);
          }
        }
        if (c.sheetRowId) rowIdsToDelete.push(c.sheetRowId);
        await Contact.findByIdAndDelete(c._id);

        await SyncHistory.create({
          direction: 'delete',
          phoneNumber: c.phoneNumber,
          name: c.name,
          status: 'success',
          message: `Deleted by row ${c.sheetRowId}`,
          source: 'manual'
        }).catch(() => {});
      }

      if (rowIdsToDelete.length > 0) {
        try {
          await googleSheetsService.deleteRows(rowIdsToDelete);
        } catch (err) {
          console.error('Error deleting rows from sheet:', err.message);
        }
      }

      let message;
      if (contacts.length === 0) {
        message = notFound.length > 0
          ? `No contacts found for row(s) ${notFound.join(', ')}.`
          : 'No contacts to delete.';
      } else {
        message = `Deleted ${contacts.length} contact(s) from row(s) ${rowIdsToDelete.join(', ')}.`;
        if (notFound.length > 0) {
          message += ` Row(s) ${notFound.join(', ')} not found in app.`;
        }
      }

      return successRes(res, 200, {
        deleted: contacts.length,
        notFound,
        message
      });
    } catch (error) {
      console.error('Delete by rows error:', error);
      return errorRes(res, 500, 'Error deleting by rows', error.message);
    }
  }

  async deleteAllFromSheet(req, res) {
    try {
      const contacts = await Contact.find({ sheetRowId: { $ne: null } }).lean();
      const rowIdsToDelete = [];

      for (const c of contacts) {
        if (c.googleContactId) {
          try {
            await googleContactsService.deleteContact(c.googleContactId);
          } catch (err) {
            console.error('Error deleting contact from Google:', err.message);
          }
        }
        if (c.sheetRowId) rowIdsToDelete.push(c.sheetRowId);
        await Contact.findByIdAndDelete(c._id);

        await SyncHistory.create({
          direction: 'delete',
          phoneNumber: c.phoneNumber,
          name: c.name,
          status: 'success',
          message: `Deleted all from sheet`,
          source: 'manual'
        }).catch(() => {});
      }

      if (rowIdsToDelete.length > 0) {
        try {
          await googleSheetsService.deleteRows(rowIdsToDelete);
        } catch (err) {
          console.error('Error deleting rows from sheet:', err.message);
        }
      }

      return successRes(res, 200, {
        deleted: contacts.length,
        message: `Deleted ${contacts.length} contact(s) from app, sheet, and Google Contacts. Only synced contacts were removed.`
      });
    } catch (error) {
      console.error('Delete all from sheet error:', error);
      return errorRes(res, 500, 'Error deleting all from sheet', error.message);
    }
  }

  async syncDeletionsFromSheet(req, res) {
    try {
      const sheetRows = await googleSheetsService.getContacts();
      const sheetPhones = new Set(
        sheetRows.map(r => (r.phoneNumber || '').trim()).filter(Boolean)
      );

      const dbContacts = await Contact.find().lean();
      const toDelete = dbContacts.filter(
        c => !sheetPhones.has((c.phoneNumber || '').trim())
      );

      for (const c of toDelete) {
        if (c.googleContactId) {
          try {
            await googleContactsService.deleteContact(c.googleContactId);
          } catch (err) {
            console.error('Error deleting contact from Google:', err.message);
          }
        }
        await Contact.findByIdAndDelete(c._id);
      }

      return successRes(res, 200, {
        deleted: toDelete.length,
        message: `Synced deletions from sheet: ${toDelete.length} contact(s) removed.`
      });
    } catch (error) {
      console.error('Sync deletions from sheet error:', error);
      return errorRes(res, 500, 'Error syncing deletions from sheet', error.message);
    }
  }

  async syncDeletionsFromContacts(req, res) {
    try {
      const syncContacts = await googleContactsService.getContactsByLabel('EDXSO Sync');
      const incomingContacts = await googleContactsService.getContactsByLabel('EDXSO Incoming');
      const googleResourceNames = new Set([
        ...syncContacts.map(p => p.resourceName).filter(Boolean),
        ...incomingContacts.map(p => p.resourceName).filter(Boolean)
      ]);

      const dbContacts = await Contact.find({ googleContactId: { $ne: null } }).lean();
      const toDelete = dbContacts.filter(
        c => c.googleContactId && !googleResourceNames.has(c.googleContactId)
      );

      const rowIdsToDelete = [];
      for (const c of toDelete) {
        if (c.sheetRowId) rowIdsToDelete.push(c.sheetRowId);
        await Contact.findByIdAndDelete(c._id);
      }

      if (rowIdsToDelete.length > 0) {
        try {
          await googleSheetsService.deleteRows(rowIdsToDelete);
        } catch (err) {
          console.error('Error deleting rows from sheet:', err.message);
        }
      }

      return successRes(res, 200, {
        deleted: toDelete.length,
        message: `Synced deletions from Google Contacts: ${toDelete.length} contact(s) removed.`
      });
    } catch (error) {
      console.error('Sync deletions from contacts error:', error);
      return errorRes(res, 500, 'Error syncing deletions from contacts', error.message);
    }
  }

  async pollContactsChanges(req, res) {
    try {
      const incomingContacts = await googleContactsService.getContactsByLabel('EDXSO Incoming');
      const synced = [];
      const skipped = [];

      for (const person of incomingContacts) {
        const name = person.names?.[0]?.displayName || person.names?.[0]?.givenName || '';
        const phoneNumber = (person.phoneNumbers?.[0]?.value || '').trim();
        const email = (person.emailAddresses?.[0]?.value || '').trim();
        const resourceName = person.resourceName || null;

        if (!phoneNumber) continue;

        const result = await syncIncomingContactToSheet(resourceName, name, phoneNumber, email);
        if (result.skipped) {
          skipped.push({ name, phoneNumber, reason: result.reason });
        } else if (result.contact) {
          synced.push({ name, phoneNumber, _id: result.contact._id });
        }
      }

      return successRes(res, 200, {
        synced: synced.length,
        skipped: skipped.length,
        syncedContacts: synced,
        message: `Processed ${incomingContacts.length} contact(s): ${synced.length} synced, ${skipped.length} skipped.`
      });
    } catch (error) {
      console.error('Poll contacts error:', error);
      return errorRes(res, 500, 'Error polling contacts', error.message);
    }
  }
}

module.exports = new SyncController();
