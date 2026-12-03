import type { Class, JSONValue } from './types.js';

export class Registry<T> {
  private readonly values = new Map<string, T>();
  private readonly identifiers = new Map<T, string>();

  constructor(private readonly generateIdentifier: (v: T) => string) {}

  register(value: T, identifier?: string): void {
    if (this.identifiers.get(value)) return;

    identifier ||= this.generateIdentifier(value);
    this.values.set(identifier, value);
    this.identifiers.set(value, identifier);
  }

  clear(): void {
    this.values.clear();
    this.identifiers.clear();
  }

  get size(): number {
    return this.identifiers.size;
  }

  getIdentifier(value: T) {
    return this.identifiers.get(value);
  }

  getValue(identifier: string) {
    return this.values.get(identifier);
  }
}

export interface RegisterOptions {
  identifier?: string;
  allowProps?: string[];
}

export class ClassRegistry extends Registry<Class> {
  private readonly allowedProps = new Map<Class, string[]>();

  constructor() {
    super(c => c.name);
  }

  register(value: Class, options?: string | RegisterOptions): void {
    if (typeof options === 'object') {
      if (options.allowProps) this.allowedProps.set(value, options.allowProps);
      options = options.identifier;
    }
    super.register(value, options);
  }

  getAllowedProps(value: Class): string[] | undefined {
    return this.allowedProps.get(value);
  }
}

export interface CustomTransfomer<I, O extends JSONValue> {
  name: string;
  isApplicable: (v: any) => v is I;
  serialize: (v: I) => O;
  deserialize: (v: O) => I;
}

export class CustomTransformerRegistry {
  private readonly byName: Record<string, CustomTransfomer<any, any>> = {};
  // In the key order of `byName`, which is what decides between two applicable transformers.
  private ordered: CustomTransfomer<any, any>[] = [];

  register<I, O extends JSONValue>(transformer: CustomTransfomer<I, O>) {
    this.byName[transformer.name] = transformer;
    this.ordered = Object.values(this.byName);
  }

  get size(): number {
    return this.ordered.length;
  }

  findApplicable(v: any): CustomTransfomer<any, any> | undefined {
    // Not `this.ordered` in the loop: an isApplicable that registers must not change this search.
    const transformers = this.ordered;
    let i = 0;
    while (i < transformers.length && !transformers[i].isApplicable(v)) i++;
    return transformers[i];
  }

  findByName(name: string) {
    return this.byName[name];
  }
}
