import axiosInstance from './axiosInstance';

const ME_CACHE_TTL_MS = 120 * 1000; // 2 minutes
let cachedMe = null;
let cachedAt = 0;
let cachedToken = null;
let inflightMePromise = null;

/**
 * Deduplicated, short-TTL fetch for `/college-admin/me?lite=1` shared across
 * Layout, Header, and SocketContext so mount/navigation never fires duplicate requests.
 */
export const fetchMeLite = async (forceRefresh = false) => {
  const token = localStorage.getItem('admin_token') || '';
  if (!token) return null;

  if (token !== cachedToken) {
    cachedMe = null;
    cachedAt = 0;
    inflightMePromise = null;
    cachedToken = token;
  }

  if (!forceRefresh && cachedMe && (Date.now() - cachedAt) < ME_CACHE_TTL_MS) {
    return cachedMe;
  }

  if (inflightMePromise) {
    return inflightMePromise;
  }

  inflightMePromise = axiosInstance
    .get('/college-admin/me', { params: { lite: 1 } })
    .then((res) => {
      cachedMe = res.data || null;
      cachedAt = Date.now();
      return cachedMe;
    })
    .finally(() => {
      inflightMePromise = null;
    });

  return inflightMePromise;
};

export const clearMeCache = () => {
  cachedMe = null;
  cachedAt = 0;
  cachedToken = null;
  inflightMePromise = null;
};
