export type Class = { new (...args: any[]): any };

export type JSONValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | JSONValue[]
  | { [key: string]: JSONValue };

// Instances of any class are accepted, so no narrower type than `any` describes the input.
export type SuperJSONValue = any;

export type TypeAnnotation =
  | 'undefined'
  | 'bigint'
  | 'Date'
  | 'Error'
  | 'regexp'
  | 'set'
  | 'map'
  | 'number'
  | 'URL'
  | ['typed-array' | 'class' | 'symbol' | 'custom', string];

export type Tree<T> = [T] | [T, Record<string, Tree<T>>];

export type MinimisedTree<T> = Tree<T> | Record<string, Tree<T>> | undefined;

// A leading array holds the paths that are identical to the root.
export type ReferentialEqualityAnnotations =
  | Record<string, string[]>
  | [string[]]
  | [string[], Record<string, string[]>];

export interface SuperJSONResult {
  json: JSONValue;
  meta?: {
    values?: MinimisedTree<TypeAnnotation>;
    referentialEqualities?: ReferentialEqualityAnnotations;
    v?: number;
  };
}
