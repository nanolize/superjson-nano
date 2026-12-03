export const escapeKey = (key: string) =>
  key.indexOf('\\') < 0 && key.indexOf('.') < 0
    ? key
    : key.replace(/[\\.]/g, '\\$&');

export const stringifyPath = (path: string[]) =>
  path.map(key => escapeKey(String(key))).join('.');

// Legacy (v0) paths only escape dots, so a backslash before anything else is a literal one.
export const parsePath = (string: string, legacyPaths: boolean) => {
  const result: string[] = [];
  if (typeof string === 'string' && !string.includes('\\')) {
    // Several times faster in V8 than String#split for the short keys paths have.
    let start = 0;
    for (let dot = string.indexOf('.'); dot >= 0; dot = string.indexOf('.', start)) {
      result.push(string.slice(start, dot));
      start = dot + 1;
    }
    result.push(string.slice(start));
    return result;
  }

  let segment = '';
  for (let i = 0; i < string.length; i++) {
    const char = string.charAt(i);
    const next = string.charAt(i + 1);
    if (char === '\\' && (next === '.' || (next === '\\' && !legacyPaths))) {
      segment += next;
      i++;
    } else if (char === '\\' && !legacyPaths) {
      throw Error('invalid path');
    } else if (char === '.') {
      result.push(segment);
      segment = '';
    } else {
      segment += char;
    }
  }
  result.push(segment);

  return result;
};
