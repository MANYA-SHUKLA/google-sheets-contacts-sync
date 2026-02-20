const mongoose = require('mongoose');

const syncHistorySchema = new mongoose.Schema({
  direction: {
    type: String,
    enum: ['sheets-to-contacts', 'contacts-to-sheets', 'batch', 'delete'],
    required: true
  },
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    default: null
  },
  phoneNumber: { type: String, default: null },
  name: { type: String, default: null },
  status: {
    type: String,
    enum: ['success', 'failed', 'skipped'],
    required: true
  },
  message: { type: String, default: null },
  label: { type: String, default: null },
  source: { type: String, enum: ['sheets', 'contacts', 'batch', 'manual'], default: null },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('SyncHistory', syncHistorySchema);
