import {
  isArray,
  isDate,
  isMap,
  isRegExp,
  isSet,
  isSymbol,
  isTypedArray,
  isUndefined,
  isURL,
} from './is.js';
import { parseISOString, toISOString } from './date.js';
import type SuperJSON from './index.js';
import type { TypeAnnotation } from './types.js';

/** A value JSON keeps as it is: null, a string, a boolean or a finite number other than -0. */
export const isJSONPrimitive = (value: any): boolean =>
  value === null ||
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  (typeof value === 'number' && isFinite(value) && !Object.is(value, -0));

// forEach on purpose: holes are skipped, and a value that is no array fails as a TypeError.
const assignProps = (target: any, source: any, allowedProps: string[]) => {
  allowedProps.forEach(prop => {
    target[prop] = source[prop];
  });
  return target;
};

interface Rule {
  type: TypeAnnotation;
  applies: (v: any) => boolean;
  transform: (v: any, superJson: SuperJSON) => any;
  untransform: (v: any, superJson: SuperJSON) => any;
}

const rule = (
  type: TypeAnnotation,
  applies: Rule['applies'],
  transform: Rule['transform'],
  untransform: Rule['untransform']
): Rule => ({ type, applies, transform, untransform });

// Tried in this order, after the registered classes, symbols, custom transformers and typed arrays.
const rules = [
  rule('undefined', isUndefined, () => null, () => undefined),
  rule('bigint', v => typeof v === 'bigint', String, v => {
    if (typeof BigInt !== 'undefined') return BigInt(v);

    console.error('Please add a BigInt polyfill.');
    return v;
  }),
  rule('Date', isDate, toISOString, parseISOString),
  rule(
    'Error',
    v => v instanceof Error,
    (v, superJson) =>
      assignProps(
        {
          name: v.name,
          message: v.message,
          ...('cause' in v && { cause: v.cause }),
        },
        v,
        superJson.allowedErrorProps
      ),
    (v, superJson) => {
      const error =
        'cause' in v
          ? new Error(v.message, { cause: v.cause })
          : new Error(v.message);
      error.name = v.name;
      error.stack = v.stack;
      return assignProps(error, v, superJson.allowedErrorProps);
    }
  ),
  rule(
    'regexp',
    isRegExp,
    v => '' + v,
    regex =>
      new RegExp(
        regex.slice(1, regex.lastIndexOf('/')),
        regex.slice(regex.lastIndexOf('/') + 1)
      )
  ),
  rule('set', isSet, v => [...v.values()], v => new Set(v)),
  rule('map', isMap, v => [...v.entries()], v => new Map(v)),
  rule(
    'number',
    v => typeof v === 'number' && !isJSONPrimitive(v),
    v => (Object.is(v, -0) ? '-0' : '' + v),
    Number
  ),
  rule('URL', isURL, String, v => new URL(v)),
];

const rulesByType: Record<string, Rule> = {};
for (const r of rules) rulesByType[r.type as string] = r;

const typedArrays: Record<string, any> = {};
for (const constructor of [
  Int8Array,
  Uint8Array,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
  Uint8ClampedArray,
]) {
  typedArrays[constructor.name] = constructor;
}

// Their elements are bigints, which travel as strings.
const bigIntTypedArrays: Record<string, any> = {};
if (typeof BigInt64Array !== 'undefined') {
  bigIntTypedArrays[BigInt64Array.name] = BigInt64Array;
}
if (typeof BigUint64Array !== 'undefined') {
  bigIntTypedArrays[BigUint64Array.name] = BigUint64Array;
}

const typedArrayFrom = (v: any, name: string) => {
  const bigIntCtor = bigIntTypedArrays[name];
  if (bigIntCtor) return new bigIntCtor(v.map((n: any) => BigInt(n)));

  const ctor = typedArrays[name];
  if (!ctor) throw new Error('Trying to deserialize unknown typed array');
  // Covers the elements stored as 'NaN', 'Infinity', '-Infinity' and '-0'.
  return new ctor(v.map((n: any) => +n));
};

/** `registeredOnly` skips the built-in rules, which is right for values none of them can match. */
export const transformValue = (
  value: any,
  superJson: SuperJSON,
  registeredOnly = false
): { value: any; type: TypeAnnotation } | undefined => {
  const { classRegistry, symbolRegistry, customTransformerRegistry } = superJson;

  const classIdentifier =
    classRegistry.size > 0 &&
    value?.constructor &&
    classRegistry.getIdentifier(value.constructor);
  if (classIdentifier) {
    const allowedProps = classRegistry.getAllowedProps(value.constructor);
    return {
      value: allowedProps ? assignProps({}, value, allowedProps) : { ...value },
      type: ['class', classIdentifier],
    };
  }

  if (symbolRegistry.size > 0 && isSymbol(value)) {
    const identifier = symbolRegistry.getIdentifier(value);
    if (identifier) {
      return { value: value.description, type: ['symbol', identifier] };
    }
  }

  const transformer =
    customTransformerRegistry.size > 0 &&
    customTransformerRegistry.findApplicable(value);
  if (transformer) {
    return {
      value: transformer.serialize(value),
      type: ['custom', transformer.name],
    };
  }

  if (registeredOnly) return undefined;

  if (isTypedArray(value)) {
    return {
      // JSON has no bigint, NaN, infinity or -0, so those elements become strings.
      value: [...(value as any)].map(n =>
        isJSONPrimitive(n) ? n : Object.is(n, -0) ? '-0' : '' + n
      ),
      type: ['typed-array', value.constructor.name],
    };
  }

  for (const r of rules) {
    if (r.applies(value)) {
      return { value: r.transform(value, superJson), type: r.type };
    }
  }

  return undefined;
};

export const untransformValue = (
  json: any,
  type: TypeAnnotation,
  superJson: SuperJSON
): any => {
  if (isArray(type)) {
    const [kind, name] = type;
    if (kind === 'symbol') {
      const symbol = superJson.symbolRegistry.getValue(name);
      if (!symbol) throw new Error('Trying to deserialize unknown symbol');
      return symbol;
    }

    if (kind === 'class') {
      const clazz = superJson.classRegistry.getValue(name);
      if (!clazz) {
        throw new Error(
          `Trying to deserialize unknown class '${name}' - check https://github.com/blitz-js/superjson/issues/116#issuecomment-773996564`
        );
      }
      return Object.assign(Object.create(clazz.prototype), json);
    }

    if (kind === 'custom') {
      const transformer = superJson.customTransformerRegistry.findByName(name);
      if (!transformer) {
        throw new Error('Trying to deserialize unknown custom value');
      }
      return transformer.deserialize(json);
    }

    if (kind === 'typed-array') return typedArrayFrom(json, name);
  } else {
    const transformation = rulesByType[type];
    if (transformation) return transformation.untransform(json, superJson);
  }

  throw new Error('Unknown transformation: ' + type);
};
