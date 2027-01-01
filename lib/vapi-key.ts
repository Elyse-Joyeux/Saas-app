// A learner's own Vapi public key ("bring your own key").
// It is kept only in this browser (localStorage) and never sent to Mentoro's
// servers. Vapi public keys are made for browsers, so this is their normal use.

const STORAGE_KEY = "mentoro:vapi-public-key";
export const VAPI_KEY_EVENT = "mentoro:vapi-key-changed";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidVapiPublicKey(value: string) {
  return UUID.test(value.trim());
}

export function getOwnVapiKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value && isValidVapiPublicKey(value) ? value : null;
  } catch {
    return null;
  }
}

export function setOwnVapiKey(value: string | null) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, value.trim());
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or storage blocked: the key just won't be remembered.
  }
  window.dispatchEvent(new Event(VAPI_KEY_EVENT));
}

// For useSyncExternalStore: re-read when the key changes in this or another tab.
export function subscribeOwnVapiKey(onChange: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) onChange(); };
  window.addEventListener(VAPI_KEY_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(VAPI_KEY_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
