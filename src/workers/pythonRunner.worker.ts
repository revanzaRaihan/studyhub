/// <reference lib="webworker" />

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.3/full/';

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
  };
  setStdout: (opts: { batched: (msg: string) => void }) => void;
  setStderr: (opts: { batched: (msg: string) => void }) => void;
}

let pyodidePromise: Promise<PyodideInterface> | null = null;

// Live Pygame input state updated via worker messages while async game loop yields
const pressedKeys = new Set<string>();
const eventQueue: Array<{
  type: string;
  keyName?: string;
  pos?: [number, number];
  button?: number;
}> = [];
let mousePos: [number, number] = [0, 0];
let stopRequested = false;

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    self.postMessage({ type: 'status', text: 'Loading Python runtime...' });
    const mod = (await import(
      /* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`
    )) as {
      loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInterface>;
    };
    pyodidePromise = mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
  }
  return pyodidePromise;
}

// Lightweight browser-canvas Pygame compatibility module injected into Pyodide
const PYGAME_SHIM_PY = `
import sys, types, time, math, asyncio

def _install_pygame_shim(_emit_frame, _get_input_state):
    pg = types.ModuleType("pygame")
    pg.QUIT = 256
    pg.KEYDOWN = 768
    pg.KEYUP = 769
    pg.MOUSEBUTTONDOWN = 1025
    pg.MOUSEBUTTONUP = 1026
    pg.MOUSEMOTION = 1024

    _KEY_MAP = {
        "a": 97, "b": 98, "c": 99, "d": 100, "e": 101, "f": 102, "g": 103,
        "h": 104, "i": 105, "j": 106, "k": 107, "l": 108, "m": 109, "n": 110,
        "o": 111, "p": 112, "q": 113, "r": 114, "s": 115, "t": 116, "u": 117,
        "v": 118, "w": 119, "x": 120, "y": 121, "z": 122,
        "0": 48, "1": 49, "2": 50, "3": 51, "4": 52, "5": 53, "6": 54, "7": 55, "8": 56, "9": 57,
        " ": 32, "space": 32, "enter": 13, "return": 13, "escape": 27,
        "arrowup": 273, "arrowdown": 274, "arrowright": 275, "arrowleft": 276,
        "shift": 304,
    }
    for ch in "abcdefghijklmnopqrstuvwxyz":
        setattr(pg, f"K_{ch}", ord(ch))
    for d in "0123456789":
        setattr(pg, f"K_{d}", ord(d))
    pg.K_SPACE = 32
    pg.K_RETURN = 13
    pg.K_ESCAPE = 27
    pg.K_UP = 273
    pg.K_DOWN = 274
    pg.K_RIGHT = 275
    pg.K_LEFT = 276
    pg.K_LSHIFT = 304
    pg.K_RSHIFT = 304

    _start_ms = int(time.time() * 1000)
    _cmds = []
    _surf_size = [400, 300]

    class Rect:
        def __init__(self, x, y=None, w=None, h=None):
            if y is None and hasattr(x, "__len__"):
                x, y, w, h = x[0], x[1], x[2], x[3]
            self.x = float(x)
            self.y = float(y)
            self.width = float(w)
            self.height = float(h)
        @property
        def w(self): return self.width
        @w.setter
        def w(self, v): self.width = float(v)
        @property
        def h(self): return self.height
        @h.setter
        def h(self, v): self.height = float(v)
        @property
        def left(self): return self.x
        @left.setter
        def left(self, v): self.x = float(v)
        @property
        def right(self): return self.x + self.width
        @right.setter
        def right(self, v): self.x = float(v) - self.width
        @property
        def top(self): return self.y
        @top.setter
        def top(self, v): self.y = float(v)
        @property
        def bottom(self): return self.y + self.height
        @bottom.setter
        def bottom(self, v): self.y = float(v) - self.height
        @property
        def centerx(self): return self.x + self.width * 0.5
        @centerx.setter
        def centerx(self, v): self.x = float(v) - self.width * 0.5
        @property
        def centery(self): return self.y + self.height * 0.5
        @centery.setter
        def centery(self, v): self.y = float(v) - self.height * 0.5
        @property
        def center(self): return (self.centerx, self.centery)
        @center.setter
        def center(self, v):
            self.centerx = v[0]
            self.centery = v[1]
        @property
        def topleft(self): return (self.x, self.y)
        @topleft.setter
        def topleft(self, v):
            self.x = float(v[0])
            self.y = float(v[1])
        def copy(self): return Rect(self.x, self.y, self.width, self.height)
        def move(self, dx, dy): return Rect(self.x + dx, self.y + dy, self.width, self.height)
        def move_ip(self, dx, dy):
            self.x += dx
            self.y += dy
        def colliderect(self, other):
            o = other if isinstance(other, Rect) else Rect(other)
            return (
                self.x < o.x + o.width and
                self.x + self.width > o.x and
                self.y < o.y + o.height and
                self.y + self.height > o.y
            )
        def collidepoint(self, x, y=None):
            if y is None: x, y = x[0], x[1]
            return self.x <= x <= self.x + self.width and self.y <= y <= self.y + self.height
        def clamp_ip(self, bound):
            b = bound if isinstance(bound, Rect) else Rect(bound)
            if self.x < b.x: self.x = b.x
            if self.y < b.y: self.y = b.y
            if self.x + self.width > b.x + b.width: self.x = max(b.x, b.x + b.width - self.width)
            if self.y + self.height > b.y + b.height: self.y = max(b.y, b.y + b.height - self.height)

    pg.Rect = Rect

    def _rgb(c):
        if isinstance(c, str): return c
        return f"rgb({int(c[0])},{int(c[1])},{int(c[2])})"

    class TextSurface:
        def __init__(self, text, color, size):
            self._text = str(text)
            self._color = _rgb(color)
            self._size = size
            self._w = max(10, int(len(self._text) * size * 0.6))
            self._h = int(size * 1.2)
        def get_width(self): return self._w
        def get_height(self): return self._h
        def get_rect(self, **kw):
            r = Rect(0, 0, self._w, self._h)
            for k, v in kw.items(): setattr(r, k, v)
            return r

    class Surface:
        def __init__(self, size):
            self._w, self._h = int(size[0]), int(size[1])
        def get_width(self): return self._w
        def get_height(self): return self._h
        def get_size(self): return (self._w, self._h)
        def get_rect(self, **kw):
            r = Rect(0, 0, self._w, self._h)
            for k, v in kw.items(): setattr(r, k, v)
            return r
        def fill(self, color):
            _cmds.append(["fill", _rgb(color)])
        def blit(self, src, pos):
            if isinstance(src, TextSurface):
                px = pos.x if isinstance(pos, Rect) else pos[0]
                py = pos.y if isinstance(pos, Rect) else pos[1]
                _cmds.append(["text", src._text, float(px), float(py), src._color, src._size])

    pg.Surface = Surface

    display = types.SimpleNamespace()
    def set_mode(size=(400, 300), *a, **kw):
        _surf_size[0], _surf_size[1] = int(size[0]), int(size[1])
        _emit_frame(_surf_size[0], _surf_size[1], [["init", _surf_size[0], _surf_size[1]]])
        return Surface(size)
    def set_caption(title): pass
    def flip():
        batch = list(_cmds)
        _cmds.clear()
        _emit_frame(_surf_size[0], _surf_size[1], batch)
    display.set_mode = set_mode
    display.set_caption = set_caption
    display.flip = flip
    display.update = flip
    pg.display = display

    draw = types.SimpleNamespace()
    def draw_rect(surf, color, rect, width=0, border_radius=0):
        r = rect if isinstance(rect, Rect) else Rect(rect)
        _cmds.append(["rect", _rgb(color), r.x, r.y, r.width, r.height, int(width)])
        return r
    def draw_circle(surf, color, center, radius, width=0):
        _cmds.append(["circle", _rgb(color), float(center[0]), float(center[1]), float(radius), int(width)])
    def draw_line(surf, color, start_pos, end_pos, width=1):
        _cmds.append(["line", _rgb(color), float(start_pos[0]), float(start_pos[1]), float(end_pos[0]), float(end_pos[1]), int(width)])
    def draw_ellipse(surf, color, rect, width=0):
        r = rect if isinstance(rect, Rect) else Rect(rect)
        _cmds.append(["ellipse", _rgb(color), r.x, r.y, r.width, r.height, int(width)])
    def draw_polygon(surf, color, points, width=0):
        pts = [[float(p[0]), float(p[1])] for p in points]
        _cmds.append(["poly", _rgb(color), pts, int(width)])
    draw.rect = draw_rect
    draw.circle = draw_circle
    draw.line = draw_line
    draw.ellipse = draw_ellipse
    draw.polygon = draw_polygon
    pg.draw = draw

    class Font:
        def __init__(self, name=None, size=20):
            self._size = max(10, int(size))
        def render(self, text, antialias, color, background=None):
            return TextSurface(text, color, self._size)
    font_mod = types.SimpleNamespace(init=lambda: None, Font=Font, SysFont=lambda name, size, *a, **k: Font(name, size))
    pg.font = font_mod

    class KeyState:
        def __init__(self, active_codes): self._s = active_codes
        def __getitem__(self, code): return code in self._s

    key_mod = types.SimpleNamespace()
    def get_pressed():
        st = _get_input_state().to_py()
        codes = {_KEY_MAP.get(k, -1) for k in st["keys"]}
        return KeyState(codes)
    key_mod.get_pressed = get_pressed
    pg.key = key_mod

    mouse_mod = types.SimpleNamespace()
    mouse_mod.get_pos = lambda: tuple(_get_input_state().to_py()["mouse"])
    pg.mouse = mouse_mod

    class Event:
        def __init__(self, d):
            t = d.get("type", "")
            if t == "KEYDOWN":
                self.type = pg.KEYDOWN
                self.key = _KEY_MAP.get(d.get("keyName", ""), 0)
            elif t == "KEYUP":
                self.type = pg.KEYUP
                self.key = _KEY_MAP.get(d.get("keyName", ""), 0)
            elif t == "MOUSEBUTTONDOWN":
                self.type = pg.MOUSEBUTTONDOWN
                self.pos = tuple(d.get("pos", [0, 0]))
                self.button = d.get("button", 1)
            elif t == "QUIT":
                self.type = pg.QUIT
            else:
                self.type = 0
                self.key = 0

    event_mod = types.SimpleNamespace()
    def get_events():
        st = _get_input_state(True).to_py()
        if st.get("stop"):
            return [Event({"type": "QUIT"})]
        return [Event(e) for e in st["events"]]
    event_mod.get = get_events
    event_mod.poll = lambda: (get_events() or [Event({})])[0]
    pg.event = event_mod

    class Clock:
        def __init__(self): self._last = time.time()
        def tick(self, fps=60):
            now = time.time()
            dt = int((now - self._last) * 1000)
            self._last = now
            return max(1, dt)
    time_mod = types.SimpleNamespace(
        Clock=Clock,
        get_ticks=lambda: int(time.time() * 1000) - _start_ms,
        delay=lambda ms: None,
        wait=lambda ms: None,
    )
    pg.time = time_mod

    pg.init = lambda: (6, 0)
    pg.quit = lambda: None
    sys.modules["pygame"] = pg
`;

const RUNNER_HARNESS_PY = `
import ast, builtins, random, traceback, asyncio

_ORIG_PRINT = builtins.print

class _NeedInputException(BaseException):
    def __init__(self, prompt):
        self.prompt = prompt

class _InfiniteLoopError(RuntimeError):
    pass

async def _execute_submission(user_code: str, provided_inputs: list, seed_val: int, check_stop):
    random.seed(seed_val)
    idx = 0
    print_calls = 0
    loop_ticks = 0
    uses_pygame = "pygame" in user_code

    def _guarded_print(*args, **kwargs):
        nonlocal print_calls
        if not uses_pygame:
            print_calls += 1
            if print_calls > 1500:
                raise _InfiniteLoopError("InfiniteLoopGuard: Output melebihi 1500 baris (kemungkinan terjadi Infinite Loop).")
        _ORIG_PRINT(*args, **kwargs)

    def _custom_input(prompt=""):
        nonlocal idx
        if idx < len(provided_inputs):
            val = provided_inputs[idx]
            idx += 1
            _guarded_print(f"{prompt}{val}")
            return val
        raise _NeedInputException(str(prompt))

    def __loop_guard__():
        nonlocal loop_ticks
        loop_ticks += 1
        if loop_ticks > 50000:
            raise _InfiniteLoopError("InfiniteLoopGuard: Perulangan while melebihi 50.000 putaran (kemungkinan terjadi Infinite Loop).")

    builtins.print = _guarded_print
    builtins.input = _custom_input

    async def __pg_yield__():
        if check_stop():
            raise KeyboardInterrupt("Stopped by user")
        await asyncio.sleep(0.016)

    ns = {
        "__name__": "__main__",
        "__pg_yield__": __pg_yield__,
        "__loop_guard__": __loop_guard__,
    }

    # If code imports pygame and runs a while loop, inject async frame yields into while bodies
    uses_pygame = "pygame" in user_code
    if uses_pygame:
        try:
            tree = ast.parse(user_code)
            class LoopYielder(ast.NodeTransformer):
                def visit_While(self, node):
                    self.generic_visit(node)
                    yield_stmt = ast.Expr(
                        value=ast.Await(
                            value=ast.Call(
                                func=ast.Name(id="__pg_yield__", ctx=ast.Load()),
                                args=[],
                                keywords=[],
                            )
                        )
                    )
                    node.body.append(yield_stmt)
                    return node
                def visit_FunctionDef(self, node):
                    return node

            transformed = LoopYielder().visit(tree)
            wrapper = ast.AsyncFunctionDef(
                name="__studyhub_async_main__",
                args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]),
                body=transformed.body,
                decorator_list=[],
                returns=None,
            )
            mod = ast.Module(body=[wrapper], type_ignores=[])
            ast.fix_missing_locations(mod)
            code_obj = compile(mod, "<submission>", "exec")
            exec(code_obj, ns)
            await ns["__studyhub_async_main__"]()
            return {"status": "done"}
        except _NeedInputException as nie:
            return {"status": "need_input", "prompt": nie.prompt}
        except KeyboardInterrupt:
            return {"status": "stopped"}
        except SyntaxError:
            return {"status": "error", "trace": traceback.format_exc()}
        except Exception:
            return {"status": "error", "trace": traceback.format_exc()}

    try:
        tree = ast.parse(user_code, "<submission>", "exec")
        class CliWhileGuard(ast.NodeTransformer):
            def visit_While(self, node):
                self.generic_visit(node)
                guard_call = ast.copy_location(
                    ast.Expr(
                        value=ast.Call(
                            func=ast.Name(id="__loop_guard__", ctx=ast.Load()),
                            args=[],
                            keywords=[],
                        )
                    ),
                    node,
                )
                node.body.insert(0, guard_call)
                return node
        guarded_tree = CliWhileGuard().visit(tree)
        ast.fix_missing_locations(guarded_tree)
        compiled = compile(guarded_tree, "<submission>", "exec")
        exec(compiled, ns)
        return {"status": "done"}
    except _NeedInputException as nie:
        return {"status": "need_input", "prompt": nie.prompt}
    except KeyboardInterrupt:
        return {"status": "stopped"}
    except Exception:
        return {"status": "error", "trace": traceback.format_exc()}
    finally:
        builtins.print = _ORIG_PRINT
`;

let initialized = false;

async function ensureHarness(): Promise<PyodideInterface> {
  const py = await getPyodide();
  if (!initialized) {
    py.setStdout({
      batched: (text: string) => {
        self.postMessage({ type: 'stdout', text });
      },
    });
    py.setStderr({
      batched: (text: string) => {
        self.postMessage({ type: 'stderr', text });
      },
    });

    py.globals.set('_js_emit_frame', (w: number, h: number, cmdsProxy: { toJs: () => unknown }) => {
      const cmds = typeof cmdsProxy?.toJs === 'function' ? cmdsProxy.toJs() : cmdsProxy;
      self.postMessage({ type: 'pygame_frame', width: w, height: h, cmds });
    });

    py.globals.set('_js_get_input_state', (drainEvents = false) => {
      const evs = drainEvents ? eventQueue.splice(0, eventQueue.length) : [];
      return {
        keys: Array.from(pressedKeys),
        mouse: mousePos,
        events: evs,
        stop: stopRequested,
      };
    });

    py.globals.set('_js_check_stop', () => stopRequested);

    await py.runPythonAsync(PYGAME_SHIM_PY);
    await py.runPythonAsync(
      `_install_pygame_shim(_js_emit_frame, _js_get_input_state)`
    );
    await py.runPythonAsync(RUNNER_HARNESS_PY);
    initialized = true;
  }
  return py;
}

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  if (!msg) return;

  if (msg.type === 'pg_key') {
    const k = String(msg.key || '').toLowerCase();
    if (msg.down) {
      if (!pressedKeys.has(k)) {
        pressedKeys.add(k);
        eventQueue.push({ type: 'KEYDOWN', keyName: k });
      }
    } else {
      pressedKeys.delete(k);
      eventQueue.push({ type: 'KEYUP', keyName: k });
    }
    return;
  }

  if (msg.type === 'pg_mouse') {
    mousePos = [msg.x ?? 0, msg.y ?? 0];
    if (msg.click) {
      eventQueue.push({
        type: 'MOUSEBUTTONDOWN',
        pos: mousePos,
        button: 1,
      });
    }
    return;
  }

  if (msg.type === 'stop') {
    stopRequested = true;
    eventQueue.push({ type: 'QUIT' });
    return;
  }

  if (msg.type === 'run') {
    stopRequested = false;
    pressedKeys.clear();
    eventQueue.length = 0;

    try {
      const py = await ensureHarness();
      self.postMessage({ type: 'clear_output' });
      self.postMessage({ type: 'status', text: 'Running...' });

      py.globals.set('_sub_code', msg.code);
      py.globals.set('_sub_inputs', msg.inputs ?? []);
      py.globals.set('_sub_seed', msg.seed ?? 42);

      const proxyRes = (await py.runPythonAsync(
        `await _execute_submission(_sub_code, list(_sub_inputs), int(_sub_seed), _js_check_stop)`
      )) as { toJs?: () => Map<string, string> };

      const resMap =
        typeof proxyRes?.toJs === 'function' ? proxyRes.toJs() : null;
      const status = resMap ? resMap.get('status') : 'done';

      if (status === 'need_input') {
        self.postMessage({
          type: 'need_input',
          prompt: resMap?.get('prompt') ?? '',
        });
      } else if (status === 'error') {
        self.postMessage({
          type: 'stderr',
          text: resMap?.get('trace') ?? 'Execution error',
        });
        self.postMessage({ type: 'finished', ok: false });
      } else {
        self.postMessage({ type: 'finished', ok: true });
      }
    } catch (err) {
      self.postMessage({
        type: 'stderr',
        text: err instanceof Error ? err.message : String(err),
      });
      self.postMessage({ type: 'finished', ok: false });
    }
  }
};
