import {
  JS_ARRAY_METHODS,
  JS_BUILTINS_ALL,
  JS_CANVAS2D_METHODS,
  JS_CANVAS_ELEMENT_METHODS,
  JS_CLASSLIST_METHODS,
  JS_CONSTRUCTORS,
  JS_DATE_METHODS,
  JS_ELEMENT_METHODS,
  JS_ERROR_METHODS,
  JS_ERRORS,
  JS_EVENT_METHODS,
  JS_MAP_METHODS,
  JS_MODULES,
  JS_NUMBER_METHODS,
  JS_PROMISE_METHODS,
  JS_REGEXP_METHODS,
  JS_RESPONSE_METHODS,
  JS_SET_METHODS,
  JS_STRING_METHODS,
  JS_STYLE_PROPS,
  JS_URLSEARCHPARAMS_METHODS,
  JS_URL_METHODS,
} from './jsCatalog';
import {
  PY_BUILTINS_ALL,
  PY_CLOCK_METHODS,
  PY_COUNTER_METHODS,
  PY_DATETIME_METHODS,
  PY_DEQUE_METHODS,
  PY_DICT_METHODS,
  PY_EVENT_METHODS,
  PY_EXCEPTIONS,
  PY_FILE_METHODS,
  PY_FLOAT_METHODS,
  PY_FONT_METHODS,
  PY_INT_METHODS,
  PY_LIST_METHODS,
  PY_MATCH_METHODS,
  PY_MODULES,
  PY_PATH_METHODS,
  PY_RECT_METHODS,
  PY_SET_METHODS,
  PY_STRING_METHODS,
  PY_SURFACE_METHODS,
  PY_TIMEDELTA_METHODS,
  PY_TOP_LEVEL_MODULES,
  PY_TUPLE_METHODS,
  type RawSuggestionEntry,
  type SuggestionKind,
} from './pythonCatalog';

export type { SuggestionKind };
export type EditorLanguage = 'python' | 'javascript';

export interface CodeSuggestion {
  label: string;
  insertText: string;
  /** Offset from start of insertText where caret should land. Defaults to insertText.length */
  cursorOffset?: number;
  kind: SuggestionKind;
  signature?: string;
  returnType?: string;
  detail: string;
}

export interface SuggestionQueryResult {
  items: CodeSuggestion[];
  replaceStart: number;
  replaceEnd: number;
  trigger: 'dot' | 'identifier' | 'import' | 'manual';
}

function toSuggestion(entry: RawSuggestionEntry): CodeSuggestion {
  if (entry.hasArgs) {
    return {
      label: entry.label,
      insertText: `${entry.label}()`,
      cursorOffset: entry.label.length + 1,
      kind: entry.kind,
      signature: entry.signature ?? `${entry.label}(…)`,
      returnType: entry.returnType,
      detail: entry.detail,
    };
  }
  if (entry.zeroArgsCall) {
    return {
      label: entry.label,
      insertText: `${entry.label}()`,
      cursorOffset: entry.label.length + 2,
      kind: entry.kind,
      signature: entry.signature ?? `${entry.label}()`,
      returnType: entry.returnType,
      detail: entry.detail,
    };
  }
  return {
    label: entry.label,
    insertText: entry.label,
    cursorOffset: entry.label.length,
    kind: entry.kind,
    signature: entry.signature ?? entry.label,
    returnType: entry.returnType,
    detail: entry.detail,
  };
}

// (JavaScript & DOM catalogs live in ./jsCatalog.ts; Python & Pygame catalogs live in ./pythonCatalog.ts)

// ============================================================================
// PYTHON STATIC ANALYSIS: IMPORTS, CLASSES, TYPES, LOCALS (NO AI)
// ============================================================================

/** Detect whether the caret sits inside a single-line comment or string literal */
function isInsideStringOrComment(
  code: string,
  cursorPos: number,
  language: EditorLanguage
): boolean {
  const lineStart = code.lastIndexOf('\n', cursorPos - 1) + 1;
  const linePrefix = code.slice(lineStart, cursorPos);

  let quote: string | null = null;
  for (let i = 0; i < linePrefix.length; i++) {
    const ch = linePrefix[i];
    const next = linePrefix[i + 1];

    if (quote) {
      if (ch === '\\') {
        i++; // skip escaped char
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (language === 'python' && ch === '#') {
      return true;
    }
    if (language === 'javascript' && ch === '/' && next === '/') {
      return true;
    }
    if (
      ch === '"' ||
      ch === "'" ||
      (language === 'javascript' && ch === '`')
    ) {
      quote = ch;
    }
  }

  return quote !== null;
}

interface PythonImportContext {
  /** Maps alias or local module name -> canonical module path (e.g. pg -> pygame) */
  moduleAliases: Map<string, string>;
  /** Direct imported symbols from `from X import a, b as c` */
  importedSymbols: RawSuggestionEntry[];
  /** Imported symbols that themselves act as module-like namespaces (e.g. `from datetime import datetime`) */
  importedModuleRefs: Map<string, string>;
}

function parsePythonImports(code: string): PythonImportContext {
  const moduleAliases = new Map<string, string>();
  const importedSymbols: RawSuggestionEntry[] = [];
  const importedModuleRefs = new Map<string, string>();
  const lines = code.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;

    // `import pygame as pg, math`
    const impMatch = line.match(/^import\s+(.+)$/);
    if (impMatch) {
      const specs = impMatch[1].split(',');
      for (const spec of specs) {
        const part = spec.trim();
        const aliasMatch = part.match(
          /^([A-Za-z_][\w.]*)\s+as\s+([A-Za-z_]\w*)$/
        );
        if (aliasMatch) {
          const [, modName, alias] = aliasMatch;
          moduleAliases.set(alias, modName);
          importedSymbols.push({
            label: alias,
            kind: 'module',
            detail: `Imported alias for ${modName}`,
          });
        } else if (/^[A-Za-z_][\w.]*$/.test(part)) {
          moduleAliases.set(part, part);
        }
      }
      continue;
    }

    // `from math import sqrt, pi as PI` or `from pygame import draw as d`
    const fromMatch = line.match(/^from\s+([A-Za-z_][\w.]*)\s+import\s+(.+)$/);
    if (fromMatch) {
      const modName = fromMatch[1];
      const modCatalog = PY_MODULES[modName] ?? [];
      const specs = fromMatch[2].replace(/[()]/g, '').split(',');

      for (const spec of specs) {
        const part = spec.trim();
        if (!part || part === '*') {
          if (part === '*') {
            importedSymbols.push(...modCatalog);
          }
          continue;
        }
        const aliasMatch = part.match(/^([A-Za-z_]\w*)\s+as\s+([A-Za-z_]\w*)$/);
        const origName = aliasMatch ? aliasMatch[1] : part;
        const localName = aliasMatch ? aliasMatch[2] : part;
        if (!/^[A-Za-z_]\w*$/.test(localName)) continue;

        const fullModPath = `${modName}.${origName}`;
        if (PY_MODULES[fullModPath]) {
          importedModuleRefs.set(localName, fullModPath);
        }

        const found = modCatalog.find((e) => e.label === origName);
        if (found) {
          importedSymbols.push({
            ...found,
            label: localName,
            signature:
              localName !== origName && found.signature
                ? found.signature.replace(origName, localName)
                : found.signature,
            detail:
              localName !== origName
                ? `${found.detail} (from ${modName}.${origName})`
                : found.detail,
          });
        } else {
          importedSymbols.push({
            label: localName,
            kind: 'variable',
            detail: `Imported from ${modName}`,
          });
        }
      }
    }
  }

  return { moduleAliases, importedSymbols, importedModuleRefs };
}

interface ParsedPythonClass {
  name: string;
  startLine: number;
  endLine: number;
  initParams: string;
  members: RawSuggestionEntry[];
}

function parsePythonClasses(code: string): ParsedPythonClass[] {
  const lines = code.split('\n');
  const classes: ParsedPythonClass[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const classMatch = line.match(/^(\s*)class\s+([A-Za-z_]\w*)\s*(?:\([^)]*\))?\s*:/);
    if (!classMatch) continue;

    const baseIndent = classMatch[1].length;
    const className = classMatch[2];
    const seen = new Set<string>();
    const members: RawSuggestionEntry[] = [];
    let initParams = '';
    let endLine = lines.length - 1;

    for (let j = i + 1; j < lines.length; j++) {
      const sub = lines[j];
      if (sub.trim() === '' || sub.trim().startsWith('#')) continue;
      const indent = sub.length - sub.trimStart().length;
      if (indent <= baseIndent) {
        endLine = j - 1;
        break;
      }

      // Methods defined on the class
      const defMatch = sub.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/);
      if (defMatch) {
        const methodName = defMatch[1];
        const rawParams = defMatch[2].trim();
        const withoutSelf = rawParams
          .replace(/^self\s*,?\s*/, '')
          .replace(/^cls\s*,?\s*/, '')
          .trim();

        if (methodName === '__init__') {
          initParams = withoutSelf;
        } else if (!seen.has(methodName)) {
          seen.add(methodName);
          members.push({
            label: methodName,
            kind: 'method',
            hasArgs: withoutSelf.length > 0,
            zeroArgsCall: withoutSelf.length === 0,
            signature: `${methodName}(${withoutSelf})`,
            detail: `Method of ${className}`,
          });
        }
      }

      // Attributes assigned to `self.attr = ...`
      const attrMatch = sub.match(/\bself\.([A-Za-z_]\w*)\s*(?::[^=]+)?=/);
      if (attrMatch) {
        const attrName = attrMatch[1];
        if (!seen.has(attrName)) {
          seen.add(attrName);
          members.push({
            label: attrName,
            kind: 'property',
            detail: `Attribute of ${className}`,
          });
        }
      }
    }

    classes.push({
      name: className,
      startLine: i,
      endLine,
      initParams,
      members,
    });
  }

  return classes;
}

type InferredPyType =
  | 'string'
  | 'list'
  | 'dict'
  | 'set'
  | 'tuple'
  | 'int'
  | 'float'
  | 'file'
  | 'match'
  | 'datetime'
  | 'timedelta'
  | 'path'
  | 'counter'
  | 'deque'
  | 'surface'
  | 'rect'
  | 'clock'
  | 'font'
  | 'event'
  | `class:${string}`;

function mapAnnotationToPyType(
  annotationRaw: string,
  classNames: Set<string>
): InferredPyType | null {
  const ann = annotationRaw.trim().replace(/^typing\./, '');
  const base = ann.split('[')[0].trim();
  if (base === 'str') return 'string';
  if (base === 'list' || base === 'List') return 'list';
  if (base === 'dict' || base === 'Dict') return 'dict';
  if (base === 'set' || base === 'Set' || base === 'frozenset') return 'set';
  if (base === 'tuple' || base === 'Tuple') return 'tuple';
  if (base === 'int') return 'int';
  if (base === 'float') return 'float';
  if (base === 'Path') return 'path';
  if (base === 'Counter') return 'counter';
  if (base === 'deque') return 'deque';
  if (base === 'datetime' || base === 'date') return 'datetime';
  if (base === 'timedelta') return 'timedelta';
  if (base === 'Surface' || base === 'pygame.Surface') return 'surface';
  if (base === 'Rect' || base === 'pygame.Rect') return 'rect';
  if (base === 'Clock') return 'clock';
  if (base === 'Font') return 'font';
  if (base === 'Event') return 'event';
  if (classNames.has(base)) return `class:${base}`;
  return null;
}

function normalizeAliasedExpr(
  expr: string,
  aliases: Map<string, string>
): string {
  let out = expr.trim();
  for (const [alias, canonical] of aliases.entries()) {
    if (alias !== canonical) {
      out = out.replace(new RegExp(`\\b${alias}\\.`, 'g'), `${canonical}.`);
    }
  }
  return out;
}

function inferPythonExprType(
  rhsRaw: string,
  aliases: Map<string, string>,
  classNames: Set<string>,
  knownVars?: Map<string, InferredPyType>
): InferredPyType | null {
  const rhs = normalizeAliasedExpr(rhsRaw, aliases);
  if (!rhs) return null;

  // Chained method return types (check suffix first!)
  if (/\.(strip|lstrip|rstrip|lower|upper|title|capitalize|swapcase|casefold|replace|join|format|removeprefix|removesuffix|read|readline|read_text|strftime|isoformat|ctime|dumps|sub)\s*\([^)]*\)\s*$/.test(rhs)) {
    return 'string';
  }
  if (/\.(split|rsplit|splitlines|readlines|findall|keys|values|items|most_common|listdir|sample|choices)\s*\([^)]*\)\s*$/.test(rhs)) {
    return 'list';
  }
  if (/\.get_rect\s*\([^)]*\)\s*$/.test(rhs)) {
    return 'rect';
  }
  if (/\.render\s*\([^)]*\)\s*$/.test(rhs)) {
    return 'surface';
  }
  if (/\.copy\s*\(\s*\)\s*$/.test(rhs)) {
    const baseVar = rhs.match(/^([A-Za-z_]\w*)\.copy\s*\(\s*\)\s*$/)?.[1];
    if (baseVar && knownVars?.has(baseVar)) {
      return knownVars.get(baseVar) ?? null;
    }
  }

  // Literals & constructors
  if (/^([fFrRbBuU]{0,2}["']|input\s*\(|str\s*\(|chr\s*\(|bin\s*\(|hex\s*\(|oct\s*\(|repr\s*\(|format\s*\(|json\.dumps\s*\()/.test(rhs)) {
    return 'string';
  }
  if (/^(\[|list\s*\(|sorted\s*\(|pygame\.event\.get\s*\()/.test(rhs)) {
    return 'list';
  }
  if (/^(set\s*\(|frozenset\s*\()/.test(rhs)) {
    return 'set';
  }
  if (/^\{/.test(rhs)) {
    // Empty `{}` or dict literal containing `:` -> dict; non-empty `{1, 2}` without `:` -> set
    if (rhs === '{}' || rhs.includes(':')) return 'dict';
    return 'set';
  }
  if (/^(dict\s*\(|collections\.defaultdict\s*\(|defaultdict\s*\(|collections\.OrderedDict\s*\(|OrderedDict\s*\(|vars\s*\(|locals\s*\(|globals\s*\()/.test(rhs)) {
    return 'dict';
  }
  if (/^(tuple\s*\(|divmod\s*\()/.test(rhs) || /^\([^()]*,[^()]*\)$/.test(rhs)) {
    return 'tuple';
  }
  if (/^open\s*\(/.test(rhs)) {
    return 'file';
  }
  if (/^re\.(search|match|fullmatch)\s*\(/.test(rhs)) {
    return 'match';
  }
  if (/^(?:datetime\.)?(datetime|date)\.(now|today|strptime|fromisoformat|fromtimestamp)\s*\(|^(?:datetime\.)?(datetime|date)\s*\(/.test(rhs)) {
    return 'datetime';
  }
  if (/^(?:datetime\.)?timedelta\s*\(/.test(rhs)) {
    return 'timedelta';
  }
  if (/^(?:pathlib\.)?Path\s*\(/.test(rhs)) {
    return 'path';
  }
  if (/^(?:collections\.)?Counter\s*\(/.test(rhs)) {
    return 'counter';
  }
  if (/^(?:collections\.)?deque\s*\(/.test(rhs)) {
    return 'deque';
  }
  if (/^pygame\.(display\.set_mode|display\.get_surface|Surface|image\.load|transform\.(scale|rotate|flip|smoothscale))\s*\(/.test(rhs)) {
    return 'surface';
  }
  if (/^pygame\.Rect\s*\(/.test(rhs)) {
    return 'rect';
  }
  if (/^pygame\.time\.Clock\s*\(/.test(rhs)) {
    return 'clock';
  }
  if (/^pygame\.font\.(SysFont|Font)\s*\(/.test(rhs)) {
    return 'font';
  }
  if (/^pygame\.event\.poll\s*\(/.test(rhs)) {
    return 'event';
  }
  if (/^(int\s*\(|len\s*\(|ord\s*\(|random\.(randint|randrange)\s*\(|math\.(floor|ceil|trunc|factorial|gcd|lcm|isqrt)\s*\()/.test(rhs) || /^-?\d+$/.test(rhs)) {
    return 'int';
  }
  if (/^(float\s*\(|random\.(random|uniform|gauss)\s*\(|math\.(sqrt|sin|cos|tan|log|exp)\s*\(|time\.(time|perf_counter)\s*\()/.test(rhs) || /^-?\d+\.\d+$/.test(rhs)) {
    return 'float';
  }

  // User-defined class constructor: `hero = Hero(...)`
  const ctorMatch = rhs.match(/^([A-Za-z_]\w*)\s*\(/);
  if (ctorMatch && classNames.has(ctorMatch[1])) {
    return `class:${ctorMatch[1]}`;
  }

  // Aliasing an existing known variable
  if (/^[A-Za-z_]\w*$/.test(rhs) && knownVars?.has(rhs)) {
    return knownVars.get(rhs) ?? null;
  }

  return null;
}

function inferPythonVarTypes(
  code: string,
  imports: PythonImportContext,
  classes: ParsedPythonClass[]
): Map<string, InferredPyType> {
  const map = new Map<string, InferredPyType>();
  const classNames = new Set(classes.map((c) => c.name));
  const lines = code.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '');

    // `with open(...) as f:` -> file
    const withOpen = line.match(/^\s*with\s+(.+?)\s+as\s+([A-Za-z_]\w*)\s*:/);
    if (withOpen) {
      const inferred = inferPythonExprType(
        withOpen[1],
        imports.moduleAliases,
        classNames,
        map
      );
      if (inferred) map.set(withOpen[2], inferred);
      continue;
    }

    // `for event in pygame.event.get():` -> event
    const forMatch = line.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+(.+?)\s*:/);
    if (forMatch) {
      const iterExpr = normalizeAliasedExpr(forMatch[2], imports.moduleAliases);
      if (/pygame\.event\.get\s*\(/.test(iterExpr)) {
        map.set(forMatch[1], 'event');
      } else if (/\.readlines\s*\(/.test(iterExpr) || /\.splitlines\s*\(/.test(iterExpr) || /\.split\s*\(/.test(iterExpr)) {
        map.set(forMatch[1], 'string');
      }
      continue;
    }

    // Annotated function params: `def greet(name: str, items: list[int]):`
    const defMatch = line.match(/^\s*(?:async\s+)?def\s+[A-Za-z_]\w*\s*\(([^)]*)\)/);
    if (defMatch) {
      const params = defMatch[1].split(',');
      for (const p of params) {
        const annMatch = p.trim().match(/^\*{0,2}([A-Za-z_]\w*)\s*:\s*([^=]+)/);
        if (annMatch) {
          const mapped = mapAnnotationToPyType(annMatch[2], classNames);
          if (mapped) map.set(annMatch[1], mapped);
        }
      }
      continue;
    }

    // Annotated assignment: `name: str = ...` or `items: list`
    const annAssign = line.match(
      /^\s*([A-Za-z_]\w*)\s*:\s*([^=]+?)(?:\s*=\s*(.+))?$/
    );
    if (annAssign) {
      const [, name, ann, rhs] = annAssign;
      const fromAnn = mapAnnotationToPyType(ann, classNames);
      if (fromAnn) {
        map.set(name, fromAnn);
        continue;
      }
      if (rhs) {
        const fromRhs = inferPythonExprType(rhs, imports.moduleAliases, classNames, map);
        if (fromRhs) map.set(name, fromRhs);
      }
      continue;
    }

    // Plain assignment: `x = expr`
    const assignMatch = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const [, name, rhsRaw] = assignMatch;
      const inferred = inferPythonExprType(
        rhsRaw,
        imports.moduleAliases,
        classNames,
        map
      );
      if (inferred) {
        map.set(name, inferred);
      }
    }
  }

  return map;
}

// ============================================================================
// JAVASCRIPT STATIC ANALYSIS: CLASSES, OBJECTS, TYPES, LOCALS (NO AI)
// ============================================================================

interface ParsedJsClass {
  name: string;
  startLine: number;
  endLine: number;
  ctorParams: string;
  members: RawSuggestionEntry[];
}

function parseJsClasses(code: string): ParsedJsClass[] {
  const lines = code.split('\n');
  const classes: ParsedJsClass[] = [];

  for (let i = 0; i < lines.length; i++) {
    const classMatch = lines[i].match(
      /^\s*(?:export\s+(?:default\s+)?)?class\s+([A-Za-z_$][\w$]*)\s*(?:extends\s+[A-Za-z_$][\w$.]*)?\s*\{/
    );
    if (!classMatch) continue;

    const className = classMatch[1];
    const seen = new Set<string>();
    const members: RawSuggestionEntry[] = [];
    let ctorParams = '';
    let braceDepth = 0;
    let endLine = lines.length - 1;

    for (let j = i; j < lines.length; j++) {
      const clean = lines[j].replace(/\/\/.*$/, '');
      const depthBeforeLine = braceDepth;

      for (const ch of clean) {
        if (ch === '{') braceDepth++;
        else if (ch === '}') braceDepth--;
      }

      if (j > i) {
        // Class method at depth 1 inside the class body
        if (depthBeforeLine === 1) {
          const methodMatch = clean.match(
            /^\s*(?:static\s+)?(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/
          );
          if (methodMatch) {
            const methodName = methodMatch[1];
            const params = methodMatch[2].trim();
            if (methodName === 'constructor') {
              ctorParams = params;
            } else if (
              !/^(if|for|while|switch|catch|function)$/.test(methodName) &&
              !seen.has(methodName)
            ) {
              seen.add(methodName);
              members.push({
                label: methodName,
                kind: 'method',
                hasArgs: params.length > 0,
                zeroArgsCall: params.length === 0,
                signature: `${methodName}(${params})`,
                detail: `Method of ${className}`,
              });
            }
          }

          // Class field declaration (`hp = 100;`)
          const fieldMatch = clean.match(
            /^\s*(?:static\s+)?([A-Za-z_$][\w$]*)\s*=\s*(?!.*=>)/
          );
          if (fieldMatch && !seen.has(fieldMatch[1])) {
            seen.add(fieldMatch[1]);
            members.push({
              label: fieldMatch[1],
              kind: 'property',
              detail: `Field of ${className}`,
            });
          }
        }

        // `this.prop = ...` anywhere inside class methods/constructor
        const thisPropRegex = /\bthis\.([A-Za-z_$][\w$]*)\s*=/g;
        let pm: RegExpExecArray | null;
        while ((pm = thisPropRegex.exec(clean)) !== null) {
          const propName = pm[1];
          if (!seen.has(propName)) {
            seen.add(propName);
            members.push({
              label: propName,
              kind: 'property',
              detail: `Property of ${className}`,
            });
          }
        }
      }

      if (j > i && braceDepth <= 0) {
        endLine = j;
        break;
      }
    }

    classes.push({
      name: className,
      startLine: i,
      endLine,
      ctorParams,
      members,
    });
  }

  return classes;
}

function parseJsObjectLiterals(code: string): Map<string, RawSuggestionEntry[]> {
  const result = new Map<string, RawSuggestionEntry[]>();
  const objRegex = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\{([\s\S]*?)\}/g;
  let m: RegExpExecArray | null;

  while ((m = objRegex.exec(code)) !== null) {
    const varName = m[1];
    const body = m[2];
    const seen = new Set<string>();
    const entries: RawSuggestionEntry[] = [];

    // Match `key: value` or method shorthand `foo(a, b) {`
    const propRegex = /(?:^|[,\n])\s*([A-Za-z_$][\w$]*)\s*(?::|\(([^)]*)\)\s*\{)/g;
    let pm: RegExpExecArray | null;
    while ((pm = propRegex.exec(body)) !== null) {
      const key = pm[1];
      if (seen.has(key)) continue;
      seen.add(key);
      if (pm[2] !== undefined) {
        const params = pm[2].trim();
        entries.push({
          label: key,
          kind: 'method',
          hasArgs: params.length > 0,
          zeroArgsCall: params.length === 0,
          signature: `${key}(${params})`,
          detail: `Method of ${varName}`,
        });
      } else {
        entries.push({
          label: key,
          kind: 'property',
          detail: `Property of ${varName}`,
        });
      }
    }

    if (entries.length > 0) {
      result.set(varName, entries);
    }
  }

  return result;
}

type InferredJsType =
  | 'string'
  | 'array'
  | 'number'
  | 'map'
  | 'set'
  | 'date'
  | 'regexp'
  | 'promise'
  | 'response'
  | 'url'
  | 'urlsearchparams'
  | 'error'
  | 'element'
  | 'canvas'
  | 'canvas2d'
  | 'event'
  | `class:${string}`
  | `object:${string}`;

function inferJsExprType(
  rhsRaw: string,
  classNames: Set<string>,
  knownVars?: Map<string, InferredJsType>
): InferredJsType | null {
  const rhs = rhsRaw.trim().replace(/;\s*$/, '');
  if (!rhs) return null;

  // Chained method return types (check suffix first!)
  if (
    /\.(trim|trimStart|trimEnd|toLowerCase|toUpperCase|replace|replaceAll|join|padStart|padEnd|repeat|toFixed|toLocaleString|toISOString|toDateString|toTimeString|toLocaleDateString|toLocaleTimeString|toString|substring)\s*\([^)]*\)\s*$/.test(
      rhs
    )
  ) {
    return 'string';
  }
  if (
    /\.(split|map|filter|slice|concat|flat|flatMap|toSorted|toReversed|toSpliced|match)\s*\([^)]*\)\s*$/.test(
      rhs
    )
  ) {
    return 'array';
  }
  if (/\.getContext\s*\(\s*["']2d["']\s*\)\s*$/.test(rhs)) {
    return 'canvas2d';
  }
  if (/\.(then|catch|finally|json|text|blob|arrayBuffer)\s*\([^)]*\)\s*$/.test(rhs)) {
    return 'promise';
  }
  if (/\.searchParams\s*$/.test(rhs)) {
    return 'urlsearchparams';
  }

  // Literals & constructors
  if (/^(["'`]|String\s*\(|prompt\s*\(|JSON\.stringify\s*\(|crypto\.randomUUID\s*\()/.test(rhs)) {
    return 'string';
  }
  if (/^(\[|Array\.(from|of)\s*\(|Object\.(keys|values|entries)\s*\(|document\.querySelectorAll\s*\()/.test(rhs)) {
    return 'array';
  }
  if (
    /^(Number\s*\(|parseInt\s*\(|parseFloat\s*\(|Math\.[A-Za-z]+\s*\(|Date\.now\s*\(|performance\.now\s*\()/.test(
      rhs
    ) ||
    /^-?\d+(?:\.\d+)?$/.test(rhs)
  ) {
    return 'number';
  }
  if (/^new\s+Map\s*\(/.test(rhs)) return 'map';
  if (/^new\s+Set\s*\(/.test(rhs)) return 'set';
  if (/^new\s+Date\s*\(/.test(rhs)) return 'date';
  if (/^new\s+RegExp\s*\(/.test(rhs) || /^\/[^/\n]+\/[gimsuy]*$/.test(rhs)) {
    return 'regexp';
  }
  if (/^new\s+URL\s*\(/.test(rhs)) return 'url';
  if (/^new\s+URLSearchParams\s*\(/.test(rhs)) return 'urlsearchparams';
  if (/^new\s+Promise\s*\(/.test(rhs) || /^fetch\s*\(/.test(rhs)) {
    return 'promise';
  }
  if (/^await\s+fetch\s*\(/.test(rhs)) return 'response';
  if (/^new\s+(?:Type|Reference|Range|Syntax|URI)?Error\s*\(/.test(rhs)) {
    return 'error';
  }
  if (
    /document\.createElement\s*\(\s*["']canvas["']\s*\)/.test(rhs) ||
    /document\.(querySelector|getElementById)\s*\(\s*["'][^"']*canvas[^"']*["']\s*\)/i.test(
      rhs
    )
  ) {
    return 'canvas';
  }
  if (
    /document\.(querySelector|getElementById|createElement)\s*\(/.test(rhs) ||
    /document\.(body|head|documentElement)\b/.test(rhs) ||
    /\.closest\s*\(/.test(rhs)
  ) {
    return 'element';
  }

  // User-defined class instantiation: `new Hero(...)`
  const newClassMatch = rhs.match(/^new\s+([A-Za-z_$][\w$]*)\s*\(/);
  if (newClassMatch && classNames.has(newClassMatch[1])) {
    return `class:${newClassMatch[1]}`;
  }

  // Aliasing an existing known variable
  if (/^[A-Za-z_$][\w$]*$/.test(rhs) && knownVars?.has(rhs)) {
    return knownVars.get(rhs) ?? null;
  }

  return null;
}

function inferJsVarTypes(
  code: string,
  classes: ParsedJsClass[],
  objectProps: Map<string, RawSuggestionEntry[]>
): Map<string, InferredJsType> {
  const map = new Map<string, InferredJsType>();
  const classNames = new Set(classes.map((c) => c.name));

  // Register plain object literals first
  for (const varName of objectProps.keys()) {
    map.set(varName, `object:${varName}`);
  }

  // Event listener callback parameters -> `event`
  const listenerRegex =
    /\.addEventListener\s*\(\s*["'][^"']+["']\s*,\s*(?:async\s+)?(?:\(\s*([A-Za-z_$][\w$]*)\s*\)|([A-Za-z_$][\w$]*)\s*=>|function\s*\(\s*([A-Za-z_$][\w$]*))/g;
  let lm: RegExpExecArray | null;
  while ((lm = listenerRegex.exec(code)) !== null) {
    const param = lm[1] || lm[2] || lm[3];
    if (param) map.set(param, 'event');
  }

  // `catch (err)` -> `error`
  const catchRegex = /\bcatch\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/g;
  let cm: RegExpExecArray | null;
  while ((cm = catchRegex.exec(code)) !== null) {
    map.set(cm[1], 'error');
  }

  const lines = code.split('\n');
  for (const rawLine of lines) {
    const line = rawLine.replace(/\/\/.*$/, '');
    const m = line.match(
      /^\s*(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=\s*(.+)$/
    );
    if (!m) continue;
    const [, name, rhsRaw] = m;
    const inferred = inferJsExprType(rhsRaw, classNames, map);
    if (inferred) {
      map.set(name, inferred);
    }
  }

  return map;
}

function getMembersForJsType(
  jsType: InferredJsType,
  classes: ParsedJsClass[],
  objectProps: Map<string, RawSuggestionEntry[]>
): RawSuggestionEntry[] {
  if (jsType.startsWith('class:')) {
    const className = jsType.slice('class:'.length);
    const found = classes.find((c) => c.name === className);
    if (found && found.members.length > 0) return found.members;
  }
  if (jsType.startsWith('object:')) {
    const varName = jsType.slice('object:'.length);
    const props = objectProps.get(varName);
    if (props && props.length > 0) return props;
  }
  switch (jsType) {
    case 'string':
      return JS_STRING_METHODS;
    case 'array':
      return JS_ARRAY_METHODS;
    case 'number':
      return JS_NUMBER_METHODS;
    case 'map':
      return JS_MAP_METHODS;
    case 'set':
      return JS_SET_METHODS;
    case 'date':
      return JS_DATE_METHODS;
    case 'regexp':
      return JS_REGEXP_METHODS;
    case 'promise':
      return JS_PROMISE_METHODS;
    case 'response':
      return JS_RESPONSE_METHODS;
    case 'url':
      return JS_URL_METHODS;
    case 'urlsearchparams':
      return JS_URLSEARCHPARAMS_METHODS;
    case 'error':
      return JS_ERROR_METHODS;
    case 'element':
      return JS_ELEMENT_METHODS;
    case 'canvas':
      return JS_CANVAS_ELEMENT_METHODS;
    case 'canvas2d':
      return JS_CANVAS2D_METHODS;
    case 'event':
      return JS_EVENT_METHODS;
    default:
      return [...JS_ARRAY_METHODS, ...JS_STRING_METHODS, ...JS_ELEMENT_METHODS];
  }
}

function findEnclosingJsClass(
  code: string,
  cursorPos: number,
  classes: ParsedJsClass[]
): ParsedJsClass | null {
  const lineIndex = code.slice(0, cursorPos).split('\n').length - 1;
  for (let i = classes.length - 1; i >= 0; i--) {
    const cls = classes[i];
    if (lineIndex >= cls.startLine && lineIndex <= cls.endLine) {
      return cls;
    }
  }
  return null;
}

function extractLocalSymbols(
  code: string,
  language: EditorLanguage,
  pyImports?: PythonImportContext,
  pyClasses?: ParsedPythonClass[],
  jsClasses?: ParsedJsClass[]
): RawSuggestionEntry[] {
  const seen = new Set<string>();
  const results: RawSuggestionEntry[] = [];

  const pushUnique = (entry: RawSuggestionEntry) => {
    if (!seen.has(entry.label)) {
      seen.add(entry.label);
      results.push(entry);
    }
  };

  const pushParamList = (rawParams: string, ownerLabel: string) => {
    if (!rawParams.trim()) return;
    for (const rawParam of rawParams.split(',')) {
      const clean = rawParam
        .trim()
        .replace(/^\.{3}/, '')
        .replace(/^\*{1,2}/, '')
        .split(/[:=]/)[0]
        .trim();
      if (
        clean &&
        clean !== 'self' &&
        clean !== 'cls' &&
        /^[A-Za-z_$][\w$]*$/.test(clean)
      ) {
        pushUnique({
          label: clean,
          kind: 'variable',
          detail: `Parameter of ${ownerLabel}`,
        });
      }
    }
  };

  if (language === 'python') {
    // 1. User-defined classes
    for (const cls of pyClasses ?? []) {
      pushUnique({
        label: cls.name,
        kind: 'class',
        hasArgs: cls.initParams.length > 0,
        zeroArgsCall: cls.initParams.length === 0,
        signature: `${cls.name}(${cls.initParams})`,
        detail: 'Local Python class',
      });
    }

    // 2. Top-level & local functions (+ their parameters!)
    const fnRegex = /^(\s*)(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm;
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(code)) !== null) {
      const indent = m[1];
      const name = m[2];
      const params = m[3].trim();
      if (indent.length === 0 || !params.startsWith('self')) {
        pushUnique({
          label: name,
          kind: 'function',
          hasArgs: params.length > 0,
          zeroArgsCall: params.length === 0,
          signature: `${name}(${params})`,
          detail: 'Local Python function',
        });
      }
      pushParamList(params, `${name}()`);
    }

    // 3. Imported symbols & aliases (`from math import sqrt`, `import pygame as pg`)
    for (const sym of pyImports?.importedSymbols ?? []) {
      pushUnique(sym);
    }

    // 4. Local variables (assignments, for loops, with/except bindings)
    const varRegex = /^\s*([A-Za-z_]\w*)(?:\s*:\s*[^=\n]+)?\s*=/gm;
    while ((m = varRegex.exec(code)) !== null) {
      pushUnique({
        label: m[1],
        kind: 'variable',
        detail: 'Local variable',
      });
    }

    const forRegex = /^\s*for\s+([A-Za-z_][\w,\s]*?)\s+in\b/gm;
    while ((m = forRegex.exec(code)) !== null) {
      for (const target of m[1].split(',')) {
        const clean = target.trim();
        if (/^[A-Za-z_]\w*$/.test(clean) && clean !== '_') {
          pushUnique({
            label: clean,
            kind: 'variable',
            detail: 'Loop variable',
          });
        }
      }
    }

    const asRegex = /\b(?:with|except)\b[^\n]*?\bas\s+([A-Za-z_]\w*)\s*:/g;
    while ((m = asRegex.exec(code)) !== null) {
      pushUnique({
        label: m[1],
        kind: 'variable',
        detail: 'Bound local variable',
      });
    }
  } else {
    // 1. User-defined ES6 classes
    for (const cls of jsClasses ?? []) {
      pushUnique({
        label: cls.name,
        kind: 'class',
        hasArgs: cls.ctorParams.length > 0,
        zeroArgsCall: cls.ctorParams.length === 0,
        signature: `${cls.name}(${cls.ctorParams})`,
        detail: 'Local JavaScript class',
      });
    }

    // 2. Function declarations (+ their parameters!)
    const fnRegex = /\b(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g;
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(code)) !== null) {
      const name = m[1];
      const params = m[2].trim();
      pushUnique({
        label: name,
        kind: 'function',
        hasArgs: params.length > 0,
        zeroArgsCall: params.length === 0,
        signature: `${name}(${params})`,
        detail: 'Local JS function',
      });
      pushParamList(params, `${name}()`);
    }

    // 3. Arrow functions & function expressions (`const greet = (name, score) => ...`)
    const arrowRegex =
      /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:\(([^)]*)\)|([A-Za-z_$][\w$]*))\s*=>/g;
    while ((m = arrowRegex.exec(code)) !== null) {
      const name = m[1];
      const params = (m[2] ?? m[3] ?? '').trim();
      pushUnique({
        label: name,
        kind: 'function',
        hasArgs: params.length > 0,
        zeroArgsCall: params.length === 0,
        signature: `${name}(${params})`,
        detail: 'Local arrow function',
      });
      pushParamList(params, `${name}()`);
    }

    // 4. Local variables (`const`, `let`, `var`), destructuring, loops, catch
    const varRegex = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/g;
    while ((m = varRegex.exec(code)) !== null) {
      pushUnique({
        label: m[1],
        kind: 'variable',
        detail: 'Local variable',
      });
    }

    const destructObjRegex = /\b(?:const|let|var)\s*\{([^}]+)\}\s*=/g;
    while ((m = destructObjRegex.exec(code)) !== null) {
      for (const part of m[1].split(',')) {
        const clean = part
          .trim()
          .split(':')
          .pop()
          ?.split('=')[0]
          .replace(/^\.{3}/, '')
          .trim();
        if (clean && /^[A-Za-z_$][\w$]*$/.test(clean)) {
          pushUnique({
            label: clean,
            kind: 'variable',
            detail: 'Destructured variable',
          });
        }
      }
    }

    const destructArrRegex = /\b(?:const|let|var)\s*\[([^\]]+)\]\s*=/g;
    while ((m = destructArrRegex.exec(code)) !== null) {
      for (const part of m[1].split(',')) {
        const clean = part
          .trim()
          .split('=')[0]
          .replace(/^\.{3}/, '')
          .trim();
        if (clean && /^[A-Za-z_$][\w$]*$/.test(clean)) {
          pushUnique({
            label: clean,
            kind: 'variable',
            detail: 'Destructured variable',
          });
        }
      }
    }

    const catchRegex = /\bcatch\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/g;
    while ((m = catchRegex.exec(code)) !== null) {
      pushUnique({
        label: m[1],
        kind: 'variable',
        detail: 'Caught Error variable',
      });
    }
  }

  return results;
}

function dedupeAndRank(
  entries: RawSuggestionEntry[],
  prefix: string,
  limit = 24,
  manualTrigger = false
): CodeSuggestion[] {
  const lowerPrefix = prefix.toLowerCase();
  const seen = new Set<string>();
  const exactMatch: RawSuggestionEntry[] = [];
  const exactStarts: RawSuggestionEntry[] = [];
  const fuzzyIncludes: RawSuggestionEntry[] = [];

  for (const entry of entries) {
    if (seen.has(entry.label)) continue;
    seen.add(entry.label);

    if (!lowerPrefix) {
      exactStarts.push(entry);
      continue;
    }

    const lowerLabel = entry.label.toLowerCase();
    if (lowerLabel === lowerPrefix) {
      exactMatch.push(entry);
    } else if (lowerLabel.startsWith(lowerPrefix)) {
      exactStarts.push(entry);
    } else if (lowerPrefix.length >= 2 && lowerLabel.includes(lowerPrefix)) {
      fuzzyIncludes.push(entry);
    }
  }

  const combined = [...exactMatch, ...exactStarts, ...fuzzyIncludes];

  // If the user finished typing the exact (case-sensitive) sole non-callable match (e.g. `else`, `True`, `break`),
  // close auto-popup so Enter/`:` works cleanly. Keep it open when casing differs (e.g. `true` -> `True`)!
  if (
    !manualTrigger &&
    prefix.length > 0 &&
    combined.length === 1 &&
    combined[0].label === prefix &&
    !combined[0].hasArgs &&
    !combined[0].zeroArgsCall
  ) {
    return [];
  }

  return combined.slice(0, limit).map(toSuggestion);
}

function getMembersForPyType(
  pyType: InferredPyType,
  classes: ParsedPythonClass[]
): RawSuggestionEntry[] {
  if (pyType.startsWith('class:')) {
    const className = pyType.slice('class:'.length);
    const found = classes.find((c) => c.name === className);
    if (found && found.members.length > 0) return found.members;
  }
  switch (pyType) {
    case 'string':
      return PY_STRING_METHODS;
    case 'list':
      return PY_LIST_METHODS;
    case 'dict':
      return PY_DICT_METHODS;
    case 'set':
      return PY_SET_METHODS;
    case 'tuple':
      return PY_TUPLE_METHODS;
    case 'int':
      return PY_INT_METHODS;
    case 'float':
      return PY_FLOAT_METHODS;
    case 'file':
      return PY_FILE_METHODS;
    case 'match':
      return PY_MATCH_METHODS;
    case 'datetime':
      return PY_DATETIME_METHODS;
    case 'timedelta':
      return PY_TIMEDELTA_METHODS;
    case 'path':
      return PY_PATH_METHODS;
    case 'counter':
      return PY_COUNTER_METHODS;
    case 'deque':
      return PY_DEQUE_METHODS;
    case 'surface':
      return PY_SURFACE_METHODS;
    case 'rect':
      return PY_RECT_METHODS;
    case 'clock':
      return PY_CLOCK_METHODS;
    case 'font':
      return PY_FONT_METHODS;
    case 'event':
      return PY_EVENT_METHODS;
    default:
      return [...PY_STRING_METHODS, ...PY_LIST_METHODS, ...PY_DICT_METHODS, ...PY_SET_METHODS];
  }
}

function findEnclosingPythonClass(
  code: string,
  cursorPos: number,
  classes: ParsedPythonClass[]
): ParsedPythonClass | null {
  const lineIndex = code.slice(0, cursorPos).split('\n').length - 1;
  for (let i = classes.length - 1; i >= 0; i--) {
    const cls = classes[i];
    if (lineIndex >= cls.startLine && lineIndex <= cls.endLine) {
      return cls;
    }
  }
  return null;
}

function resolveDotMembers(
  receiverExpr: string,
  code: string,
  cursorPos: number,
  language: EditorLanguage,
  pyImports?: PythonImportContext,
  pyClasses?: ParsedPythonClass[],
  jsClasses?: ParsedJsClass[]
): RawSuggestionEntry[] {
  const receiver = receiverExpr.trim();

  if (language === 'python') {
    const imports = pyImports ?? parsePythonImports(code);
    const classes = pyClasses ?? parsePythonClasses(code);
    const classNames = new Set(classes.map((c) => c.name));

    // 1. `self.` inside a user-defined class
    if (receiver === 'self') {
      const enclosing = findEnclosingPythonClass(code, cursorPos, classes);
      if (enclosing && enclosing.members.length > 0) {
        return enclosing.members;
      }
    }

    // 2. Direct or aliased module path (e.g. `pygame.draw`, `pg.draw`, `dt.datetime`, `os.path`)
    const normalizedReceiver = normalizeAliasedExpr(
      receiver,
      imports.moduleAliases
    );
    if (PY_MODULES[normalizedReceiver]) {
      return PY_MODULES[normalizedReceiver];
    }

    // Check imported module-like namespace (e.g. `from datetime import datetime` -> `datetime.now()`)
    const directRef = imports.importedModuleRefs.get(receiver);
    if (directRef && PY_MODULES[directRef]) {
      return PY_MODULES[directRef];
    }

    // Check exact alias (e.g. `import pygame as pg` -> `pg.`)
    const rootAlias = imports.moduleAliases.get(receiver);
    if (rootAlias && PY_MODULES[rootAlias]) {
      return PY_MODULES[rootAlias];
    }

    // 3. Literal expressions
    if (/["']$/.test(receiver)) return PY_STRING_METHODS;
    if (/\]$/.test(receiver)) return PY_LIST_METHODS;
    if (/\}$/.test(receiver)) {
      return receiver === '{}' || receiver.includes(':')
        ? PY_DICT_METHODS
        : PY_SET_METHODS;
    }
    if (/^\([^()]*,[^()]*\)$/.test(receiver)) {
      return PY_TUPLE_METHODS;
    }

    // 4. Built-in type names called as class (e.g. `str.join`, `dict.fromkeys`)
    if (receiver === 'str') return PY_STRING_METHODS;
    if (receiver === 'list') return PY_LIST_METHODS;
    if (receiver === 'dict') return PY_DICT_METHODS;
    if (receiver === 'set') return PY_SET_METHODS;
    if (receiver === 'tuple') return PY_TUPLE_METHODS;
    if (receiver === 'int') return PY_INT_METHODS;
    if (receiver === 'float') return PY_FLOAT_METHODS;

    // 5. Variable & chained expression type inference
    const varTypes = inferPythonVarTypes(code, imports, classes);
    const inferredVar = varTypes.get(receiver);
    if (inferredVar) {
      return getMembersForPyType(inferredVar, classes);
    }

    const inferredExpr = inferPythonExprType(
      receiver,
      imports.moduleAliases,
      classNames,
      varTypes
    );
    if (inferredExpr) {
      return getMembersForPyType(inferredExpr, classes);
    }

    // 6. Fallback: common Python methods across strings, lists, dicts, sets
    return [
      ...PY_STRING_METHODS,
      ...PY_LIST_METHODS,
      ...PY_DICT_METHODS,
      ...PY_SET_METHODS,
    ];
  }

  // =========================================================================
  // JAVASCRIPT DOT-MEMBER RESOLUTION
  // =========================================================================
  const classes = jsClasses ?? parseJsClasses(code);
  const classNames = new Set(classes.map((c) => c.name));
  const objectProps = parseJsObjectLiterals(code);

  // 1. `this.` inside a user-defined ES6 class
  if (receiver === 'this') {
    const enclosing = findEnclosingJsClass(code, cursorPos, classes);
    if (enclosing && enclosing.members.length > 0) {
      return enclosing.members;
    }
  }

  // 2. Direct or nested global namespaces (`console`, `Math`, `navigator.clipboard`, `window.localStorage`)
  if (JS_MODULES[receiver]) {
    return JS_MODULES[receiver];
  }
  const withoutWindow = receiver.replace(/^window\./, '');
  if (withoutWindow !== receiver && JS_MODULES[withoutWindow]) {
    return JS_MODULES[withoutWindow];
  }

  // 3. Special DOM/Web sub-properties
  if (receiver.endsWith('.classList') || receiver === 'classList') {
    return JS_CLASSLIST_METHODS;
  }
  if (receiver.endsWith('.style') || receiver === 'style') {
    return JS_STYLE_PROPS;
  }
  if (receiver.endsWith('.searchParams') || receiver === 'searchParams') {
    return JS_URLSEARCHPARAMS_METHODS;
  }
  if (receiver.endsWith('.target') || receiver.endsWith('.currentTarget')) {
    return JS_ELEMENT_METHODS;
  }

  // 4. Literal expressions
  if (/["'`]$/.test(receiver)) return JS_STRING_METHODS;
  if (/\]$/.test(receiver)) return JS_ARRAY_METHODS;

  // 5. Variable & chained expression type inference
  const varTypes = inferJsVarTypes(code, classes, objectProps);
  const inferredVar = varTypes.get(receiver);
  if (inferredVar) {
    return getMembersForJsType(inferredVar, classes, objectProps);
  }

  const inferredExpr = inferJsExprType(receiver, classNames, varTypes);
  if (inferredExpr) {
    return getMembersForJsType(inferredExpr, classes, objectProps);
  }

  return [...JS_ARRAY_METHODS, ...JS_STRING_METHODS, ...JS_ELEMENT_METHODS];
}

/**
 * Computes VS Code-style deterministic method & identifier suggestions at the caret.
 * Returns `null` when no popup should be shown.
 */
export function getCodeSuggestions(
  code: string,
  cursorPos: number,
  language: EditorLanguage,
  manualTrigger = false
): SuggestionQueryResult | null {
  if (cursorPos < 0 || cursorPos > code.length) return null;

  if (isInsideStringOrComment(code, cursorPos, language)) {
    return null;
  }

  // Don't pop up if caret is right in the middle of an existing identifier
  const nextChar = code[cursorPos];
  if (nextChar && /[A-Za-z0-9_$]/.test(nextChar) && !manualTrigger) {
    return null;
  }

  const lineStart = code.lastIndexOf('\n', cursorPos - 1) + 1;
  const linePrefix = code.slice(lineStart, cursorPos);

  if (language === 'python') {
    // 0a. `from <module> import <prefix>` completion
    const fromImportMatch = linePrefix.match(
      /^\s*from\s+([A-Za-z_][\w.]*)\s+import\s+(?:[A-Za-z_]\w*(?:\s+as\s+[A-Za-z_]\w*)?\s*,\s*)*([A-Za-z_]\w*)?$/
    );
    if (fromImportMatch) {
      const modName = fromImportMatch[1];
      const symPrefix = fromImportMatch[2] ?? '';
      const modCatalog = PY_MODULES[modName];
      if (modCatalog && (manualTrigger || symPrefix.length >= 1 || /import\s+$/.test(linePrefix) || /,\s*$/.test(linePrefix))) {
        // In `from X import ...`, insert symbol name without `()`
        const importable = modCatalog.map((e) => ({
          ...e,
          hasArgs: false,
          zeroArgsCall: false,
        }));
        const items = dedupeAndRank(importable, symPrefix, 24, manualTrigger);
        if (items.length > 0) {
          return {
            items,
            replaceStart: cursorPos - symPrefix.length,
            replaceEnd: cursorPos,
            trigger: 'import',
          };
        }
      }
    }

    // 0b. `import <prefix>` or `from <prefix>` module name completion
    const moduleImportMatch = linePrefix.match(
      /^\s*(?:import|from)\s+(?:[A-Za-z_][\w.]*\s*,\s*)*([A-Za-z_]\w*)?$/
    );
    if (moduleImportMatch) {
      const modPrefix = moduleImportMatch[1] ?? '';
      if (manualTrigger || modPrefix.length >= 1) {
        const items = dedupeAndRank(
          PY_TOP_LEVEL_MODULES,
          modPrefix,
          24,
          manualTrigger
        );
        if (items.length > 0) {
          return {
            items,
            replaceStart: cursorPos - modPrefix.length,
            replaceEnd: cursorPos,
            trigger: 'import',
          };
        }
      }
    }

    // 0c. `except <prefix>` or `raise <prefix>` exception completion
    const exceptMatch = linePrefix.match(
      /^\s*(?:except|raise)\s+([A-Za-z_]\w*)?$/
    );
    if (exceptMatch) {
      const excPrefix = exceptMatch[1] ?? '';
      if (manualTrigger || excPrefix.length >= 1) {
        const isRaise = /^\s*raise\b/.test(linePrefix);
        const candidates = isRaise
          ? PY_EXCEPTIONS
          : PY_EXCEPTIONS.map((e) => ({
              ...e,
              hasArgs: false,
              zeroArgsCall: false,
            }));
        const items = dedupeAndRank(candidates, excPrefix, 24, manualTrigger);
        if (items.length > 0) {
          return {
            items,
            replaceStart: cursorPos - excPrefix.length,
            replaceEnd: cursorPos,
            trigger: 'identifier',
          };
        }
      }
    }
  }

  const pyImports = language === 'python' ? parsePythonImports(code) : undefined;
  const pyClasses = language === 'python' ? parsePythonClasses(code) : undefined;
  const jsClasses = language === 'javascript' ? parseJsClasses(code) : undefined;

  // 0d. JavaScript `throw new <Error>` or `new <Class>` completion
  if (language === 'javascript') {
    const throwNewMatch = linePrefix.match(/\bthrow\s+new\s+([A-Za-z_$][\w$]*)?$/);
    if (throwNewMatch) {
      const prefix = throwNewMatch[1] ?? '';
      if (manualTrigger || prefix.length >= 1) {
        const items = dedupeAndRank(JS_ERRORS, prefix, 24, manualTrigger);
        if (items.length > 0) {
          return {
            items,
            replaceStart: cursorPos - prefix.length,
            replaceEnd: cursorPos,
            trigger: 'identifier',
          };
        }
      }
    }

    const newMatch = linePrefix.match(/\bnew\s+([A-Za-z_$][\w$]*)?$/);
    if (newMatch) {
      const prefix = newMatch[1] ?? '';
      if (manualTrigger || prefix.length >= 1) {
        const localClassEntries: RawSuggestionEntry[] = (jsClasses ?? []).map(
          (cls) => ({
            label: cls.name,
            kind: 'class',
            hasArgs: cls.ctorParams.length > 0,
            zeroArgsCall: cls.ctorParams.length === 0,
            signature: `${cls.name}(${cls.ctorParams})`,
            detail: 'Local JavaScript class',
          })
        );
        const dateAndPromise: RawSuggestionEntry[] = [
          {
            label: 'Date',
            kind: 'class',
            zeroArgsCall: true,
            signature: 'Date(value?)',
            detail: 'Create a Date instance',
          },
          {
            label: 'Promise',
            kind: 'class',
            hasArgs: true,
            signature: 'Promise((resolve, reject) => ...)',
            detail: 'Create an asynchronous Promise',
          },
        ];
        const items = dedupeAndRank(
          [...localClassEntries, ...dateAndPromise, ...JS_CONSTRUCTORS, ...JS_ERRORS],
          prefix,
          24,
          manualTrigger
        );
        if (items.length > 0) {
          return {
            items,
            replaceStart: cursorPos - prefix.length,
            replaceEnd: cursorPos,
            trigger: 'identifier',
          };
        }
      }
    }
  }

  // 1. Dot-member completion: e.g. `items.ap`, `pygame.draw.`, `"hi".strip().up`, `self.hp`, `this.hp`
  const dotMatch = linePrefix.match(
    /((?:[A-Za-z_$][\w$]*(?:\([^()]*\))?(?:\.[A-Za-z_$][\w$]*(?:\([^()]*\))?)*|["'`][^"'`]*["'`]|\[[^\]]*\]|\{[^}]*\}|\([^()]*,[^()]*\)))\.([A-Za-z_$][\w$]*)?$/
  );
  if (dotMatch) {
    const receiver = dotMatch[1];
    const memberPrefix = dotMatch[2] ?? '';
    const replaceStart = cursorPos - memberPrefix.length;
    const candidates = resolveDotMembers(
      receiver,
      code,
      cursorPos,
      language,
      pyImports,
      pyClasses,
      jsClasses
    );
    const items = dedupeAndRank(candidates, memberPrefix, 24, manualTrigger);
    if (items.length === 0) return null;
    return {
      items,
      replaceStart,
      replaceEnd: cursorPos,
      trigger: 'dot',
    };
  }

  // 2. Identifier / built-in / keyword completion (triggers from 1st character like VS Code)
  const wordMatch = linePrefix.match(/([A-Za-z_$][\w$]*)$/);
  const word = wordMatch ? wordMatch[1] : '';

  if (!manualTrigger && word.length < 1) {
    return null;
  }

  // Avoid triggering right after `def ` or `class ` or `function ` declaration name
  const beforeWord = linePrefix.slice(0, linePrefix.length - word.length);
  if (/\b(?:def|class|function|const|let|var)\s+$/.test(beforeWord)) {
    return null;
  }

  const builtins = language === 'python' ? PY_BUILTINS_ALL : JS_BUILTINS_ALL;
  const locals = extractLocalSymbols(
    code,
    language,
    pyImports,
    pyClasses,
    jsClasses
  );
  const items = dedupeAndRank([...locals, ...builtins], word, 24, manualTrigger);
  if (items.length === 0) return null;

  return {
    items,
    replaceStart: cursorPos - word.length,
    replaceEnd: cursorPos,
    trigger: manualTrigger ? 'manual' : 'identifier',
  };
}

/**
 * Applies a chosen suggestion cleanly, avoiding duplicate `()` when `(` is already ahead.
 */
export function applyCodeSuggestion(
  code: string,
  query: SuggestionQueryResult,
  suggestion: CodeSuggestion
): { value: string; selectionStart: number; selectionEnd: number } {
  const before = code.slice(0, query.replaceStart);
  const after = code.slice(query.replaceEnd);

  let insertText = suggestion.insertText;
  let cursorOffset = suggestion.cursorOffset ?? insertText.length;

  // If suggestion ends with `()` and `(` already immediately follows the cursor, insert name only
  if (insertText.endsWith('()') && after.startsWith('(')) {
    insertText = insertText.slice(0, -2);
    cursorOffset = insertText.length + 1;
  }

  const nextValue = before + insertText + after;
  const nextCaret = before.length + cursorOffset;

  return {
    value: nextValue,
    selectionStart: nextCaret,
    selectionEnd: nextCaret,
  };
}
