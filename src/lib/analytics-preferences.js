// Same-origin, local flags only. Never infer the owner from a URL or an IP.
const key = 'cc:analytics-excluded';

export function visitMode(view) {
  if (view.navigator.webdriver === true) return 'automated';
  try {
    if (view.localStorage.getItem(key) === '1') return 'browser';
    if (view.sessionStorage.getItem(key) === '1') return 'tab';
    return 'standard';
  } catch {
    // An unreadable preference is not permission to measure.
    return 'unavailable';
  }
}

export function setVisitMode(view, mode) {
  try {
    if (mode === 'browser') {
      view.localStorage.setItem(key, '1');
    } else if (mode === 'tab' && visitMode(view) === 'standard') {
      view.sessionStorage.setItem(key, '1');
    } else if (mode === 'standard') {
      view.sessionStorage.removeItem(key);
      view.localStorage.removeItem(key);
    } else {
      return false;
    }
    return visitMode(view) === mode;
  } catch {
    return false;
  }
}

// Stop already-open tabs too. After an opt-out, never resume on an old
// document. A normal navigation after restoring the preference starts fresh.
export function visitGuard(view, measurementId) {
  const flag = 'ga-disable-' + measurementId;
  const allowed = () => {
    if (view[flag] === true) return false;
    if (visitMode(view) === 'standard') return true;
    view[flag] = true;
    return false;
  };
  view.addEventListener('storage', (event) => {
    if (event.key === key && event.newValue === '1') view[flag] = true;
  });
  view.addEventListener('pageshow', allowed);
  view.document.addEventListener('visibilitychange', allowed);
  return allowed;
}
