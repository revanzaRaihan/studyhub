export interface PracticeCheckSpec {
  /** Allow interactive Python input() prompts during checkpoint execution */
  allowInput?: boolean;
  /** Minimum number of non-empty stdout lines produced */
  minOutputLines?: number;
  /** Maximum number of non-empty stdout lines allowed (useful for verifying lines outside a loop) */
  maxOutputLines?: number;
  /** Optional custom feedback when maxOutputLines is exceeded */
  maxOutputLinesFeedback?: string;
  /** Minimum number of active (non-comment) print(...) / console.log(...) calls */
  minPrintCalls?: number;
  /** Maximum number of active print(...) / console.log(...) calls allowed */
  maxPrintCalls?: number;
  /** Minimum number of active input(...) calls */
  minInputCalls?: number;
  /** Require an active `for ... in ...` loop */
  requireForLoop?: boolean;
  /** Require an active `while ...` loop */
  requireWhileLoop?: boolean;
  /** Require an active `range(...)` call */
  requireRangeCall?: boolean;
  /** Require an active `if ...` statement */
  requireIfStatement?: boolean;
  /** Require an active `elif ...` branch */
  requireElifBranch?: boolean;
  /** Require an active `else:` branch */
  requireElseBranch?: boolean;
  /** Require a comparison operator (`==`, `!=`, `>=`, `<=`, `>`, `<`) */
  requireComparisonOp?: boolean;
  /** Require a logical operator (`and`, `or`, `not`) */
  requireLogicalOp?: boolean;
  /** Require the `in` membership keyword (e.g. `if item in inventory:`) */
  requireInKeyword?: boolean;
  /** Require the `break` loop-termination keyword */
  requireBreakKeyword?: boolean;
  /** Minimum number of user-defined `def name(...):` definitions */
  minFunctionDefs?: number;
  /** Maximum number of user-defined `def name(...):` definitions allowed */
  maxFunctionDefs?: number;
  /** Minimum number of parameters inside at least one `def name(p1, p2):` */
  minParameterizedFunctionParams?: number;
  /** Require at least one Default Parameter (`param=default`) in a `def` header */
  requireDefaultParam?: boolean;
  /** Minimum number of active calls `name(...)` to user-defined functions */
  minCustomFunctionCalls?: number;
  /** Require calling at least `minDistinct` built-in functions from `names` (e.g. len, sum, max, min, round) */
  minBuiltinCallsFrom?: {
    names: string[];
    minDistinct: number;
  };
  /** Require a single-line Ternary Operator (`val_true if cond else val_false`) */
  requireTernaryOneLiner?: boolean;
  /** Forbid single-line Ternary Operator (used when refactoring cramped one-liners into clean if/elif/else) */
  forbidTernaryOneLiner?: boolean;
  /** Require a single-line List Comprehension (`[expr for item in iterable]`) */
  requireListComprehension?: boolean;
  /** Minimum number of active variable assignments (`name = ...`) */
  minVariableAssignments?: number;
  /** Require int(...) or float(...) type casting in active code */
  requireTypeCast?: boolean;
  /** Require a list literal `[a, b, ...]` with at least N elements */
  requireListLiteralMinItems?: number;
  /** Require a dictionary literal `{k: v, ...}` with at least N key-value pairs */
  requireDictLiteralMinPairs?: number;
  /** Require bracket index read/access like `items[0]` */
  requireIndexAccess?: boolean;
  /** Require bracket index assignment like `items[1] = ...` */
  requireIndexAssignment?: boolean;
  /** Require dictionary bracket key read/access like `data["nama"]` */
  requireDictKeyAccess?: boolean;
  /** Require dictionary bracket key assignment like `data["level"] = 11` */
  requireDictKeyAssignment?: boolean;
  /** Require a specific dot-method call like `'append'` -> `.append(...)` */
  requireMethodCall?: string;
  /** Require at least one dot-method call from the given list, e.g. `['append', 'insert']` */
  requireAnyMethodCall?: string[];
  /** Substrings (case-insensitive) that must appear in stdout */
  mustIncludeOutput?: string[];
  /** Substrings (case-insensitive) that must NOT appear anywhere in stdout */
  mustExcludeOutput?: string[];
  /** Substrings (case-insensitive) that must NOT appear on the final non-empty stdout line */
  mustExcludeLastLine?: string[];
  /** Require at least one string literal ("..." or '...') in active code */
  requireStringLiteral?: boolean;
  /** Require at least one unquoted numeric arithmetic operation (+, -, *, /, //, %) */
  requireNumericMath?: boolean;
  /** Require at least one string + string concatenation ("a" + "b") */
  requireStringConcat?: boolean;
}

export interface PracticeExecutionResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  needInput?: boolean;
  needInputPrompt?: string;
  timedOut?: boolean;
}

export interface PracticeValidationOutcome {
  passed: boolean;
  feedback: string;
}

export interface TokenizedCodeSummary {
  codeWithoutComments: string;
  codeWithoutStringsOrComments: string;
  stringLiteralCount: number;
}

/**
 * Strips comments and replaces string literals with `__STR__` tokens so
 * structural checks never get tricked by commented-out code or text inside quotes.
 */
export function summarizeActiveCode(
  source: string,
  language: 'python' | 'javascript'
): TokenizedCodeSummary {
  let noComments = '';
  let masked = '';
  let stringLiteralCount = 0;
  let i = 0;
  const n = source.length;

  while (i < n) {
    // 1. Line comments (# in Python, // in JS)
    if (language === 'python' && source[i] === '#') {
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    if (
      language === 'javascript' &&
      source[i] === '/' &&
      source[i + 1] === '/'
    ) {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    // Block comments /* ... */ in JS
    if (
      language === 'javascript' &&
      source[i] === '/' &&
      source[i + 1] === '*'
    ) {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') {
          noComments += '\n';
          masked += '\n';
        }
        i++;
      }
      i += 2;
      continue;
    }

    // 2. Python triple-quoted strings ("""...""" or '''...''')
    if (
      language === 'python' &&
      ((source.startsWith('"""', i) && (source[i] === '"')) ||
        source.startsWith("'''", i))
    ) {
      const delim = source.slice(i, i + 3);
      const start = i;
      i += 3;
      while (i < n && !source.startsWith(delim, i)) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        i++;
      }
      i = Math.min(n, i + 3);
      noComments += source.slice(start, i);
      masked += ' __STR__ ';
      stringLiteralCount++;
      continue;
    }

    // 3. Single / double / backtick string literals
    const ch = source[i];
    if (
      ch === '"' ||
      ch === "'" ||
      (language === 'javascript' && ch === '`')
    ) {
      const quote = ch;
      const start = i;
      i++;
      while (i < n && source[i] !== quote) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (quote !== '`' && source[i] === '\n') {
          break;
        }
        i++;
      }
      if (i < n && source[i] === quote) i++;
      noComments += source.slice(start, i);
      masked += ' __STR__ ';
      stringLiteralCount++;
      continue;
    }

    noComments += ch;
    masked += ch;
    i++;
  }

  return {
    codeWithoutComments: noComments,
    codeWithoutStringsOrComments: masked,
    stringLiteralCount,
  };
}

/** Provides a friendly 1-sentence Indonesian hint for common beginner Python errors */
export function diagnoseFriendlyError(
  stderr: string,
  language: 'python' | 'javascript'
): string {
  if (language === 'python') {
    if (/InfiniteLoopGuard|_InfiniteLoopError/i.test(stderr)) {
      return 'Terdeteksi Infinite Loop (perulangan tanpa henti)! Pastikan nilai kondisi di dalam `while` berubah (misalnya dikurangi atau memakai `input()`) agar loop bisa berhenti.';
    }
    if (/IndentationError/i.test(stderr)) {
      return 'IndentationError: Baris kode di dalam blok `def`, `if`, `elif`, `else`, `for`, atau `while` wajib menjorok ke kanan (tambahkan 2 atau 4 spasi di awal baris).';
    }
    if (/Maybe you meant '=='/i.test(stderr)) {
      return 'Di dalam syarat `if`, `elif`, atau `while`, gunakan tanda sama dengan ganda `==` untuk membandingkan nilai (`=` tunggal hanya untuk mengisi variable).';
    }
    if (/SyntaxError:\s*expected\s*'\('/i.test(stderr)) {
      return 'Saat membuat function dengan `def`, sertakan tanda kurung `()` dan titik dua `:` setelah nama function (contoh: `def tampilkan_menu():`).';
    }
    if (/SyntaxError:\s*expected\s*':'/i.test(stderr)) {
      return 'Jangan lupa menuliskan tanda titik dua `:` di akhir baris `def`, `if`, `elif`, `else`, `for`, atau `while` (serta gunakan `elif`, bukan `else if`).';
    }
    if (/NameError:\s*name\s*'Print'\s*is not defined/.test(stderr)) {
      return 'Di Python, kata kunci `print` wajib ditulis dengan huruf kecil semua (`print`, bukan `Print`).';
    }
    if (
      /unterminated string literal|EOL while scanning string literal/i.test(
        stderr
      )
    ) {
      return 'Ada tanda kutip `"` atau `\'` yang belum ditutup. Pastikan teks dibuka dan ditutup dengan tanda kutip yang sama.';
    }
    if (/was never closed|unexpected EOF while parsing/i.test(stderr)) {
      return 'Periksa tanda kurung buka `(` dan pastikan sudah ditutup dengan `)` di akhir perintah.';
    }
    if (/NameError:\s*name\s*'[^']+'\s*is not defined/.test(stderr)) {
      return 'Ada nama variable atau teks tanpa tanda kutip yang belum dikenali. Pastikan nama variable sudah dibuat sebelumnya, atau bungkus teks biasa dengan `"..."`.';
    }
    if (
      /ValueError:\s*(?:invalid literal for int|could not convert string to float)/i.test(
        stderr
      )
    ) {
      return 'Karena kodemu memakai `int()` atau `float()`, ketikkan jawaban berupa angka (misalnya `20000`) saat mengisi input di terminal.';
    }
    if (/IndexError:\s*list index out of range/i.test(stderr)) {
      return 'Nomor index yang dipanggil melewati jumlah isi List. Ingat, nomor index di Python selalu dimulai dari `0`.';
    }
    if (/KeyError:/i.test(stderr)) {
      return 'Nama Key yang dipanggil tidak ditemukan di dalam Dictionary. Periksa ejaan serta huruf besar/kecil Key-nya.';
    }
    if (/UnboundLocalError:/i.test(stderr)) {
      return 'UnboundLocalError: Variable Global tidak bisa langsung diubah nilainya di dalam Local Scope function. Gunakan nama variable lokal yang baru di dalam function.';
    }
    if (/missing \d+ required positional argument/i.test(stderr)) {
      return 'Jumlah Argument saat memanggil function masih kurang dari jumlah Parameter pada `def` (kecuali parameternya memiliki Default Parameter `=`).';
    }
    if (
      /takes \d+ positional arguments? but \d+ (?:were|was) given/i.test(stderr)
    ) {
      return 'Jumlah Argument yang dikirim saat memanggil function lebih banyak daripada jumlah Parameter yang disiapkan pada `def`.';
    }
    if (/list\.remove\(x\):\s*x not in list/i.test(stderr)) {
      return 'Item yang ingin dihapus dengan `.remove()` tidak ditemukan di dalam List. Pastikan tulisannya persis sama (termasuk huruf besar/kecilnya).';
    }
    if (
      /TypeError:\s*unsupported operand type\(s\) for [^:]+:\s*'str'\s*and\s*'int'|'int'\s*and\s*'str'/i.test(
        stderr
      )
    ) {
      return 'Hasil `input()` selalu berupa String sehingga belum bisa langsung dihitung dengan angka. Bungkus dengan `int(...)` atau `float(...)` terlebih dahulu.';
    }
    if (
      /TypeError:\s*can only concatenate str|unsupported operand type/i.test(
        stderr
      )
    ) {
      return 'Tanda `+` tidak bisa menggabungkan teks (String) langsung dengan angka tanpa tanda kutip. Gunakan tanda koma `,` di dalam `print()` atau samakan tipe datanya.';
    }
    if (/SyntaxError/i.test(stderr)) {
      return 'Masih ada penulisan rumus kode yang belum sesuai aturan Python. Cek kembali tanda kurung `()` dan tanda kutip `""`.';
    }
  }
  return 'Masih ada error saat kode dijalankan. Perbaiki baris yang ditandai pada pesan error di atas ya!';
}

/** Counts the maximum number of top-level `key: value` pairs inside any `{ ... }` literal in masked code */
function countMaxDictLiteralPairs(masked: string): number {
  let maxPairs = 0;
  for (let start = 0; start < masked.length; start++) {
    if (masked[start] !== '{') continue;
    let depth = 0;
    let end = -1;
    for (let j = start; j < masked.length; j++) {
      const ch = masked[j];
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    if (end === -1) continue;

    const inner = masked.slice(start + 1, end);
    let pairs = 0;
    let segHasColon = false;
    let bracketDepth = 0;
    for (let k = 0; k < inner.length; k++) {
      const ch = inner[k];
      if (ch === '[' || ch === '(' || ch === '{') {
        bracketDepth++;
      } else if (ch === ']' || ch === ')' || ch === '}') {
        bracketDepth = Math.max(0, bracketDepth - 1);
      } else if (ch === ':' && bracketDepth === 0) {
        segHasColon = true;
      } else if (ch === ',' && bracketDepth === 0) {
        if (segHasColon) pairs++;
        segHasColon = false;
      }
    }
    if (segHasColon) pairs++;
    if (pairs > maxPairs) maxPairs = pairs;
  }
  return maxPairs;
}

/**
 * Validates student code + real runtime execution result against a checkpoint spec.
 */
export function validatePracticeSubmission(
  code: string,
  execResult: PracticeExecutionResult,
  spec: PracticeCheckSpec,
  language: 'python' | 'javascript' = 'python',
  successMessage?: string
): PracticeValidationOutcome {
  if (!code.trim()) {
    return {
      passed: false,
      feedback: 'Tulis kodemu terlebih dahulu di kotak editor sebelum menekan tombol cek.',
    };
  }

  if (execResult.timedOut) {
    return {
      passed: false,
      feedback: 'Eksekusi terlalu lama (kemungkinan ada perulangan tanpa henti). Periksa kembali kodemu.',
    };
  }

  if (execResult.needInput && !spec.allowInput) {
    return {
      passed: false,
      feedback:
        'Latihan singkat ini belum memerlukan `input()`. Cukup gunakan perintah yang diminta pada soal.',
    };
  }

  if (!execResult.ok) {
    return {
      passed: false,
      feedback: diagnoseFriendlyError(execResult.stderr, language),
    };
  }

  const summary = summarizeActiveCode(code, language);
  const masked = summary.codeWithoutStringsOrComments;

  if (spec.minVariableAssignments && spec.minVariableAssignments > 0) {
    const varMatches =
      masked.match(/^[ \t]*[A-Za-z_]\w*(?:\s*\[[^\]]+\])?\s*=(?!=)/gm) ?? [];
    const pureVarMatches = varMatches.filter((m) => !m.includes('['));
    if (pureVarMatches.length < spec.minVariableAssignments) {
      return {
        passed: false,
        feedback: `Buat minimal ${spec.minVariableAssignments} variable menggunakan tanda \`=\` (saat ini baru ${pureVarMatches.length}).`,
      };
    }
  }

  if (spec.minInputCalls && spec.minInputCalls > 0) {
    const inputCount = (masked.match(/\binput\s*\(/g) ?? []).length;
    if (inputCount < spec.minInputCalls) {
      return {
        passed: false,
        feedback:
          spec.minInputCalls === 1
            ? 'Gunakan perintah `input(...)` untuk meminta data langsung dari pengguna.'
            : `Gunakan minimal ${spec.minInputCalls} perintah \`input(...)\` (saat ini baru ${inputCount}).`,
      };
    }
  }

  if (spec.requireTypeCast) {
    const hasCast = /\b(?:int|float)\s*\(/.test(masked);
    if (!hasCast) {
      return {
        passed: false,
        feedback:
          'Gunakan Type Casting `int(...)` atau `float(...)` untuk mengubah hasil input menjadi tipe data angka.',
      };
    }
  }

  if (
    spec.requireListLiteralMinItems &&
    spec.requireListLiteralMinItems > 0
  ) {
    const listMatches = masked.match(/\[([^\[\]]*)\]/g) ?? [];
    const qualifies = listMatches.some((raw) => {
      const inner = raw.slice(1, -1).trim();
      if (!inner) return false;
      const items = inner
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      // Exclude single-number index brackets like menu[0] by checking assignment or >=2 items
      return items.length >= spec.requireListLiteralMinItems!;
    });
    if (!qualifies) {
      return {
        passed: false,
        feedback: `Buat sebuah List menggunakan kurung siku \`[...]\` yang berisi minimal ${spec.requireListLiteralMinItems} item yang dipisahkan tanda koma.`,
      };
    }
  }

  if (
    spec.requireDictLiteralMinPairs &&
    spec.requireDictLiteralMinPairs > 0
  ) {
    const maxPairs = countMaxDictLiteralPairs(masked);
    if (maxPairs < spec.requireDictLiteralMinPairs) {
      return {
        passed: false,
        feedback: `Buat sebuah Dictionary menggunakan kurung kurawal \`{...}\` yang berisi minimal ${spec.requireDictLiteralMinPairs} pasangan \`"key": value\`.`,
      };
    }
  }

  if (spec.requireIndexAccess) {
    // Match `identifier[index]` that is NOT on the left side of an assignment `=`
    const indexUsages =
      masked.match(/\b[A-Za-z_]\w*\s*\[\s*-?\d+\s*\](?!\s*=(?!=))/g) ?? [];
    if (indexUsages.length === 0) {
      return {
        passed: false,
        feedback:
          'Gunakan nomor Index di dalam kurung siku (contoh: `menu_kafe[0]`) untuk mengambil elemen dari List.',
      };
    }
  }

  if (spec.requireIndexAssignment) {
    const hasIdxAssign =
      /^[ \t]*[A-Za-z_]\w*\s*\[\s*-?\d+\s*\]\s*=(?!=)/m.test(masked);
    if (!hasIdxAssign) {
      return {
        passed: false,
        feedback:
          'Ubah salah satu isi List menggunakan nomor index-nya, misalnya `menu_kafe[1] = "Matcha"`.',
      };
    }
  }

  if (spec.requireDictKeyAccess) {
    const keyUsages =
      masked.match(
        /\b[A-Za-z_]\w*\s*\[\s*(?:__STR__|[A-Za-z_]\w*)\s*\](?!\s*=(?!=))/g
      ) ?? [];
    if (keyUsages.length === 0) {
      return {
        passed: false,
        feedback:
          'Panggil nilai di dalam Dictionary menggunakan nama Key di dalam kurung siku, misalnya `biodata["kota"]`.',
      };
    }
  }

  if (spec.requireDictKeyAssignment) {
    const hasKeyAssign =
      /^[ \t]*[A-Za-z_]\w*\s*\[\s*(?:__STR__|[A-Za-z_]\w*)\s*\]\s*=(?!=)/m.test(
        masked
      );
    if (!hasKeyAssign) {
      return {
        passed: false,
        feedback:
          'Tambahkan atau ubah nilai Key pada Dictionary menggunakan kurung siku dan `=`, misalnya `karakter["level"] = 11`.',
      };
    }
  }

  if (spec.requireAnyMethodCall && spec.requireAnyMethodCall.length > 0) {
    const matchedAny = spec.requireAnyMethodCall.some((name) => {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\.\\s*${escaped}\\s*\\(`).test(masked);
    });
    if (!matchedAny) {
      const choices = spec.requireAnyMethodCall
        .map((m) => `\`.${m}(...)\``)
        .join(' atau ');
      return {
        passed: false,
        feedback: `Gunakan method ${choices} pada struktur data milikmu.`,
      };
    }
  }

  if (spec.requireMethodCall) {
    const escaped = spec.requireMethodCall.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );
    const methodRegex = new RegExp(`\\.\\s*${escaped}\\s*\\(`);
    if (!methodRegex.test(masked)) {
      return {
        passed: false,
        feedback: `Gunakan method \`.${spec.requireMethodCall}(...)\` pada struktur data milikmu.`,
      };
    }
  }

  if (spec.requireForLoop) {
    const hasFor =
      /\bfor\s+[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*\s+in\b/.test(masked);
    if (!hasFor) {
      return {
        passed: false,
        feedback:
          'Gunakan perulangan `for` (contoh: `for i in range(...):` atau `for item in daftar:`) untuk mengulang kode secara otomatis.',
      };
    }
  }

  if (spec.requireRangeCall) {
    if (!/\brange\s*\(/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan fungsi `range(...)` pada baris `for` untuk menentukan jumlah putaran perulangan.',
      };
    }
  }

  if (spec.requireWhileLoop) {
    if (!/\bwhile\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan perulangan `while` beserta syarat kondisinya untuk menyelesaikan latihan ini.',
      };
    }
  }

  if (spec.requireIfStatement) {
    if (!/\bif\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan percabangan `if` untuk memeriksa syarat kondisi pada kodemu.',
      };
    }
  }

  if (spec.requireElifBranch) {
    if (!/\belif\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Tambahkan cabang alternatif `elif` untuk menangani pilihan syarat berikutnya.',
      };
    }
  }

  if (spec.requireElseBranch) {
    if (!/\belse\s*:/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Tambahkan cabang cadangan `else:` untuk menangani kondisi saat syarat di atasnya tidak terpenuhi.',
      };
    }
  }

  if (spec.requireComparisonOp) {
    if (!/(?:==|!=|>=|<=|>|<)/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan Comparison Operator (`==`, `!=`, `>`, `<`, `>=`, atau `<=`) untuk membandingkan dua nilai.',
      };
    }
  }

  if (spec.requireLogicalOp) {
    if (!/\b(?:and|or|not)\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan Logical Operator (`and`, `or`, atau `not`) sesuai instruksi latihan.',
      };
    }
  }

  if (spec.requireInKeyword) {
    if (!/\bin\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan kata kunci `in` di dalam `if` (contoh: `if pesanan in menu_tersedia:`) untuk memeriksa isi List.',
      };
    }
  }

  if (spec.requireBreakKeyword) {
    if (!/\bbreak\b/.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan perintah `break` di dalam `if` untuk menghentikan perulangan begitu item ditemukan.',
      };
    }
  }

  if (
    (spec.minFunctionDefs && spec.minFunctionDefs > 0) ||
    (spec.maxFunctionDefs && spec.maxFunctionDefs > 0) ||
    (spec.minParameterizedFunctionParams &&
      spec.minParameterizedFunctionParams > 0) ||
    spec.requireDefaultParam ||
    (spec.minCustomFunctionCalls && spec.minCustomFunctionCalls > 0)
  ) {
    const defHeaderRegex = /^[ \t]*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm;
    const definedNames: string[] = [];
    let totalDefCount = 0;
    let maxParamCount = 0;
    let anyHasDefault = false;
    let match: RegExpExecArray | null;

    while ((match = defHeaderRegex.exec(masked)) !== null) {
      totalDefCount++;
      if (!definedNames.includes(match[1])) {
        definedNames.push(match[1]);
      }
      const rawParams = match[2].trim();
      const paramList = rawParams
        ? rawParams
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean)
        : [];
      if (paramList.length > maxParamCount) {
        maxParamCount = paramList.length;
      }
      if (paramList.some((p) => p.includes('='))) {
        anyHasDefault = true;
      }
    }

    if (spec.minFunctionDefs && definedNames.length < spec.minFunctionDefs) {
      return {
        passed: false,
        feedback:
          spec.minFunctionDefs === 1
            ? 'Buat sebuah User-Defined Function menggunakan kata kunci `def nama_fungsi():`.'
            : `Buat minimal ${spec.minFunctionDefs} function berbeda menggunakan kata kunci \`def\` (saat ini baru ${definedNames.length}).`,
      };
    }

    if (spec.maxFunctionDefs && totalDefCount > spec.maxFunctionDefs) {
      return {
        passed: false,
        feedback: `Cukup buat ${spec.maxFunctionDefs} function fleksibel saja menggunakan Parameter (saat ini masih ada ${totalDefCount} function terpisah).`,
      };
    }

    if (
      spec.minParameterizedFunctionParams &&
      maxParamCount < spec.minParameterizedFunctionParams
    ) {
      return {
        passed: false,
        feedback:
          spec.minParameterizedFunctionParams === 1
            ? 'Tambahkan minimal 1 Parameter di dalam tanda kurung `def`, misalnya `def sapa(nama):`.'
            : `Tambahkan minimal ${spec.minParameterizedFunctionParams} Parameter yang dipisahkan tanda koma di dalam \`def\` (saat ini baru ${maxParamCount}).`,
      };
    }

    if (spec.requireDefaultParam && !anyHasDefault) {
      return {
        passed: false,
        feedback:
          'Pasang Default Parameter menggunakan tanda `=` pada salah satu parameter di `def` (contoh: `def hitung(harga, diskon=0):`).',
      };
    }

    if (spec.minCustomFunctionCalls && spec.minCustomFunctionCalls > 0) {
      const withoutDefs = masked.replace(
        /^[ \t]*def\s+[A-Za-z_]\w*\s*\(/gm,
        ''
      );
      let callCount = 0;
      for (const fnName of definedNames) {
        const escaped = fnName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const matches =
          withoutDefs.match(new RegExp(`(?<!\\.)\\b${escaped}\\s*\\(`, 'g')) ??
          [];
        callCount += matches.length;
      }

      if (callCount < spec.minCustomFunctionCalls) {
        return {
          passed: false,
          feedback:
            callCount === 0
              ? 'Function sudah dibuat dengan `def`, tetapi belum dipanggil! Panggil nama function lengkap dengan tanda kurung `()` di bagian bawah kode (rata kiri).'
              : `Panggil function buatanmu minimal ${spec.minCustomFunctionCalls} kali lengkap dengan tanda kurung \`()\` (saat ini baru ${callCount} kali).`,
        };
      }
    }
  }

  const ternaryRegex =
    /^[ \t]*[^\n:#]+?\bif\b[^\n:]+?\belse\b(?!\s*:)[^\n]+$/m;

  if (spec.requireTernaryOneLiner && !ternaryRegex.test(masked)) {
    return {
      passed: false,
      feedback:
        'Gunakan rumus One Liner Conditional dalam 1 baris: `variable = nilai_benar if syarat else nilai_salah` (tanpa titik dua `:`).',
    };
  }

  if (spec.forbidTernaryOneLiner && ternaryRegex.test(masked)) {
    return {
      passed: false,
      feedback:
        'Hapus baris One Liner yang bertumpuk dan ganti seluruhnya dengan blok `if`, `elif`, dan `else` biasa agar mudah dibaca.',
    };
  }

  if (spec.requireListComprehension) {
    const listCompRegex =
      /\[[^\[\]\n]+\bfor\s+[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*\s+in\b[^\[\]\n]+\]/;
    if (!listCompRegex.test(masked)) {
      return {
        passed: false,
        feedback:
          'Gunakan List Comprehension dalam 1 baris dengan format `[aksi for item in data_awal]`.',
      };
    }
  }

  if (spec.minBuiltinCallsFrom) {
    const { names, minDistinct } = spec.minBuiltinCallsFrom;
    const usedDistinct = names.filter((fn) => {
      const escaped = fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?<!\\.)\\b${escaped}\\s*\\(`).test(masked);
    });
    if (usedDistinct.length < minDistinct) {
      const formattedList = names.map((n) => `\`${n}()\``).join(', ');
      return {
        passed: false,
        feedback:
          minDistinct === 1
            ? `Gunakan Built-in Function ${formattedList} pada kodemu.`
            : `Gunakan minimal ${minDistinct} Built-in Function berbeda dari: ${formattedList} (saat ini baru ${usedDistinct.length}).`,
      };
    }
  }

  if (spec.minPrintCalls && spec.minPrintCalls > 0) {
    const printRegex =
      language === 'python'
        ? /\bprint\s*\(/g
        : /\bconsole\s*\.\s*log\s*\(/g;
    const count = (masked.match(printRegex) ?? []).length;
    if (count < spec.minPrintCalls) {
      const cmdName = language === 'python' ? 'print(...)' : 'console.log(...)';
      return {
        passed: false,
        feedback:
          spec.minPrintCalls === 1
            ? `Gunakan perintah \`${cmdName}\` yang aktif (bukan di dalam komentar) untuk menampilkan hasil.`
            : `Gunakan minimal ${spec.minPrintCalls} perintah \`${cmdName}\` yang aktif (saat ini baru ${count}).`,
      };
    }
  }

  if (spec.maxPrintCalls && spec.maxPrintCalls > 0) {
    const printRegex =
      language === 'python'
        ? /\bprint\s*\(/g
        : /\bconsole\s*\.\s*log\s*\(/g;
    const count = (masked.match(printRegex) ?? []).length;
    if (count > spec.maxPrintCalls) {
      return {
        passed: false,
        feedback:
          spec.maxPrintCalls === 1
            ? 'Cukup gunakan 1 perintah `print(...)` saja di dalam blok loop agar perulangannya bekerja otomatis tanpa mengetik `print` berulang-ulang.'
            : `Gunakan maksimal ${spec.maxPrintCalls} perintah \`print(...)\` (saat ini ada ${count}).`,
      };
    }
  }

  if (spec.requireStringLiteral && summary.stringLiteralCount < 1) {
    return {
      passed: false,
      feedback:
        'Jangan lupa membungkus teks dengan tanda kutip `"..."` agar dikenali sebagai String.',
    };
  }

  if (spec.requireNumericMath) {
    const hasUnquotedMath =
      /(?:\d+(?:\.\d+)?|\))\s*(?:\/\/|\*\*|[+\-*/%])\s*(?:\(|\d+(?:\.\d+)?)/.test(
        masked
      );
    if (!hasUnquotedMath) {
      return {
        passed: false,
        feedback:
          'Belum ada perhitungan matematika angka tanpa tanda kutip. Tulis angkanya langsung tanpa kutip, misalnya `print(12 * 4)`.',
      };
    }
  }

  if (spec.requireStringConcat) {
    const hasStrConcat = /__STR__\s*\+\s*__STR__/.test(masked);
    if (!hasStrConcat) {
      return {
        passed: false,
        feedback:
          'Belum ada penggabungan dua buah String dengan tanda `+`. Contoh: `print("Halo " + "Coder!")`.',
      };
    }
  }

  const nonEmptyLines = execResult.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (spec.minOutputLines && nonEmptyLines.length < spec.minOutputLines) {
    return {
      passed: false,
      feedback:
        spec.minOutputLines === 1
          ? 'Output di layar masih kosong. Pastikan `print(...)` berisi pesan atau hasil hitungan.'
          : `Tampilkan minimal ${spec.minOutputLines} baris output di layar (saat ini baru ${nonEmptyLines.length} baris).`,
    };
  }

  if (spec.maxOutputLines && nonEmptyLines.length > spec.maxOutputLines) {
    return {
      passed: false,
      feedback:
        spec.maxOutputLinesFeedback ??
        `Jumlah baris output terlalu banyak (${nonEmptyLines.length} baris, seharusnya maksimal ${spec.maxOutputLines} baris). Periksa kembali jumlah putaran atau indentasi kodemu.`,
    };
  }

  if (spec.mustIncludeOutput && spec.mustIncludeOutput.length > 0) {
    const lowerOut = execResult.stdout.toLowerCase();
    for (const expected of spec.mustIncludeOutput) {
      if (!lowerOut.includes(expected.toLowerCase())) {
        return {
          passed: false,
          feedback: `Pastikan hasil output di layar menampilkan "${expected}".`,
        };
      }
    }
  }

  if (spec.mustExcludeOutput && spec.mustExcludeOutput.length > 0) {
    const lowerOut = execResult.stdout.toLowerCase();
    for (const forbidden of spec.mustExcludeOutput) {
      if (lowerOut.includes(forbidden.toLowerCase())) {
        return {
          passed: false,
          feedback: `Item "${forbidden}" masih ikut tercetak. Pastikan perulangan berhenti lebih awal dengan \`break\` begitu target ditemukan!`,
        };
      }
    }
  }

  if (spec.mustExcludeLastLine && spec.mustExcludeLastLine.length > 0) {
    const lastLineLower = (
      nonEmptyLines[nonEmptyLines.length - 1] ?? ''
    ).toLowerCase();
    for (const forbidden of spec.mustExcludeLastLine) {
      if (lastLineLower.includes(forbidden.toLowerCase())) {
        return {
          passed: false,
          feedback: `Pastikan ${forbidden} sudah berhasil dihapus sehingga tidak muncul lagi pada output akhir.`,
        };
      }
    }
  }

  return {
    passed: true,
    feedback:
      successMessage ??
      'Benar! Poin pembelajaran berikutnya sekarang sudah terbuka.',
  };
}

/* -------------------------------------------------------------------------- */
/* SHARED SINGLETON PYTHON WORKER QUEUE FOR FAST <15ms LESSON CHECKPOINTS     */
/* -------------------------------------------------------------------------- */
let sharedWorker: Worker | null = null;
let runChain: Promise<unknown> = Promise.resolve();

function resetSharedWorker() {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
}

export function executePythonCheckpoint(
  code: string,
  inputs: string[] = [],
  seed = 42,
  timeoutMs = 12000
): Promise<PracticeExecutionResult> {
  const job = runChain.then(
    () =>
      new Promise<PracticeExecutionResult>((resolve) => {
        if (!sharedWorker) {
          sharedWorker = new Worker(
            new URL('../workers/pythonRunner.worker.ts', import.meta.url),
            { type: 'module' }
          );
        }

        const worker = sharedWorker;
        const stdoutChunks: string[] = [];
        const stderrChunks: string[] = [];
        let settled = false;

        const finish = (res: PracticeExecutionResult) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          worker.removeEventListener('message', onMsg);
          worker.removeEventListener('error', onErr);
          resolve(res);
        };

        const timer = window.setTimeout(() => {
          resetSharedWorker();
          finish({
            ok: false,
            stdout: stdoutChunks.join('\n'),
            stderr: stderrChunks.join('\n'),
            timedOut: true,
          });
        }, timeoutMs);

        const onMsg = (e: MessageEvent) => {
          const msg = e.data;
          if (!msg) return;
          if (msg.type === 'clear_output') {
            stdoutChunks.length = 0;
            stderrChunks.length = 0;
          } else if (msg.type === 'stdout') {
            stdoutChunks.push(String(msg.text));
          } else if (msg.type === 'stderr') {
            stderrChunks.push(String(msg.text));
          } else if (msg.type === 'need_input') {
            finish({
              ok: false,
              stdout: stdoutChunks.join('\n'),
              stderr: stderrChunks.join('\n'),
              needInput: true,
              needInputPrompt: String(msg.prompt ?? ''),
            });
          } else if (msg.type === 'finished') {
            finish({
              ok: Boolean(msg.ok) && stderrChunks.length === 0,
              stdout: stdoutChunks.join('\n'),
              stderr: stderrChunks.join('\n'),
            });
          }
        };

        const onErr = (err: ErrorEvent) => {
          resetSharedWorker();
          finish({
            ok: false,
            stdout: stdoutChunks.join('\n'),
            stderr: err.message || 'Worker runtime error',
          });
        };

        worker.addEventListener('message', onMsg);
        worker.addEventListener('error', onErr);
        worker.postMessage({
          type: 'run',
          code,
          inputs,
          seed,
        });
      })
  );

  runChain = job.catch(() => undefined);
  return job;
}
