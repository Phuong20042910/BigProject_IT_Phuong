import { readFileSync } from 'node:fs';
import { transaction } from '../db/database.js';
import { insertEvent } from '../modules/catalog.js';

const samples = JSON.parse(readFileSync(new URL('./event-samples.json', import.meta.url), 'utf8'));

export function seedSampleEvents(db) {
  return transaction(db, async connection => {
    let inserted = 0;
    for (const event of samples) {
      if (await insertEvent(connection, event, { id: event.id, skipExisting: true })) inserted++;
    }
    return { inserted, skipped: samples.length - inserted };
  });
}
