import { syncProgress } from '../auth/authStore';

export const PROGRESS_UPDATED_EVENT = 'physics-progress-updated';

/** Persist the browser working record and its current user's snapshot together. */
export function writeProgress(key: string, value: string) {
  localStorage.setItem(key, value);
  syncProgress();
  window.dispatchEvent(new Event(PROGRESS_UPDATED_EVENT));
}
