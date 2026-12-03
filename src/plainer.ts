import { isArray, isMap, isPlainObject, isPrimitive, isSet } from './is.js';
import { escapeKey, parsePath, stringifyPath } from './pathstringifier.js';
import {
  isJSONPrimitive,
  transformValue,
  untransformValue,
} from './transformer.js';
import { getDeep, holderOf, setDeep } from './accessDeep.js';
import type SuperJSON from './index.js';
import type {
  MinimisedTree,
  ReferentialEqualityAnnotations,
  SuperJSONResult,
  Tree,
  TypeAnnotation,
} from './types.js';

type Annotation = Tree<TypeAnnotation>;

// The annotations below a container that has none itself stay unflattened: a list of escaped key
// and Annotation or such a list, in turn. Its second element is an array, an Annotation's never.
const isNested = (annotations: any[]) => isArray(annotations[1]);

interface Step {
  up: Step | null;
  key: string;
}

/** The first visit of a non-primitive: its path, the later visits and what it gave. */
interface Visit extends Step {
  again: Step[] | undefined;
  done: boolean;
  value: any;
  /** An Annotation, a nested list or undefined. */
  annotations: any;
}

interface Context {
  superJson: SuperJSON;
  dedupe: boolean;
  seen: Map<unknown, Visit>;
  /** Annotations of the value the last `walk` call returned. */
  annotations: any;
}

const isArrayIndex = (key: string) =>
  '' + (+key >>> 0) === key && key !== '4294967295';

// Gives the keys the order an object would have given them had every level been flattened into
// its parent in turn: at each level the directly annotated array indices come first.
function flatten(
  nested: any[],
  prefix: string,
  out: Record<string, Annotation>
) {
  for (let i = 0; i < nested.length; i += 2) {
    const child = nested[i + 1];
    if (!isNested(child) && isArrayIndex(nested[i])) {
      out[prefix + nested[i]] = child;
    }
  }
  for (let i = 0; i < nested.length; i += 2) {
    const child = nested[i + 1];
    if (isNested(child)) flatten(child, prefix + nested[i] + '.', out);
    else if (!isArrayIndex(nested[i])) out[prefix + nested[i]] = child;
  }

  return out;
}

function walk(object: any, ctx: Context, up: Step | null, key: string): any {
  ctx.annotations = undefined;
  const jsonPrimitive = isJSONPrimitive(object);
  // Read for every value: a getter of the input may register a class or transformer mid-walk.
  if (
    jsonPrimitive &&
    ctx.superJson.classRegistry.size === 0 &&
    ctx.superJson.customTransformerRegistry.size === 0
  ) {
    return object;
  }

  let visit: Visit | undefined;
  if (!isPrimitive(object)) {
    const first = ctx.seen.get(object);
    if (first) {
      (first.again ??= []).push({ up, key });
      // An unfinished first visit is an ancestor, so this closes a cycle.
      if (ctx.dedupe || !first.done) return null;

      ctx.annotations = first.annotations;
      return first.value;
    }

    visit = {
      up,
      key,
      again: undefined,
      done: false,
      value: undefined,
      annotations: undefined,
    };
    ctx.seen.set(object, visit);
  }

  // No built-in rule can match an object or array that has one of these prototypes.
  const plain =
    isPlainObject(object) ||
    (isArray(object) && Object.getPrototypeOf(object) === Array.prototype);
  const transformed = transformValue(
    object,
    ctx.superJson,
    plain || jsonPrimitive
  );
  let value = transformed ? transformed.value : object;
  let annotations: any = transformed && [transformed.type];

  if (
    plain ||
    isArray(object) ||
    isMap(object) ||
    isSet(object) ||
    object instanceof Error ||
    transformed?.type[0] === 'class'
  ) {
    const source = transformed?.value ?? object;
    const step = visit ?? { up, key };
    value = isArray(source) ? [] : {};
    let inner: any[] | undefined;

    for (const index of Object.keys(source)) {
      if (
        index === '__proto__' ||
        index === 'constructor' ||
        index === 'prototype'
      ) {
        throw new Error(
          `Detected property ${index}. This is a prototype pollution risk, please remove it from your object.`
        );
      }

      value[index] = walk(source[index], ctx, step, index);
      if (ctx.annotations) (inner ??= []).push(escapeKey(index), ctx.annotations);
    }

    if (inner) {
      annotations = transformed
        ? [transformed.type, flatten(inner, '', {})]
        : inner;
    }
  }

  if (visit) {
    visit.done = true;
    visit.value = value;
    visit.annotations = annotations;
  }
  ctx.annotations = annotations;
  return value;
}

const pathOf = (step: Step) => {
  const path: string[] = [];
  for (; step.up; step = step.up) path.push(step.key);
  return path.reverse();
};

/** Adds to `identities` the paths of each object met more than once, the first visit first. */
export const walker = (
  object: any,
  identities: Map<any, any[][]>,
  superJson: SuperJSON,
  dedupe: boolean
): { transformedValue: any; annotations?: MinimisedTree<TypeAnnotation> } => {
  const ctx: Context = {
    superJson,
    dedupe,
    seen: new Map(),
    annotations: undefined,
  };
  const transformedValue = walk(object, ctx, null, '');
  const annotations = ctx.annotations;

  ctx.seen.forEach((visit, value) => {
    if (visit.again) identities.set(value, [visit, ...visit.again].map(pathOf));
  });

  return {
    transformedValue,
    annotations:
      annotations && isNested(annotations)
        ? flatten(annotations, '', {})
        : annotations,
  };
};

export function generateReferentialEqualityAnnotations(
  identities: Map<any, string[][]>,
  dedupe: boolean
): ReferentialEqualityAnnotations | undefined {
  const result: Record<string, string[]> = {};
  let rootPaths: string[] | undefined;

  identities.forEach(paths => {
    if (paths.length < 2) return;

    // Deduping keeps only the first visit, so that one has to stay the representative.
    if (!dedupe) paths = [...paths].sort((a, b) => a.length - b.length);

    const [representative, ...identical] = paths;
    if (representative.length === 0) rootPaths = identical.map(stringifyPath);
    else result[stringifyPath(representative)] = identical.map(stringifyPath);
  });

  const others = Object.keys(result).length > 0;
  return rootPaths
    ? others
      ? [rootPaths, result]
      : [rootPaths]
    : others
    ? result
    : undefined;
}

export function applyAnnotations(
  plain: any,
  { values, referentialEqualities, v = 0 }: NonNullable<SuperJSONResult['meta']>,
  superJson: SuperJSON
) {
  const legacyPaths = v < 1;

  // `path` starts at `holder`. `failure` is what made an enclosing path unusable: every annotation
  // below reports that one, and only when it is its turn to be applied.
  const annotate = (
    holder: any,
    path: (string | number)[],
    tree: MinimisedTree<TypeAnnotation>,
    failure?: unknown
  ): any => {
    if (!tree) return holder;

    const below = isArray(tree) ? tree[1] : tree;
    if (below) {
      let at: ReturnType<typeof holderOf> = [undefined, []];
      if (!failure) {
        try {
          at = holderOf(holder, path);
        } catch (e) {
          failure = e;
        }
      }
      for (const key of Object.keys(below)) {
        annotate(
          at[0],
          at[1].concat(parsePath(key, legacyPaths)),
          below[key],
          failure
        );
      }
    }

    if (isArray(tree)) {
      if (failure) throw failure;
      return setDeep(holder, path, value =>
        untransformValue(value, tree[0], superJson)
      );
    }
    return holder;
  };
  plain = annotate(plain, [], values);

  const link = (object: any, identicalPaths: string[]) =>
    identicalPaths
      .map(path => parsePath(path, legacyPaths))
      .forEach(path => {
        plain = setDeep(plain, path, () => object);
      });
  const linkAll = (equalities: Record<string, string[]>) => {
    for (const path of Object.keys(equalities)) {
      link(getDeep(plain, parsePath(path, legacyPaths)), equalities[path]);
    }
  };

  if (isArray(referentialEqualities)) {
    // One path at a time: a path that cannot be parsed leaves the ones before it applied.
    const root = referentialEqualities[0];
    root.forEach(path => {
      plain = setDeep(plain, parsePath(path, legacyPaths), () => plain);
    });
    if (referentialEqualities[1]) linkAll(referentialEqualities[1]);
  } else if (referentialEqualities) {
    linkAll(referentialEqualities);
  }

  return plain;
}
