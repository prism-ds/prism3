/**
 * Token objects are keyed by the names a designer typed, and a name may match something every JavaScript object already
 * has (`constructor`, `toString`, `__proto__`). A plain read then finds that, and a plain write to `__proto__` adds no
 * key at all, so the token goes missing. These read and write an object's own keys only.
 */
type Keyed = Record<string, any>;

/** What `target` itself holds under `key`, or undefined. */
export const ownValue = (target: Keyed, key: string): any =>
  Object.prototype.hasOwnProperty.call(target, key) ? target[key] : undefined;

/** Puts `value` under `key` on `target` itself, whatever the name is. */
export const setOwn = (target: Keyed, key: string, value: unknown): void => {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
};

/** A shallow copy holding every key `source` itself holds. */
export const copyOwn = (source: Keyed): any => {
  const copy: Keyed = {};
  Object.keys(source).forEach(key => setOwn(copy, key, source[key]));
  return copy;
};
