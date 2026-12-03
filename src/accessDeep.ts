import { isArray, isMap, isPlainObject, isSet } from './is.js';

type Path = (string | number)[];

const nthKey = (collection: Map<any, any> | Set<any>, n: number): any => {
  if (n > collection.size) throw new Error('index out of bounds');
  for (const key of collection.keys()) {
    if (!(n-- > 0)) return key;
  }
  return undefined;
};

// A Map takes two path segments: the row, then 0 for its key or anything else for its value.
const entryPart = (map: Map<any, any>, row: number, part: string | number) => {
  const key = nthKey(map, row);
  return +part === 0 ? key : map.get(key);
};

// In the order they are reported when a path holds more than one.
const forbidden = ['__proto__', 'prototype', 'constructor'];

function validatePath(path: Path) {
  for (const key of forbidden) {
    if (path.includes(key)) {
      throw new Error(key + ' is not allowed as a property');
    }
  }
}

export const getDeep = (object: any, path: Path): any => {
  validatePath(path);

  for (let i = 0; i < path.length; i++) {
    const key = path[i];
    object = isSet(object)
      ? nthKey(object, +key)
      : isMap(object)
      ? entryPart(object, +key, path[++i])
      : object[key];
  }

  return object;
};

/**
 * Follows `path` up to its last key (for a Map its last two): what that key is read from, and the
 * keys left. A value that is no container keeps its place while the keys below it are skipped.
 */
export const holderOf = (holder: any, path: Path): [any, Path] => {
  validatePath(path);

  const last = path.length - 1;
  let i = 0;
  for (; i < last; i++) {
    const key = path[i];
    if (isArray(holder)) {
      holder = holder[+key];
    } else if (isPlainObject(holder)) {
      holder = holder[key];
    } else if (isSet(holder)) {
      holder = nthKey(holder, +key);
    } else if (isMap(holder)) {
      if (i === last - 1) break;
      holder = entryPart(holder, +key, path[++i]);
    }
  }

  return [holder, path.slice(i)];
};

export const setDeep = (
  object: any,
  path: Path,
  mapper: (v: any) => any
): any => {
  const [parent] = holderOf(object, path);
  const last = path.length - 1;
  if (last < 0) return mapper(object);

  const lastKey = path[last];
  if (isArray(parent)) {
    parent[+lastKey] = mapper(parent[+lastKey]);
  } else if (isPlainObject(parent)) {
    parent[lastKey] = mapper(parent[lastKey]);
  }
  // Not else-if: through its prototype chain an array can be a Set or a Map as well.
  if (isSet(parent)) {
    const old = nthKey(parent, +lastKey);
    const value = mapper(old);
    if (old !== value) {
      const values = [...parent];
      values[+lastKey] = value;
      parent.clear();
      values.forEach(v => parent.add(v));
    }
  }
  if (isMap(parent)) {
    const key = nthKey(parent, +path[last - 1]);
    if (+lastKey !== 0) {
      parent.set(key, mapper(parent.get(key)));
    } else {
      const newKey = mapper(key);
      if (newKey !== key) {
        const entries = [...parent];
        parent.clear();
        entries.forEach(([k, v]) => parent.set(k === key ? newKey : k, v));
      }
    }
  }

  return object;
};
