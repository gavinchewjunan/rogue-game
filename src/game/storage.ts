// Only rotate a readable primary. A corrupt primary must never evict a good backup.
export function readSlot<T>(key: string, valid: (value: T) => boolean): T | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null") as T;
    return value && valid(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeSlot<T>(key: string, value: T, valid: (value: T) => boolean) {
  try {
    const data = JSON.stringify(value);
    if (!valid(JSON.parse(data))) return false;
    const previous = localStorage.getItem(key);
    if (previous === data) return true;
    if (previous && readSlot(key, valid)) localStorage.setItem(key + "-backup", previous);
    localStorage.setItem(key, data);
    return true;
  } catch {
    return false;
  }
}
