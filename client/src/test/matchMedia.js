// Test utility: a small fake for window.matchMedia that supports live changes.
export const MOBILE_QUERY = '(max-width: 767px)';

const registry = new Map();

function entry(query) {
  if (!registry.has(query)) {
    registry.set(query, { matches: false, listeners: new Set() });
  }
  return registry.get(query);
}

export function installMatchMedia() {
  window.matchMedia = (query) => {
    const state = entry(query);
    return {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addEventListener: (type, cb) => {
        if (type === 'change') state.listeners.add(cb);
      },
      removeEventListener: (type, cb) => {
        if (type === 'change') state.listeners.delete(cb);
      },
      addListener: (cb) => state.listeners.add(cb),
      removeListener: (cb) => state.listeners.delete(cb),
      dispatchEvent: () => true,
    };
  };
}

export function resetMatchMedia() {
  registry.clear();
  installMatchMedia();
}

export function setMediaMatches(query, matches) {
  const state = entry(query);
  state.matches = matches;
  for (const listener of [...state.listeners]) {
    listener({ matches, media: query });
  }
}

export function setMobile(matches) {
  setMediaMatches(MOBILE_QUERY, matches);
}

export function listenerCount(query) {
  return entry(query).listeners.size;
}
