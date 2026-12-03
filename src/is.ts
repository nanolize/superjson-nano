export const isUndefined = (payload: any): payload is undefined =>
  payload === undefined;

export const isNull = (payload: any): payload is null => payload === null;

export const isPlainObject = (
  payload: any
): payload is { [key: string]: any } => {
  if (typeof payload !== 'object' || !payload || payload === Object.prototype)
    return false;
  const prototype = Object.getPrototypeOf(payload);
  return !prototype || prototype === Object.prototype;
};

export const isArray = (payload: any): payload is any[] =>
  Array.isArray(payload);

export const isString = (payload: any): payload is string =>
  typeof payload === 'string';

export const isNumber = (payload: any): payload is number =>
  typeof payload === 'number' && !isNaN(payload);

export const isBoolean = (payload: any): payload is boolean =>
  typeof payload === 'boolean';

export const isRegExp = (payload: any): payload is RegExp =>
  payload instanceof RegExp;

export const isMap = (payload: any): payload is Map<any, any> =>
  payload instanceof Map;

export const isSet = (payload: any): payload is Set<any> =>
  payload instanceof Set;

// An object or function tagged "Symbol" through @@toStringTag counts as a symbol too.
export const isSymbol = (payload: any): payload is symbol =>
  typeof payload === 'symbol' ||
  ((typeof payload === 'object' || typeof payload === 'function') &&
    payload?.[Symbol.toStringTag] === 'Symbol');

export const isDate = (payload: any): payload is Date =>
  payload instanceof Date && !isNaN(payload.valueOf());

export const isPrimitive = (
  payload: any
): payload is boolean | null | undefined | number | string | symbol =>
  payload == null ||
  isBoolean(payload) ||
  isNumber(payload) ||
  isString(payload) ||
  isSymbol(payload);

export const isTypedArray = (payload: any): payload is ArrayBufferView =>
  ArrayBuffer.isView(payload) && !(payload instanceof DataView);

export const isURL = (payload: any): payload is URL =>
  typeof URL !== 'undefined' && payload instanceof URL;
