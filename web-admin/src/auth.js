// Lightweight Firebase Auth client using the public Identity Toolkit REST API.
// Avoids bundling the full Firebase JS SDK while obtaining real Firebase ID tokens
// verified by the backend's FirebaseAuthenticationFilter.

const SESSION_KEY = 'afora_admin_auth_session_v1';
const FIREBASE_API_KEY = import.meta.env.VITE_FIREBASE_API_KEY || '';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function notifyUnauthorized() {
  clearSession();
  if (typeof unauthorizedHandler === 'function') {
    unauthorizedHandler();
  }
}

export function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.idToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getIdToken() {
  return getSession()?.idToken || null;
}

export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function signInAdmin(email, password) {
  if (!FIREBASE_API_KEY) {
    throw new Error('VITE_FIREBASE_API_KEY is not configured in web-admin environment.');
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Sign-in failed: ${code}`);
  }

  const session = {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    email: data.email,
    localId: data.localId,
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
  };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function signOutAdmin() {
  clearSession();
}
