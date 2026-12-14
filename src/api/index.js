/**
 * Single entry point for data access. Components never touch localStorage
 * or fetch directly — they call `api.*`, so the backend is swappable.
 */
import { localAdapter } from './localAdapter';
import { createHttpAdapter } from './httpAdapter';

const API_URL = import.meta.env.VITE_API_URL;

export const api = API_URL ? createHttpAdapter(API_URL) : localAdapter;
export const isLocalMode = !API_URL;
