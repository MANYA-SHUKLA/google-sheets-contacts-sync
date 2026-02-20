const { google } = require('googleapis');
const googleAuth = require('../utils/googleAuth');

const LABELS = {
  SYNC: 'EDXSO Sync',
  INCOMING: 'EDXSO Incoming'
};

class GoogleContactsService {
  constructor() {
    this.people = null;
  }

  _getPeople() {
    if (!this.people) {
      this.people = google.people({ version: 'v1', auth: googleAuth.getAuthClient() });
    }
    return this.people;
  }

  async findContactByPhone(phoneNumber) {
    try {
      const normalized = (phoneNumber || '').replace(/\D/g, '');
      if (!normalized) return null;
      const people = this._getPeople();
      const response = await people.people.searchContacts({
        query: phoneNumber,
        readMask: 'names,phoneNumbers',
        pageSize: 10
      });
      const results = response.data.results || [];
      for (const r of results) {
        const person = r.person;
        const phones = (person.phoneNumbers || []).map(p => (p.value || '').replace(/\D/g, ''));
        if (phones.some(p => p && (p.includes(normalized) || normalized.includes(p)))) {
          return person;
        }
      }
      return null;
    } catch (error) {
      if (error.code === 404 || (error.message && error.message.includes('not found'))) return null;
      console.error('Error finding contact by phone:', error.message);
      return null;
    }
  }

  async createContact(contactData, label = LABELS.SYNC) {
    try {
      const existing = await this.findContactByPhone(contactData.phoneNumber);
      if (existing) {
        const err = new Error('Contact with this phone number already exists in Google Contacts');
        err.duplicate = true;
        throw err;
      }

      const people = this._getPeople();
      const groupResourceName = await this.getOrCreateGroup(label);

      const response = await people.people.createContact({
        requestBody: {
          names: [
            {
              givenName: contactData.name,
              displayName: contactData.name
            }
          ],
          phoneNumbers: [
            {
              value: contactData.phoneNumber,
              type: 'mobile'
            }
          ],
          emailAddresses: contactData.email ? [
            {
              value: contactData.email,
              type: 'work'
            }
          ] : [],
          memberships: [
            {
              contactGroupMembership: {
                contactGroupResourceName: groupResourceName
              }
            }
          ]
        }
      });

      return {
        success: true,
        contactId: response.data.resourceName,
        contact: response.data
      };
    } catch (error) {
      console.error('Error creating contact:', error.message);
      throw error;
    }
  }

  async getOrCreateGroup(groupName) {
    try {
      const people = this._getPeople();
      const listResponse = await people.contactGroups.list({ pageSize: 100 });
      const existingGroup = listResponse.data.contactGroups?.find(
        g => g.name === groupName && g.groupType === 'USER_CONTACT_GROUP'
      );

      if (existingGroup) {
        return existingGroup.resourceName;
      }

      const newGroup = await people.contactGroups.create({
        requestBody: {
          contactGroup: {
            name: groupName
          }
        }
      });
      return newGroup.data.resourceName;
    } catch (error) {
      console.error('Error getting/creating group:', error.message);
      throw error;
    }
  }

  async deleteContact(resourceName) {
    try {
      if (!resourceName || !resourceName.startsWith('people/')) {
        throw new Error('Invalid contact resource name');
      }
      const people = this._getPeople();
      await people.people.deleteContact({
        resourceName
      });
      return { success: true };
    } catch (error) {
      if (error.code === 404 || error.message?.includes('not found')) {
        return { success: true, alreadyDeleted: true };
      }
      console.error('Error deleting contact:', error.message);
      throw error;
    }
  }

  async getContactsByLabel(label) {
    try {
      const people = this._getPeople();
      const listResponse = await people.contactGroups.list({ pageSize: 100 });
      const targetGroup = listResponse.data.contactGroups?.find(
        g => g.name === label && g.groupType === 'USER_CONTACT_GROUP'
      );

      if (!targetGroup) {
        return [];
      }

      const groupResponse = await people.contactGroups.get({
        resourceName: targetGroup.resourceName,
        maxMembers: 100
      });

      const memberResourceNames = groupResponse.data.memberResourceNames || [];
      if (memberResourceNames.length === 0) {
        return [];
      }

      const batchResponse = await people.people.getBatchGet({
        resourceNames: memberResourceNames,
        personFields: 'names,phoneNumbers,emailAddresses,memberships'
      });

      const contacts = [];
      const responses = batchResponse.data.responses || [];
      for (const r of responses) {
        if (r.person) contacts.push(r.person);
      }
      return contacts;
    } catch (error) {
      console.error('Error getting contacts by label:', error.message);
      throw error;
    }
  }
}

module.exports = new GoogleContactsService();
