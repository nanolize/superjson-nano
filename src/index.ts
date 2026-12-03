import { Class, JSONValue, SuperJSONResult, SuperJSONValue } from './types.js';
import {
  ClassRegistry,
  type CustomTransfomer,
  CustomTransformerRegistry,
  Registry,
  type RegisterOptions,
} from './registry.js';
import {
  applyAnnotations,
  generateReferentialEqualityAnnotations,
  walker,
} from './plainer.js';
import { isArray } from './is.js';

// Clones arrays and plain objects (enumerable own keys and symbols, never `__proto__`) and keeps
// every other value by reference, as `copy` of copy-anything 4 does.
function copy(target: any): any {
  if (typeof target !== 'object' || target === null) return target;

  // Only a @@toStringTag can make an object report another type than the one it has.
  const tag =
    Symbol.toStringTag in target && Object.prototype.toString.call(target);
  if (tag ? tag === '[object Array]' : isArray(target)) return target.map(copy);

  const prototype = Object.getPrototypeOf(target);
  if (
    (tag && tag !== '[object Object]') ||
    prototype !== Object.prototype ||
    prototype.constructor !== Object
  ) {
    return target;
  }

  const result: any = {};
  for (const key of Object.keys(target)) {
    if (key !== '__proto__') result[key] = copy(target[key]);
  }
  for (const symbol of Object.getOwnPropertySymbols(target)) {
    if (Object.prototype.propertyIsEnumerable.call(target, symbol)) {
      result[symbol] = copy(target[symbol]);
    }
  }

  return result;
}

const bound = [
  'serialize',
  'deserialize',
  'stringify',
  'parse',
  'registerClass',
  'registerSymbol',
  'registerCustom',
  'allowErrorProps',
] as const;

export default class SuperJSON {
  /** With dedupe, only the first of referentially equal objects is serialized; the others become `null`. */
  private readonly dedupe: boolean;

  constructor({ dedupe = false }: { dedupe?: boolean } = {}) {
    this.dedupe = dedupe;
  }

  serialize(object: SuperJSONValue): SuperJSONResult {
    const identities = new Map<any, string[][]>();
    const { transformedValue, annotations } = walker(
      object,
      identities,
      this,
      this.dedupe
    );
    const equalities = generateReferentialEqualityAnnotations(
      identities,
      this.dedupe
    );

    const res: SuperJSONResult = { json: transformedValue };
    if (annotations || equalities) {
      res.meta = {
        ...(annotations && { values: annotations }),
        ...(equalities && { referentialEqualities: equalities }),
        v: 1,
      };
    }

    return res;
  }

  deserialize<T = unknown>(
    payload: SuperJSONResult,
    options?: { inPlace?: boolean }
  ): T {
    const { json, meta } = payload;
    const result = options?.inPlace ? json : copy(json);

    return meta ? applyAnnotations(result, meta, this) : result;
  }

  stringify(object: SuperJSONValue): string {
    return JSON.stringify(this.serialize(object));
  }

  parse<T = unknown>(string: string): T {
    return this.deserialize(JSON.parse(string), { inPlace: true });
  }

  readonly classRegistry = new ClassRegistry();
  registerClass(v: Class, options?: RegisterOptions | string) {
    this.classRegistry.register(v, options);
  }

  readonly symbolRegistry = new Registry<Symbol>(s => s.description ?? '');
  registerSymbol(v: Symbol, identifier?: string) {
    this.symbolRegistry.register(v, identifier);
  }

  readonly customTransformerRegistry = new CustomTransformerRegistry();
  registerCustom<I, O extends JSONValue>(
    transformer: Omit<CustomTransfomer<I, O>, 'name'>,
    name: string
  ) {
    this.customTransformerRegistry.register({ name, ...transformer });
  }

  readonly allowedErrorProps: string[] = [];
  allowErrorProps(...props: string[]) {
    this.allowedErrorProps.push(...props);
  }

  private static defaultInstance = new SuperJSON();
  static serialize: SuperJSON['serialize'];
  static deserialize: SuperJSON['deserialize'];
  static stringify: SuperJSON['stringify'];
  static parse: SuperJSON['parse'];
  static registerClass: SuperJSON['registerClass'];
  static registerSymbol: SuperJSON['registerSymbol'];
  static registerCustom: SuperJSON['registerCustom'];
  static allowErrorProps: SuperJSON['allowErrorProps'];
}

const defaultInstance: any = SuperJSON['defaultInstance'];
for (const name of bound) {
  SuperJSON[name] = defaultInstance[name].bind(defaultInstance);
}

// Not `export type`: a per-file transpiler then keeps both names on the module object.
export { SuperJSON, SuperJSONResult, SuperJSONValue };

export const {
  serialize,
  deserialize,
  stringify,
  parse,
  registerClass,
  registerCustom,
  registerSymbol,
  allowErrorProps,
} = SuperJSON;
