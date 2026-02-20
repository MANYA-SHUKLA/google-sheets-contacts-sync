const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  email: {
    type: String,
    default: ''
  },
  syncStatus: {
    type: String,
    enum: ['Synced', 'Failed', 'Pending'],
    default: 'Pending'
  },
  source: {
    type: String,
    enum: ['sheets', 'contacts', 'manual'],
    default: 'manual'
  },
  googleContactId: {
    type: String,
    default: null
  },
  sheetRowId: {
    type: Number,
    default: null
  },
  label: {
    type: String,
    default: 'EDXSO Sync'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

contactSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Contact', contactSchema);