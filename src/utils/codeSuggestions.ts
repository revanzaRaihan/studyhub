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

// ============================================================================
// JAVASCRIPT & DOM CATALOGS
// ============================================================================

const JS_STRING_METHODS: RawSuggestionEntry[] = [
  { label: 'length', kind: 'property', detail: 'Number of characters in string' },
  { label: 'trim', kind: 'method', zeroArgsCall: true, signature: 'trim()', detail: 'Remove leading & trailing whitespace' },
  { label: 'split', kind: 'method', hasArgs: true, signature: 'split(separator)', detail: 'Split string into an array' },
  { label: 'toLowerCase', kind: 'method', zeroArgsCall: true, signature: 'toLowerCase()', detail: 'Convert string to lowercase' },
  { label: 'toUpperCase', kind: 'method', zeroArgsCall: true, signature: 'toUpperCase()', detail: 'Convert string to uppercase' },
  { label: 'includes', kind: 'method', hasArgs: true, signature: 'includes(search)', detail: 'Check if substring is present' },
  { label: 'replace', kind: 'method', hasArgs: true, signature: 'replace(search, value)', detail: 'Replace first matching substring' },
  { label: 'replaceAll', kind: 'method', hasArgs: true, signature: 'replaceAll(search, value)', detail: 'Replace all matching substrings' },
  { label: 'slice', kind: 'method', hasArgs: true, signature: 'slice(start, end)', detail: 'Extract section of string' },
  { label: 'startsWith', kind: 'method', hasArgs: true, signature: 'startsWith(prefix)', detail: 'Check if string starts with prefix' },
  { label: 'endsWith', kind: 'method', hasArgs: true, signature: 'endsWith(suffix)', detail: 'Check if string ends with suffix' },
  { label: 'indexOf', kind: 'method', hasArgs: true, signature: 'indexOf(search)', detail: 'Return first index of match, or -1' },
  { label: 'padStart', kind: 'method', hasArgs: true, signature: 'padStart(len, pad)', detail: 'Pad start of string to target length' },
];

const JS_ARRAY_METHODS: RawSuggestionEntry[] = [
  { label: 'length', kind: 'property', detail: 'Number of elements in array' },
  { label: 'push', kind: 'method', hasArgs: true, signature: 'push(item)', detail: 'Append element(s) to end of array' },
  { label: 'pop', kind: 'method', zeroArgsCall: true, signature: 'pop()', detail: 'Remove and return last element' },
  { label: 'shift', kind: 'method', zeroArgsCall: true, signature: 'shift()', detail: 'Remove and return first element' },
  { label: 'unshift', kind: 'method', hasArgs: true, signature: 'unshift(item)', detail: 'Insert element(s) at start of array' },
  { label: 'map', kind: 'method', hasArgs: true, signature: 'map(fn)', detail: 'Create new array by transforming items' },
  { label: 'filter', kind: 'method', hasArgs: true, signature: 'filter(fn)', detail: 'Create new array of matching items' },
  { label: 'reduce', kind: 'method', hasArgs: true, signature: 'reduce(fn, init)', detail: 'Reduce array into a single value' },
  { label: 'forEach', kind: 'method', hasArgs: true, signature: 'forEach(fn)', detail: 'Run callback once per array element' },
  { label: 'find', kind: 'method', hasArgs: true, signature: 'find(fn)', detail: 'Return first item matching predicate' },
  { label: 'includes', kind: 'method', hasArgs: true, signature: 'includes(item)', detail: 'Check whether array contains item' },
  { label: 'indexOf', kind: 'method', hasArgs: true, signature: 'indexOf(item)', detail: 'First index of item, or -1' },
  { label: 'join', kind: 'method', hasArgs: true, signature: 'join(separator)', detail: 'Join all items into a string' },
  { label: 'slice', kind: 'method', hasArgs: true, signature: 'slice(start, end)', detail: 'Return shallow copy of subarray' },
  { label: 'splice', kind: 'method', hasArgs: true, signature: 'splice(start, count)', detail: 'Add or remove elements in place' },
  { label: 'sort', kind: 'method', hasArgs: true, signature: 'sort(compareFn)', detail: 'Sort array elements in place' },
  { label: 'some', kind: 'method', hasArgs: true, signature: 'some(fn)', detail: 'True if at least one item passes test' },
  { label: 'every', kind: 'method', hasArgs: true, signature: 'every(fn)', detail: 'True if all items pass test' },
];

const JS_ELEMENT_METHODS: RawSuggestionEntry[] = [
  { label: 'addEventListener', kind: 'method', hasArgs: true, signature: 'addEventListener(type, fn)', detail: 'Attach an event handler to element' },
  { label: 'textContent', kind: 'property', detail: 'Get or set plain text inside element' },
  { label: 'innerHTML', kind: 'property', detail: 'Get or set HTML markup inside element' },
  { label: 'value', kind: 'property', detail: 'Current value of input or select element' },
  { label: 'classList', kind: 'property', detail: 'Manipulate CSS classes (add/remove/toggle)' },
  { label: 'style', kind: 'property', detail: 'Inline CSS style properties' },
  { label: 'appendChild', kind: 'method', hasArgs: true, signature: 'appendChild(node)', detail: 'Append a child node to element' },
  { label: 'remove', kind: 'method', zeroArgsCall: true, signature: 'remove()', detail: 'Remove this element from the DOM' },
  { label: 'setAttribute', kind: 'method', hasArgs: true, signature: 'setAttribute(name, val)', detail: 'Set an HTML attribute value' },
  { label: 'getAttribute', kind: 'method', hasArgs: true, signature: 'getAttribute(name)', detail: 'Read an HTML attribute value' },
  { label: 'querySelector', kind: 'method', hasArgs: true, signature: 'querySelector(selector)', detail: 'Find first descendant matching selector' },
  { label: 'disabled', kind: 'property', detail: 'Disable or enable button/input control' },
];

const JS_MODULES: Record<string, RawSuggestionEntry[]> = {
  console: [
    { label: 'log', kind: 'method', hasArgs: true, signature: 'log(...data)', detail: 'Print message or value to output console' },
    { label: 'warn', kind: 'method', hasArgs: true, signature: 'warn(...data)', detail: 'Print a warning message to console' },
    { label: 'error', kind: 'method', hasArgs: true, signature: 'error(...data)', detail: 'Print an error message to console' },
    { label: 'table', kind: 'method', hasArgs: true, signature: 'table(data)', detail: 'Display tabular data in console' },
    { label: 'clear', kind: 'method', zeroArgsCall: true, signature: 'clear()', detail: 'Clear console output' },
  ],
  Math: [
    { label: 'floor', kind: 'method', hasArgs: true, signature: 'floor(x)', detail: 'Round down to largest integer <= x' },
    { label: 'ceil', kind: 'method', hasArgs: true, signature: 'ceil(x)', detail: 'Round up to smallest integer >= x' },
    { label: 'round', kind: 'method', hasArgs: true, signature: 'round(x)', detail: 'Round to nearest integer' },
    { label: 'random', kind: 'method', zeroArgsCall: true, signature: 'random()', detail: 'Random float in [0, 1)' },
    { label: 'max', kind: 'method', hasArgs: true, signature: 'max(...nums)', detail: 'Largest of zero or more numbers' },
    { label: 'min', kind: 'method', hasArgs: true, signature: 'min(...nums)', detail: 'Smallest of zero or more numbers' },
    { label: 'abs', kind: 'method', hasArgs: true, signature: 'abs(x)', detail: 'Absolute value of x' },
    { label: 'sqrt', kind: 'method', hasArgs: true, signature: 'sqrt(x)', detail: 'Square root of x' },
    { label: 'pow', kind: 'method', hasArgs: true, signature: 'pow(base, exp)', detail: 'Raise base to exponent' },
    { label: 'PI', kind: 'constant', detail: 'Mathematical constant π (3.14159...)' },
  ],
  document: [
    { label: 'querySelector', kind: 'method', hasArgs: true, signature: 'querySelector(selector)', detail: 'Select first element matching CSS selector' },
    { label: 'querySelectorAll', kind: 'method', hasArgs: true, signature: 'querySelectorAll(selector)', detail: 'Select all elements matching CSS selector' },
    { label: 'getElementById', kind: 'method', hasArgs: true, signature: 'getElementById(id)', detail: 'Select element by its id attribute' },
    { label: 'createElement', kind: 'method', hasArgs: true, signature: 'createElement(tag)', detail: 'Create a new HTML element node' },
    { label: 'body', kind: 'property', detail: 'The document <body> element' },
    { label: 'addEventListener', kind: 'method', hasArgs: true, signature: 'addEventListener(type, fn)', detail: 'Listen to events on the document' },
  ],
  Array: [
    { label: 'isArray', kind: 'method', hasArgs: true, signature: 'isArray(value)', detail: 'Check if value is an Array' },
    { label: 'from', kind: 'method', hasArgs: true, signature: 'from(iterable)', detail: 'Create a new Array from an iterable' },
  ],
  Object: [
    { label: 'keys', kind: 'method', hasArgs: true, signature: 'keys(obj)', detail: 'Return array of object property names' },
    { label: 'values', kind: 'method', hasArgs: true, signature: 'values(obj)', detail: 'Return array of object values' },
    { label: 'entries', kind: 'method', hasArgs: true, signature: 'entries(obj)', detail: 'Return array of [key, value] pairs' },
    { label: 'assign', kind: 'method', hasArgs: true, signature: 'assign(target, src)', detail: 'Copy properties from source to target' },
  ],
  JSON: [
    { label: 'stringify', kind: 'method', hasArgs: true, signature: 'stringify(value)', detail: 'Convert JS value to JSON string' },
    { label: 'parse', kind: 'method', hasArgs: true, signature: 'parse(text)', detail: 'Parse JSON string into JS value' },
  ],
  Number: [
    { label: 'isNaN', kind: 'method', hasArgs: true, signature: 'isNaN(val)', detail: 'Check if value is NaN' },
    { label: 'isInteger', kind: 'method', hasArgs: true, signature: 'isInteger(val)', detail: 'Check if value is an integer' },
    { label: 'parseFloat', kind: 'method', hasArgs: true, signature: 'parseFloat(str)', detail: 'Parse decimal number from string' },
    { label: 'parseInt', kind: 'method', hasArgs: true, signature: 'parseInt(str, radix)', detail: 'Parse integer from string' },
  ],
  localStorage: [
    { label: 'getItem', kind: 'method', hasArgs: true, signature: 'getItem(key)', detail: 'Read saved value for key' },
    { label: 'setItem', kind: 'method', hasArgs: true, signature: 'setItem(key, value)', detail: 'Save string value under key' },
    { label: 'removeItem', kind: 'method', hasArgs: true, signature: 'removeItem(key)', detail: 'Delete key from storage' },
    { label: 'clear', kind: 'method', zeroArgsCall: true, signature: 'clear()', detail: 'Clear all saved storage keys' },
  ],
};

const JS_CLASSLIST_METHODS: RawSuggestionEntry[] = [
  { label: 'add', kind: 'method', hasArgs: true, signature: 'add(className)', detail: 'Add a CSS class' },
  { label: 'remove', kind: 'method', hasArgs: true, signature: 'remove(className)', detail: 'Remove a CSS class' },
  { label: 'toggle', kind: 'method', hasArgs: true, signature: 'toggle(className)', detail: 'Toggle a CSS class on/off' },
  { label: 'contains', kind: 'method', hasArgs: true, signature: 'contains(className)', detail: 'Check if element has class' },
];

const JS_STYLE_PROPS: RawSuggestionEntry[] = [
  { label: 'color', kind: 'property', detail: 'CSS text color' },
  { label: 'backgroundColor', kind: 'property', detail: 'CSS background color' },
  { label: 'display', kind: 'property', detail: 'CSS display mode (flex, block, none)' },
  { label: 'fontSize', kind: 'property', detail: 'CSS font size' },
  { label: 'padding', kind: 'property', detail: 'CSS inner spacing' },
  { label: 'margin', kind: 'property', detail: 'CSS outer spacing' },
  { label: 'border', kind: 'property', detail: 'CSS border shorthand' },
  { label: 'borderRadius', kind: 'property', detail: 'CSS corner rounding' },
  { label: 'opacity', kind: 'property', detail: 'CSS transparency (0 to 1)' },
  { label: 'transform', kind: 'property', detail: 'CSS 2D/3D transform' },
];

const JS_BUILTINS: RawSuggestionEntry[] = [
  { label: 'console', kind: 'module', detail: 'Console logging object' },
  { label: 'document', kind: 'module', detail: 'DOM document root' },
  { label: 'Math', kind: 'module', detail: 'Math functions and constants' },
  { label: 'Array', kind: 'module', detail: 'Array constructor & utilities' },
  { label: 'Object', kind: 'module', detail: 'Object static helpers' },
  { label: 'JSON', kind: 'module', detail: 'JSON parse & stringify' },
  { label: 'Number', kind: 'module', detail: 'Number parsing & checks' },
  { label: 'localStorage', kind: 'module', detail: 'Browser key-value storage' },
  { label: 'parseInt', kind: 'function', hasArgs: true, signature: 'parseInt(str, 10)', detail: 'Parse integer from string' },
  { label: 'parseFloat', kind: 'function', hasArgs: true, signature: 'parseFloat(str)', detail: 'Parse decimal number from string' },
  { label: 'setTimeout', kind: 'function', hasArgs: true, signature: 'setTimeout(fn, ms)', detail: 'Run function after delay in ms' },
  { label: 'setInterval', kind: 'function', hasArgs: true, signature: 'setInterval(fn, ms)', detail: 'Run function repeatedly every ms' },
  { label: 'clearInterval', kind: 'function', hasArgs: true, signature: 'clearInterval(id)', detail: 'Stop a running interval timer' },
  { label: 'const', kind: 'keyword', detail: 'Declare a constant binding' },
  { label: 'let', kind: 'keyword', detail: 'Declare a reassignable variable' },
  { label: 'function', kind: 'keyword', detail: 'Declare a function' },
  { label: 'return', kind: 'keyword', detail: 'Return a value from function' },
  { label: 'if', kind: 'keyword', detail: 'Conditional branch' },
  { label: 'else', kind: 'keyword', detail: 'Fallback branch' },
  { label: 'for', kind: 'keyword', detail: 'For loop' },
  { label: 'while', kind: 'keyword', detail: 'While loop' },
  { label: 'switch', kind: 'keyword', detail: 'Multi-branch switch statement' },
  { label: 'true', kind: 'keyword', detail: 'Boolean true' },
  { label: 'false', kind: 'keyword', detail: 'Boolean false' },
  { label: 'null', kind: 'keyword', detail: 'Intentional empty value' },
  { label: 'undefined', kind: 'keyword', detail: 'Unassigned value' },
  { label: 'async', kind: 'keyword', detail: 'Mark function as asynchronous' },
  { label: 'await', kind: 'keyword', detail: 'Wait for a Promise to settle' },
];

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

type InferredJsType = 'string' | 'array' | 'element';

function inferJsVarTypes(code: string): Map<string, InferredJsType> {
  const map = new Map<string, InferredJsType>();
  const lines = code.split('\n');
  for (const line of lines) {
    const m = line.match(
      /^\s*(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=\s*(.+)$/
    );
    if (!m) continue;
    const [, name, rhsRaw] = m;
    const rhs = rhsRaw.trim();
    if (/^(["'`]|String\s*\()/.test(rhs)) {
      map.set(name, 'string');
    } else if (/^(\[|Array\.)/.test(rhs) || /\.split\s*\(/.test(rhs)) {
      map.set(name, 'array');
    } else if (
      /document\.(querySelector|getElementById|createElement)\s*\(/.test(rhs) ||
      /document\.body/.test(rhs)
    ) {
      map.set(name, 'element');
    }
  }
  return map;
}

function extractLocalSymbols(
  code: string,
  language: EditorLanguage,
  pyImports?: PythonImportContext,
  pyClasses?: ParsedPythonClass[]
): RawSuggestionEntry[] {
  const seen = new Set<string>();
  const results: RawSuggestionEntry[] = [];

  const pushUnique = (entry: RawSuggestionEntry) => {
    if (!seen.has(entry.label)) {
      seen.add(entry.label);
      results.push(entry);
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
      // Only expose top-level functions (not class methods starting with self)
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

      // Add function parameters as local variables
      if (params) {
        for (const rawParam of params.split(',')) {
          const paramName = rawParam
            .trim()
            .replace(/^\*{1,2}/, '')
            .split(/[:=]/)[0]
            .trim();
          if (
            paramName &&
            paramName !== 'self' &&
            paramName !== 'cls' &&
            /^[A-Za-z_]\w*$/.test(paramName)
          ) {
            pushUnique({
              label: paramName,
              kind: 'variable',
              detail: `Parameter of ${name}()`,
            });
          }
        }
      }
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
    const fnRegex = /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g;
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
    }

    const varRegex = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/g;
    while ((m = varRegex.exec(code)) !== null) {
      pushUnique({
        label: m[1],
        kind: 'variable',
        detail: 'Local variable',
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
  pyClasses?: ParsedPythonClass[]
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

  // JavaScript
  if (JS_MODULES[receiver]) {
    return JS_MODULES[receiver];
  }
  if (receiver.endsWith('.classList') || receiver === 'classList') {
    return JS_CLASSLIST_METHODS;
  }
  if (receiver.endsWith('.style') || receiver === 'style') {
    return JS_STYLE_PROPS;
  }
  if (/["'`]$/.test(receiver)) {
    return JS_STRING_METHODS;
  }
  if (/\]$/.test(receiver)) {
    return JS_ARRAY_METHODS;
  }

  const varTypes = inferJsVarTypes(code);
  const inferred = varTypes.get(receiver);
  if (inferred === 'string') return JS_STRING_METHODS;
  if (inferred === 'array') return JS_ARRAY_METHODS;
  if (inferred === 'element') return JS_ELEMENT_METHODS;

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

  // 1. Dot-member completion: e.g. `items.ap`, `pygame.draw.`, `"hi".strip().up`, `self.hp`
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
      pyClasses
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

  const builtins = language === 'python' ? PY_BUILTINS_ALL : JS_BUILTINS;
  const locals = extractLocalSymbols(code, language, pyImports, pyClasses);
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
