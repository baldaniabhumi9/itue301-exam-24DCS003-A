import NodeCache from 'node-cache';

export const DOCTORS_CACHE_KEY = 'doctors:all';
export const doctorCache = new NodeCache({ stdTTL: 60 });
