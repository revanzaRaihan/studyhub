export type EditorLanguage = 'python' | 'javascript';

export type SuggestionKind =
  | 'method'
  | 'function'
  | 'property'
  | 'module'
  | 'variable'
  | 'keyword';

export interface CodeSuggestion {
  label: string;
  insertText: string;
  /** Offset from start of insertText where caret should land. Defaults to insertText.length */
  cursorOffset?: number;
  kind: SuggestionKind;
  signature?: string;
  detail: string;
}

export interface SuggestionQueryResult {
  items: CodeSuggestion[];
  replaceStart: number;
  replaceEnd: number;
  trigger: 'dot' | 'identifier' | 'manual';
}

interface RawEntry {
  label: string;
  kind: SuggestionKind;
  /** True if calling this takes arguments (places caret inside `(|)`) */
  hasArgs?: boolean;
  /** True if zero-arg call (inserts `()` and places caret after `()|`) */
  zeroArgsCall?: boolean;
  signature?: string;
  detail: string;
}

function toSuggestion(entry: RawEntry): CodeSuggestion {
  if (entry.hasArgs) {
    return {
      label: entry.label,
      insertText: `${entry.label}()`,
      cursorOffset: entry.label.length + 1,
      kind: entry.kind,
      signature: entry.signature ?? `${entry.label}(…)`,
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
      detail: entry.detail,
    };
  }
  return {
    label: entry.label,
    insertText: entry.label,
    cursorOffset: entry.label.length,
    kind: entry.kind,
    signature: entry.signature ?? entry.label,
    detail: entry.detail,
  };
}

// ============================================================================
// PYTHON & PYGAME CATALOGS
// ============================================================================

const PY_STRING_METHODS: RawEntry[] = [
  { label: 'strip', kind: 'method', zeroArgsCall: true, signature: 'strip([chars])', detail: 'Remove leading & trailing whitespace' },
  { label: 'split', kind: 'method', hasArgs: true, signature: 'split(sep=None)', detail: 'Split string into a list of parts' },
  { label: 'lower', kind: 'method', zeroArgsCall: true, signature: 'lower()', detail: 'Return lowercase copy of string' },
  { label: 'upper', kind: 'method', zeroArgsCall: true, signature: 'upper()', detail: 'Return uppercase copy of string' },
  { label: 'title', kind: 'method', zeroArgsCall: true, signature: 'title()', detail: 'Capitalize the first letter of each word' },
  { label: 'capitalize', kind: 'method', zeroArgsCall: true, signature: 'capitalize()', detail: 'Capitalize only the first character' },
  { label: 'replace', kind: 'method', hasArgs: true, signature: 'replace(old, new)', detail: 'Replace occurrences of a substring' },
  { label: 'join', kind: 'method', hasArgs: true, signature: 'join(iterable)', detail: 'Join iterable items using this string' },
  { label: 'startswith', kind: 'method', hasArgs: true, signature: 'startswith(prefix)', detail: 'Check if string starts with prefix' },
  { label: 'endswith', kind: 'method', hasArgs: true, signature: 'endswith(suffix)', detail: 'Check if string ends with suffix' },
  { label: 'find', kind: 'method', hasArgs: true, signature: 'find(sub)', detail: 'Return lowest index of substring, or -1' },
  { label: 'count', kind: 'method', hasArgs: true, signature: 'count(sub)', detail: 'Count non-overlapping occurrences' },
  { label: 'isdigit', kind: 'method', zeroArgsCall: true, signature: 'isdigit()', detail: 'True if all characters are digits' },
  { label: 'isalpha', kind: 'method', zeroArgsCall: true, signature: 'isalpha()', detail: 'True if all characters are letters' },
  { label: 'format', kind: 'method', hasArgs: true, signature: 'format(*args)', detail: 'Format placeholders inside string' },
  { label: 'lstrip', kind: 'method', zeroArgsCall: true, signature: 'lstrip()', detail: 'Remove leading whitespace' },
  { label: 'rstrip', kind: 'method', zeroArgsCall: true, signature: 'rstrip()', detail: 'Remove trailing whitespace' },
];

const PY_LIST_METHODS: RawEntry[] = [
  { label: 'append', kind: 'method', hasArgs: true, signature: 'append(item)', detail: 'Add an item to the end of the list' },
  { label: 'extend', kind: 'method', hasArgs: true, signature: 'extend(iterable)', detail: 'Append all elements from iterable' },
  { label: 'insert', kind: 'method', hasArgs: true, signature: 'insert(index, item)', detail: 'Insert item before given index' },
  { label: 'pop', kind: 'method', zeroArgsCall: true, signature: 'pop([index])', detail: 'Remove and return item at index (default last)' },
  { label: 'remove', kind: 'method', hasArgs: true, signature: 'remove(value)', detail: 'Remove first occurrence of value' },
  { label: 'sort', kind: 'method', zeroArgsCall: true, signature: 'sort(reverse=False)', detail: 'Sort the list in place' },
  { label: 'reverse', kind: 'method', zeroArgsCall: true, signature: 'reverse()', detail: 'Reverse the list in place' },
  { label: 'index', kind: 'method', hasArgs: true, signature: 'index(value)', detail: 'Return index of first matching value' },
  { label: 'count', kind: 'method', hasArgs: true, signature: 'count(value)', detail: 'Count occurrences of value in list' },
  { label: 'copy', kind: 'method', zeroArgsCall: true, signature: 'copy()', detail: 'Return a shallow copy of the list' },
  { label: 'clear', kind: 'method', zeroArgsCall: true, signature: 'clear()', detail: 'Remove all items from the list' },
];

const PY_DICT_METHODS: RawEntry[] = [
  { label: 'get', kind: 'method', hasArgs: true, signature: 'get(key, default=None)', detail: 'Return value for key or default if missing' },
  { label: 'keys', kind: 'method', zeroArgsCall: true, signature: 'keys()', detail: 'Return a view of dictionary keys' },
  { label: 'values', kind: 'method', zeroArgsCall: true, signature: 'values()', detail: 'Return a view of dictionary values' },
  { label: 'items', kind: 'method', zeroArgsCall: true, signature: 'items()', detail: 'Return a view of (key, value) pairs' },
  { label: 'update', kind: 'method', hasArgs: true, signature: 'update(other)', detail: 'Merge key-value pairs into dictionary' },
  { label: 'pop', kind: 'method', hasArgs: true, signature: 'pop(key[, default])', detail: 'Remove key and return its value' },
  { label: 'setdefault', kind: 'method', hasArgs: true, signature: 'setdefault(key, default)', detail: 'Get key or insert default if absent' },
  { label: 'clear', kind: 'method', zeroArgsCall: true, signature: 'clear()', detail: 'Remove all items from dictionary' },
];

const PY_MODULES: Record<string, RawEntry[]> = {
  math: [
    { label: 'sqrt', kind: 'function', hasArgs: true, signature: 'sqrt(x)', detail: 'Square root of x' },
    { label: 'floor', kind: 'function', hasArgs: true, signature: 'floor(x)', detail: 'Largest integer <= x' },
    { label: 'ceil', kind: 'function', hasArgs: true, signature: 'ceil(x)', detail: 'Smallest integer >= x' },
    { label: 'pow', kind: 'function', hasArgs: true, signature: 'pow(x, y)', detail: 'Raise x to the power y' },
    { label: 'pi', kind: 'property', detail: 'Mathematical constant π (3.14159...)' },
    { label: 'sin', kind: 'function', hasArgs: true, signature: 'sin(x)', detail: 'Sine of x radians' },
    { label: 'cos', kind: 'function', hasArgs: true, signature: 'cos(x)', detail: 'Cosine of x radians' },
    { label: 'fabs', kind: 'function', hasArgs: true, signature: 'fabs(x)', detail: 'Absolute floating-point value' },
  ],
  random: [
    { label: 'randint', kind: 'function', hasArgs: true, signature: 'randint(a, b)', detail: 'Random integer N with a <= N <= b' },
    { label: 'choice', kind: 'function', hasArgs: true, signature: 'choice(seq)', detail: 'Pick a random element from sequence' },
    { label: 'random', kind: 'function', zeroArgsCall: true, signature: 'random()', detail: 'Random float in [0.0, 1.0)' },
    { label: 'shuffle', kind: 'function', hasArgs: true, signature: 'shuffle(seq)', detail: 'Shuffle list elements in place' },
    { label: 'randrange', kind: 'function', hasArgs: true, signature: 'randrange(start, stop)', detail: 'Random element from range' },
    { label: 'uniform', kind: 'function', hasArgs: true, signature: 'uniform(a, b)', detail: 'Random float between a and b' },
  ],
  pygame: [
    { label: 'init', kind: 'function', zeroArgsCall: true, signature: 'init()', detail: 'Initialize all pygame modules' },
    { label: 'quit', kind: 'function', zeroArgsCall: true, signature: 'quit()', detail: 'Uninitialize pygame modules' },
    { label: 'display', kind: 'module', detail: 'Window & screen surface controls' },
    { label: 'draw', kind: 'module', detail: 'Draw shapes (rect, circle, line, polygon)' },
    { label: 'event', kind: 'module', detail: 'Handle user input and window events' },
    { label: 'key', kind: 'module', detail: 'Read keyboard state' },
    { label: 'time', kind: 'module', detail: 'Frame rate Clock and timers' },
    { label: 'font', kind: 'module', detail: 'Load and render text fonts' },
    { label: 'Rect', kind: 'function', hasArgs: true, signature: 'Rect(x, y, w, h)', detail: 'Create a rectangle object for hitboxes' },
    { label: 'QUIT', kind: 'property', detail: 'Window close event constant' },
    { label: 'KEYDOWN', kind: 'property', detail: 'Key pressed event constant' },
    { label: 'K_LEFT', kind: 'property', detail: 'Left arrow key code' },
    { label: 'K_RIGHT', kind: 'property', detail: 'Right arrow key code' },
    { label: 'K_UP', kind: 'property', detail: 'Up arrow key code' },
    { label: 'K_DOWN', kind: 'property', detail: 'Down arrow key code' },
    { label: 'K_SPACE', kind: 'property', detail: 'Spacebar key code' },
  ],
  'pygame.display': [
    { label: 'set_mode', kind: 'function', hasArgs: true, signature: 'set_mode((w, h))', detail: 'Initialize the game window surface' },
    { label: 'set_caption', kind: 'function', hasArgs: true, signature: 'set_caption(title)', detail: 'Set the window title' },
    { label: 'flip', kind: 'function', zeroArgsCall: true, signature: 'flip()', detail: 'Update the full display surface' },
    { label: 'update', kind: 'function', zeroArgsCall: true, signature: 'update()', detail: 'Refresh display screen' },
  ],
  'pygame.draw': [
    { label: 'rect', kind: 'function', hasArgs: true, signature: 'rect(surface, color, rect)', detail: 'Draw a rectangle on surface' },
    { label: 'circle', kind: 'function', hasArgs: true, signature: 'circle(surface, color, center, r)', detail: 'Draw a circle on surface' },
    { label: 'line', kind: 'function', hasArgs: true, signature: 'line(surface, color, start, end)', detail: 'Draw a straight line segment' },
    { label: 'polygon', kind: 'function', hasArgs: true, signature: 'polygon(surface, color, points)', detail: 'Draw a closed polygon' },
    { label: 'ellipse', kind: 'function', hasArgs: true, signature: 'ellipse(surface, color, rect)', detail: 'Draw an ellipse inside rect' },
  ],
  'pygame.event': [
    { label: 'get', kind: 'function', zeroArgsCall: true, signature: 'get()', detail: 'Get all pending events from queue' },
    { label: 'poll', kind: 'function', zeroArgsCall: true, signature: 'poll()', detail: 'Get a single event from queue' },
  ],
  'pygame.key': [
    { label: 'get_pressed', kind: 'function', zeroArgsCall: true, signature: 'get_pressed()', detail: 'Get state of all keyboard buttons' },
  ],
  'pygame.time': [
    { label: 'Clock', kind: 'function', zeroArgsCall: true, signature: 'Clock()', detail: 'Create an object to track FPS' },
    { label: 'delay', kind: 'function', hasArgs: true, signature: 'delay(ms)', detail: 'Pause program for milliseconds' },
    { label: 'get_ticks', kind: 'function', zeroArgsCall: true, signature: 'get_ticks()', detail: 'Milliseconds since pygame.init()' },
  ],
  'pygame.font': [
    { label: 'SysFont', kind: 'function', hasArgs: true, signature: 'SysFont(name, size)', detail: 'Create a Font from system fonts' },
    { label: 'Font', kind: 'function', hasArgs: true, signature: 'Font(file, size)', detail: 'Create a Font object' },
  ],
};

const PY_SURFACE_METHODS: RawEntry[] = [
  { label: 'fill', kind: 'method', hasArgs: true, signature: 'fill((r, g, b))', detail: 'Fill surface with a solid RGB color' },
  { label: 'blit', kind: 'method', hasArgs: true, signature: 'blit(source, dest)', detail: 'Draw one surface onto another' },
  { label: 'get_width', kind: 'method', zeroArgsCall: true, signature: 'get_width()', detail: 'Return width of surface in pixels' },
  { label: 'get_height', kind: 'method', zeroArgsCall: true, signature: 'get_height()', detail: 'Return height of surface in pixels' },
  { label: 'get_rect', kind: 'method', zeroArgsCall: true, signature: 'get_rect()', detail: 'Get bounding Rect of surface' },
];

const PY_RECT_METHODS: RawEntry[] = [
  { label: 'colliderect', kind: 'method', hasArgs: true, signature: 'colliderect(other)', detail: 'Test if two rectangles overlap' },
  { label: 'collidepoint', kind: 'method', hasArgs: true, signature: 'collidepoint(x, y)', detail: 'Test if a point is inside rectangle' },
  { label: 'move', kind: 'method', hasArgs: true, signature: 'move(dx, dy)', detail: 'Return new Rect moved by offset' },
  { label: 'move_ip', kind: 'method', hasArgs: true, signature: 'move_ip(dx, dy)', detail: 'Move Rect in place by offset' },
  { label: 'x', kind: 'property', detail: 'Left x coordinate' },
  { label: 'y', kind: 'property', detail: 'Top y coordinate' },
  { label: 'width', kind: 'property', detail: 'Rectangle width' },
  { label: 'height', kind: 'property', detail: 'Rectangle height' },
  { label: 'center', kind: 'property', detail: 'Center (x, y) tuple' },
  { label: 'top', kind: 'property', detail: 'Top edge y coordinate' },
  { label: 'bottom', kind: 'property', detail: 'Bottom edge y coordinate' },
  { label: 'left', kind: 'property', detail: 'Left edge x coordinate' },
  { label: 'right', kind: 'property', detail: 'Right edge x coordinate' },
];

const PY_CLOCK_METHODS: RawEntry[] = [
  { label: 'tick', kind: 'method', hasArgs: true, signature: 'tick(fps)', detail: 'Cap loop frame rate (e.g. 60 FPS)' },
  { label: 'get_fps', kind: 'method', zeroArgsCall: true, signature: 'get_fps()', detail: 'Compute current frames per second' },
];

const PY_BUILTINS: RawEntry[] = [
  { label: 'print', kind: 'function', hasArgs: true, signature: 'print(*values)', detail: 'Print text or values to output' },
  { label: 'input', kind: 'function', hasArgs: true, signature: 'input(prompt)', detail: 'Read a line of text from user' },
  { label: 'int', kind: 'function', hasArgs: true, signature: 'int(x)', detail: 'Convert value to an integer' },
  { label: 'float', kind: 'function', hasArgs: true, signature: 'float(x)', detail: 'Convert value to a decimal float' },
  { label: 'str', kind: 'function', hasArgs: true, signature: 'str(x)', detail: 'Convert value to a string' },
  { label: 'bool', kind: 'function', hasArgs: true, signature: 'bool(x)', detail: 'Convert value to True or False' },
  { label: 'len', kind: 'function', hasArgs: true, signature: 'len(obj)', detail: 'Return number of items in object' },
  { label: 'range', kind: 'function', hasArgs: true, signature: 'range(start, stop)', detail: 'Generate sequence of integers' },
  { label: 'sum', kind: 'function', hasArgs: true, signature: 'sum(iterable)', detail: 'Sum all numbers in an iterable' },
  { label: 'min', kind: 'function', hasArgs: true, signature: 'min(iterable)', detail: 'Return smallest item' },
  { label: 'max', kind: 'function', hasArgs: true, signature: 'max(iterable)', detail: 'Return largest item' },
  { label: 'abs', kind: 'function', hasArgs: true, signature: 'abs(x)', detail: 'Return absolute value of number' },
  { label: 'round', kind: 'function', hasArgs: true, signature: 'round(num, ndigits)', detail: 'Round number to given decimals' },
  { label: 'sorted', kind: 'function', hasArgs: true, signature: 'sorted(iterable)', detail: 'Return a new sorted list' },
  { label: 'enumerate', kind: 'function', hasArgs: true, signature: 'enumerate(iterable)', detail: 'Iterate with (index, item) pairs' },
  { label: 'zip', kind: 'function', hasArgs: true, signature: 'zip(*iterables)', detail: 'Pair elements from multiple iterables' },
  { label: 'list', kind: 'function', hasArgs: true, signature: 'list(iterable)', detail: 'Create a list' },
  { label: 'dict', kind: 'function', hasArgs: true, signature: 'dict(**kwargs)', detail: 'Create a dictionary' },
  { label: 'set', kind: 'function', hasArgs: true, signature: 'set(iterable)', detail: 'Create a set of unique items' },
  { label: 'type', kind: 'function', hasArgs: true, signature: 'type(obj)', detail: 'Return the type of an object' },
  { label: 'pygame', kind: 'module', detail: 'Pygame 2D game library' },
  { label: 'math', kind: 'module', detail: 'Standard math functions & constants' },
  { label: 'random', kind: 'module', detail: 'Pseudo-random number generator' },
  { label: 'def', kind: 'keyword', detail: 'Define a function' },
  { label: 'return', kind: 'keyword', detail: 'Return a value from a function' },
  { label: 'if', kind: 'keyword', detail: 'Conditional branch' },
  { label: 'elif', kind: 'keyword', detail: 'Else-if conditional branch' },
  { label: 'else', kind: 'keyword', detail: 'Fallback branch' },
  { label: 'for', kind: 'keyword', detail: 'Loop over a sequence' },
  { label: 'while', kind: 'keyword', detail: 'Repeat while condition is True' },
  { label: 'import', kind: 'keyword', detail: 'Import a module' },
  { label: 'from', kind: 'keyword', detail: 'Import specific names from module' },
  { label: 'class', kind: 'keyword', detail: 'Define a new class' },
  { label: 'True', kind: 'keyword', detail: 'Boolean true constant' },
  { label: 'False', kind: 'keyword', detail: 'Boolean false constant' },
  { label: 'None', kind: 'keyword', detail: 'Null / empty value constant' },
  { label: 'break', kind: 'keyword', detail: 'Exit the nearest enclosing loop' },
  { label: 'continue', kind: 'keyword', detail: 'Skip to next loop iteration' },
];

// ============================================================================
// JAVASCRIPT & DOM CATALOGS
// ============================================================================

const JS_STRING_METHODS: RawEntry[] = [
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

const JS_ARRAY_METHODS: RawEntry[] = [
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

const JS_ELEMENT_METHODS: RawEntry[] = [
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

const JS_MODULES: Record<string, RawEntry[]> = {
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
    { label: 'PI', kind: 'property', detail: 'Mathematical constant π (3.14159...)' },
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

const JS_CLASSLIST_METHODS: RawEntry[] = [
  { label: 'add', kind: 'method', hasArgs: true, signature: 'add(className)', detail: 'Add a CSS class' },
  { label: 'remove', kind: 'method', hasArgs: true, signature: 'remove(className)', detail: 'Remove a CSS class' },
  { label: 'toggle', kind: 'method', hasArgs: true, signature: 'toggle(className)', detail: 'Toggle a CSS class on/off' },
  { label: 'contains', kind: 'method', hasArgs: true, signature: 'contains(className)', detail: 'Check if element has class' },
];

const JS_STYLE_PROPS: RawEntry[] = [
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

const JS_BUILTINS: RawEntry[] = [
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
// LIGHTWEIGHT STATIC CONTEXT ANALYSIS (NO AI)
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

type InferredPyType = 'string' | 'list' | 'dict' | 'surface' | 'rect' | 'clock';
type InferredJsType = 'string' | 'array' | 'element';

function inferPythonVarTypes(code: string): Map<string, InferredPyType> {
  const map = new Map<string, InferredPyType>();
  const lines = code.split('\n');
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (!m) continue;
    const [, name, rhsRaw] = m;
    const rhs = rhsRaw.trim();
    if (
      /^([fFrRbBuU]?["']|input\s*\(|str\s*\()/.test(rhs) ||
      /\.(strip|lower|upper|title|replace|join)\s*\(/.test(rhs)
    ) {
      map.set(name, 'string');
    } else if (/^(\[|list\s*\()/.test(rhs) || /\.split\s*\(/.test(rhs)) {
      map.set(name, 'list');
    } else if (/^(\{|dict\s*\()/.test(rhs)) {
      map.set(name, 'dict');
    } else if (/pygame\.display\.set_mode\s*\(/.test(rhs)) {
      map.set(name, 'surface');
    } else if (/pygame\.Rect\s*\(/.test(rhs) || /\.get_rect\s*\(/.test(rhs)) {
      map.set(name, 'rect');
    } else if (/pygame\.time\.Clock\s*\(/.test(rhs)) {
      map.set(name, 'clock');
    }
  }
  return map;
}

function inferJsVarTypes(code: string): Map<string, InferredJsType> {
  const map = new Map<string, InferredJsType>();
  const lines = code.split('\n');
  for (const line of lines) {
    const m = line.match(/^\s*(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=\s*(.+)$/);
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
  language: EditorLanguage
): RawEntry[] {
  const seen = new Set<string>();
  const results: RawEntry[] = [];

  if (language === 'python') {
    const fnRegex = /^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm;
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(code)) !== null) {
      const name = m[1];
      const params = m[2].trim();
      if (!seen.has(name)) {
        seen.add(name);
        results.push({
          label: name,
          kind: 'function',
          hasArgs: params.length > 0,
          zeroArgsCall: params.length === 0,
          signature: `${name}(${params})`,
          detail: 'Local Python function',
        });
      }
    }

    const varRegex = /^\s*([A-Za-z_]\w*)\s*=/gm;
    while ((m = varRegex.exec(code)) !== null) {
      const name = m[1];
      if (!seen.has(name)) {
        seen.add(name);
        results.push({
          label: name,
          kind: 'variable',
          detail: 'Local variable',
        });
      }
    }
  } else {
    const fnRegex = /\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g;
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(code)) !== null) {
      const name = m[1];
      const params = m[2].trim();
      if (!seen.has(name)) {
        seen.add(name);
        results.push({
          label: name,
          kind: 'function',
          hasArgs: params.length > 0,
          zeroArgsCall: params.length === 0,
          signature: `${name}(${params})`,
          detail: 'Local JS function',
        });
      }
    }

    const varRegex = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/g;
    while ((m = varRegex.exec(code)) !== null) {
      const name = m[1];
      if (!seen.has(name)) {
        seen.add(name);
        results.push({
          label: name,
          kind: 'variable',
          detail: 'Local variable',
        });
      }
    }
  }

  return results;
}

function dedupeAndRank(
  entries: RawEntry[],
  prefix: string,
  limit = 9
): CodeSuggestion[] {
  const lowerPrefix = prefix.toLowerCase();
  const seen = new Set<string>();
  const exactStarts: RawEntry[] = [];
  const fuzzyIncludes: RawEntry[] = [];

  for (const entry of entries) {
    if (seen.has(entry.label)) continue;
    seen.add(entry.label);

    if (!lowerPrefix) {
      exactStarts.push(entry);
      continue;
    }

    const lowerLabel = entry.label.toLowerCase();
    // Skip suggesting an exact already-completed identifier unless it's a callable
    if (
      lowerLabel === lowerPrefix &&
      !entry.hasArgs &&
      !entry.zeroArgsCall
    ) {
      continue;
    }

    if (lowerLabel.startsWith(lowerPrefix)) {
      exactStarts.push(entry);
    } else if (lowerLabel.includes(lowerPrefix)) {
      fuzzyIncludes.push(entry);
    }
  }

  return [...exactStarts, ...fuzzyIncludes].slice(0, limit).map(toSuggestion);
}

function resolveDotMembers(
  receiverExpr: string,
  code: string,
  language: EditorLanguage
): RawEntry[] {
  const receiver = receiverExpr.trim();

  if (language === 'python') {
    if (PY_MODULES[receiver]) {
      return PY_MODULES[receiver];
    }
    if (/["']$/.test(receiver)) {
      return PY_STRING_METHODS;
    }
    if (/\]$/.test(receiver)) {
      return PY_LIST_METHODS;
    }
    if (/\}$/.test(receiver)) {
      return PY_DICT_METHODS;
    }

    const varTypes = inferPythonVarTypes(code);
    const inferred = varTypes.get(receiver);
    if (inferred === 'string') return PY_STRING_METHODS;
    if (inferred === 'list') return PY_LIST_METHODS;
    if (inferred === 'dict') return PY_DICT_METHODS;
    if (inferred === 'surface') return PY_SURFACE_METHODS;
    if (inferred === 'rect') return PY_RECT_METHODS;
    if (inferred === 'clock') return PY_CLOCK_METHODS;

    // Fallback: common Python methods across strings, lists, and dicts
    return [...PY_STRING_METHODS, ...PY_LIST_METHODS, ...PY_DICT_METHODS];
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

  // Fallback: common JS methods across arrays, strings, and DOM elements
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

  // 1. Dot-member completion: e.g. `items.ap`, `pygame.draw.`, `"hi".st`, `btn.classList.`
  const dotMatch = linePrefix.match(
    /((?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|["'`][^"'`]*["'`]|\[[^\]]*\]|\{[^}]*\}))\.([A-Za-z_$][\w$]*)?$/
  );
  if (dotMatch) {
    const receiver = dotMatch[1];
    const memberPrefix = dotMatch[2] ?? '';
    const replaceStart = cursorPos - memberPrefix.length;
    const candidates = resolveDotMembers(receiver, code, language);
    const items = dedupeAndRank(candidates, memberPrefix);
    if (items.length === 0) return null;
    return {
      items,
      replaceStart,
      replaceEnd: cursorPos,
      trigger: 'dot',
    };
  }

  // 2. Identifier / built-in / keyword completion
  const wordMatch = linePrefix.match(/([A-Za-z_$][\w$]*)$/);
  const word = wordMatch ? wordMatch[1] : '';

  if (!manualTrigger && word.length < 2) {
    return null;
  }

  // Avoid triggering right after `def ` or `function ` declaration name
  const beforeWord = linePrefix.slice(0, linePrefix.length - word.length);
  if (/\b(?:def|class|function|const|let|var)\s+$/.test(beforeWord)) {
    return null;
  }

  const builtins = language === 'python' ? PY_BUILTINS : JS_BUILTINS;
  const locals = extractLocalSymbols(code, language);
  const items = dedupeAndRank([...locals, ...builtins], word);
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
