export function asset(file) {
  return globalThis.lastCallOfflineArt?.[file] ?? `${import.meta.env.BASE_URL}art/${file}`;
}
