import axios from 'axios';
import { getApiBaseUrl } from './axiosInstance';

const inflightRequests = new Map();
const STORAGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const getStorageKey = (kind, collegeId) => `public_form_opts_${kind}_${collegeId}`;

export const readCachedPublicOptions = (kind, collegeId) => {
  if (!collegeId) return null;
  try {
    const raw = sessionStorage.getItem(getStorageKey(kind, collegeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data && (Date.now() - parsed.at) < STORAGE_TTL_MS) {
      return parsed.data;
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
  return null;
};

export const fetchPublicFormOptions = (kind, collegeId) => {
  if (!collegeId) return Promise.reject(new Error('Invalid college ID'));
  const key = `${kind}:${collegeId}`;
  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const endpoint = kind === 'teacher'
    ? `/teachers/public/${collegeId}/form-options`
    : `/admissions/public/${collegeId}/form-options`;

  const promise = axios
    .get(`${getApiBaseUrl()}${endpoint}`)
    .then((res) => {
      const data = res.data || {};
      try {
        sessionStorage.setItem(getStorageKey(kind, collegeId), JSON.stringify({ at: Date.now(), data }));
      } catch {
        // Ignore storage errors
      }
      return data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
};

/**
 * Kick off public form options fetch as soon as the app bundle loads
 * so `/public/admission/:id` and `/public/teacher/:id` don't wait for React mount.
 */
export const prefetchPublicFormFromUrl = () => {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname || '';
  const admissionMatch = path.match(/^\/public\/admission\/([^/]+)/);
  if (admissionMatch) {
    fetchPublicFormOptions('admission', admissionMatch[1]).catch(() => {});
    return;
  }
  const teacherMatch = path.match(/^\/public\/teacher\/([^/]+)/);
  if (teacherMatch) {
    fetchPublicFormOptions('teacher', teacherMatch[1]).catch(() => {});
  }
};
