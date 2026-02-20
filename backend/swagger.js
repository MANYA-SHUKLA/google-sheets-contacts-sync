const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Google Sheets & Contacts Sync API',
    description: 'Two-way sync between Google Sheets and Google Contacts. EDXSO Sync / EDXSO Incoming labels supported. APIs: Health, Sync (add/sync), Contacts (list/delete), History.',
    version: '1.0.0',
    contact: { name: 'MANYA SHUKLA' },
  },
  tags: [
    { name: 'Health', description: 'Server health check' },
    { name: 'Sync', description: 'Add and sync contacts (Sheets ↔ Contacts)' },
    { name: 'Contacts', description: 'List and delete contacts' },
    { name: 'History', description: 'Sync history' },
  ],
  servers: [
    { url: 'http://localhost:5001', description: 'Local' },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['Health'],
        responses: {
          200: {
            description: 'Server is running',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'OK' },
                    message: { type: 'string', example: 'Server is running' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/sync/sheets-to-contacts': {
      post: {
        summary: 'Sync one contact: Sheets → Google Contacts',
        description: 'Creates a contact in Google Contacts (EDXSO Sync) and adds a row to the sheet. Saves to MongoDB.',
        tags: ['Sync'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'phoneNumber'],
                properties: {
                  name: { type: 'string', example: 'MANYA SHUKLA' },
                  phoneNumber: { type: 'string', example: '8005586588' },
                  email: { type: 'string', example: 'shuklamanya99@gmail.com' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Contact synced successfully',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessWithContact' },
              },
            },
          },
          400: { description: 'Validation or duplicate error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/contacts-to-sheets': {
      post: {
        summary: 'Sync one contact: Google Contacts → Sheet',
        description: 'Adds contact to the sheet and creates in Google Contacts under EDXSO Incoming. Saves to MongoDB.',
        tags: ['Sync'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'phoneNumber'],
                properties: {
                  name: { type: 'string', example: 'MANYA SHUKLA' },
                  phoneNumber: { type: 'string', example: '8005586588' },
                  email: { type: 'string', example: 'shuklamanya99@gmail.com' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Contact synced to sheet',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessWithContact' },
              },
            },
          },
          400: { description: 'Duplicate or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/sync-from-sheet': {
      post: {
        summary: 'Sync from sheet to Google Contacts (bulk)',
        description: 'Reads the Google Sheet, creates Google Contacts (EDXSO Sync) for rows that are not yet synced, updates Sync Status.',
        tags: ['Sync'],
        responses: {
          200: {
            description: 'Bulk sync result',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        created: { type: 'number' },
                        skipped: { type: 'number' },
                        failed: { type: 'number' },
                        details: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              rowNumber: { type: 'number' },
                              name: { type: 'string' },
                              phoneNumber: { type: 'string' },
                              status: { type: 'string', enum: ['success', 'skipped', 'failed'] },
                              message: { type: 'string' },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/batch-sync': {
      post: {
        summary: 'Batch sync: multiple contacts to Google Contacts',
        description: 'Creates each contact in Google Contacts (EDXSO Sync) and adds rows to the sheet. Returns per-contact status.',
        tags: ['Sync'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['contacts'],
                properties: {
                  contacts: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['name', 'phoneNumber'],
                      properties: {
                        name: { type: 'string' },
                        phoneNumber: { type: 'string' },
                        email: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Batch result with per-contact status',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    message: { type: 'string' },
                    data: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          name: { type: 'string' },
                          phoneNumber: { type: 'string' },
                          email: { type: 'string' },
                          status: { type: 'string', enum: ['success', 'failed', 'skipped'] },
                          message: { type: 'string' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Invalid request', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/poll-contacts': {
      get: {
        summary: 'Sync incoming from Google Contacts',
        description: 'Fetches contacts from EDXSO Incoming label and adds new ones to the sheet and MongoDB (no duplicates).',
        tags: ['Sync'],
        responses: {
          200: {
            description: 'Poll result',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        synced: { type: 'number' },
                        skipped: { type: 'number' },
                        syncedContacts: { type: 'array' },
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/contacts/{id}': {
      delete: {
        summary: 'Delete a contact',
        description: 'Deletes contact from app, Google Contacts, and Google Sheet. Only contacts that are in the sheet (have sheetRowId) can be deleted.',
        tags: ['Contacts'],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'MongoDB contact _id' },
        ],
        responses: {
          200: { description: 'Contact deleted successfully' },
          400: { description: 'Contact not in the sheet', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          404: { description: 'Contact not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/delete-all-from-sheet': {
      post: {
        summary: 'Delete all contacts in the sheet',
        description: 'Deletes all synced contacts from app, Google Sheet, and Google Contacts (EDXSO Sync / EDXSO Incoming only). Does not touch other Gmail contacts.',
        tags: ['Contacts'],
        responses: {
          200: {
            description: 'Deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        deleted: { type: 'number' },
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/delete-by-rows': {
      post: {
        summary: 'Delete contacts by sheet row numbers',
        description: 'Deletes contacts from MongoDB, Google Contacts, and Sheet. Only contacts in the sheet (with sheetRowId) can be deleted. Row 1 is header.',
        tags: ['Contacts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rowNumbers'],
                properties: {
                  rowNumbers: {
                    type: 'array',
                    items: { type: 'integer' },
                    example: [2, 3, 5]
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Deleted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        deleted: { type: 'number' },
                        notFound: { type: 'array', items: { type: 'integer' } },
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Invalid request' },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/sync-deletions-from-sheet': {
      post: {
        summary: 'Sync deletions from Sheet',
        description: 'Removes contacts from app and Google Contacts if they were deleted from the Sheet.',
        tags: ['Sync'],
        responses: {
          200: {
            description: 'Deletions synced',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        deleted: { type: 'number' },
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/sync-deletions-from-contacts': {
      post: {
        summary: 'Sync deletions from Google Contacts',
        description: 'Removes contacts from app and Sheet if they were deleted from Google Contacts.',
        tags: ['Sync'],
        responses: {
          200: {
            description: 'Deletions synced',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        deleted: { type: 'number' },
                        message: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/contacts': {
      get: {
        summary: 'Get all contacts',
        description: 'Returns all contacts from MongoDB, sorted by createdAt descending.',
        tags: ['Contacts'],
        responses: {
          200: {
            description: 'List of contacts',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Contact' },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/api/sync/history': {
      get: {
        summary: 'Get sync history',
        description: 'Returns recent sync history entries from MongoDB.',
        tags: ['History'],
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 }, description: 'Max number of entries (capped at 100)' },
        ],
        responses: {
          200: {
            description: 'Sync history list',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          _id: { type: 'string' },
                          direction: { type: 'string', enum: ['sheets-to-contacts', 'contacts-to-sheets', 'batch', 'delete'] },
                          status: { type: 'string', enum: ['success', 'failed', 'skipped'] },
                          message: { type: 'string' },
                          name: { type: 'string' },
                          phoneNumber: { type: 'string' },
                          createdAt: { type: 'string', format: 'date-time' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          500: { description: 'Server error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
  },
  components: {
    schemas: {
      Contact: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          phoneNumber: { type: 'string' },
          email: { type: 'string' },
          syncStatus: { type: 'string', enum: ['Synced', 'Failed', 'Pending'] },
          source: { type: 'string', enum: ['sheets', 'contacts', 'manual'] },
          label: { type: 'string' },
          sheetRowId: { type: 'integer', nullable: true, description: 'Sheet row number (null if not in sheet)' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      SuccessWithContact: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/Contact' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          error: { type: 'string' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;
