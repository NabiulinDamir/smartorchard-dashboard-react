import { createMockData } from '../mocks/seed.js';

export const STORAGE_KEY = 'smartorchard-dashboard-react-v1';

// This is the only persistence boundary. Replace it with an API adapter later.
export function loadMockData(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY));
    if (value?.schema === 1 && value.gardens?.length && value.crops?.length
      && ['observations', 'zones', 'schedules', 'expenses'].every(key => Array.isArray(value[key]))
      && value.gardens.every(garden => Array.isArray(garden.trees) && value.crops.some(crop => crop.id === garden.cropId))) return value;
  } catch { /* Missing or damaged local mock state falls back to a fresh dataset. */ }
  return createMockData();
}
export function saveMockData(data, storage = globalThis.localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}
