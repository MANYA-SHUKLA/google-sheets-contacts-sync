const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');

router.post('/sheets-to-contacts', syncController.syncSheetToContacts);
router.post('/sync-from-sheet', syncController.syncSheetToContactsBulk);
router.post('/batch-sync', syncController.batchSyncSheetsToContacts);
router.post('/contacts-to-sheets', syncController.syncContactsToSheet);
router.get('/poll-contacts', syncController.pollContactsChanges);
router.get('/contacts', syncController.getContacts);
router.get('/history', syncController.getSyncHistory);
router.delete('/contacts/:id', syncController.deleteContact);
router.post('/delete-by-rows', syncController.deleteByRows);
router.post('/delete-all-from-sheet', syncController.deleteAllFromSheet);
router.post('/sync-deletions-from-sheet', syncController.syncDeletionsFromSheet);
router.post('/sync-deletions-from-contacts', syncController.syncDeletionsFromContacts);

module.exports = router;