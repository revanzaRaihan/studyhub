import type { PracticeCheckSpec } from '../utils/lessonCheckpointRunner';

export interface LessonPracticeBlock {
  type: 'practice';
  id: string;
  badge?: string;
  prompt: string;
  starterCode?: string;
  placeholder?: string;
  language: 'python' | 'javascript';
  check: PracticeCheckSpec;
  successMessage?: string;
}

export type LessonContentBlock =
  | { type: 'part'; label: string; title: string }
  | { type: 'callout'; title: string; text: string }
  | { type: 'heading'; number?: string; text: string }
  | { type: 'subheading'; text: string; divider?: boolean }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | {
      type: 'code';
      language: 'javascript' | 'python';
      code: string;
      output?: string;
      hideOutput?: boolean;
    }
  | LessonPracticeBlock
  | {
      type: 'cases';
      title: string;
      description?: string;
      caseIds: string[];
    };

export interface StudyCase {
  id: string;
  partLabel?: string;
  folderName: string;
  title: string;
  duration: string;
  mode: string;
  scenario: string;
  quote?: {
    label: string;
    text: string;
  };
  notes?: {
    title: string;
    items: string[];
  };
  tasks: string[];
}

export interface StudyLesson {
  id: string;
  label: string;
  topic: string;
  /** Bold stacked uppercase headline lines (like INSIDE / THE / STUDIO) */
  posterHeadline: string[];
  /** Optional YouTube video ID (e.g. "kqtD5dpn9C8" -> https://www.youtube.com/embed/kqtD5dpn9C8) */
  youtubeId?: string;
  /** Conversational editorial paragraphs for the left column */
  description: string[];
  /** Optional rich structured article blocks (headings, tables, code blocks, callouts) */
  articleBlocks?: LessonContentBlock[];
  cases: StudyCase[];
}

export interface StudyTrack {
  id: 'python-coder' | 'python-gamedev' | 'js-dev';
  slug: string;
  title: string;
  lessons: StudyLesson[];
}

export const STUDY_TRACKS: StudyTrack[] = [
  {
    id: 'python-coder',
    slug: 'python-coder',
    title: 'Python Coder',
    lessons: [
      {
        id: 'py-l1',
        label: 'Lesson 1',
        topic: 'Python Print & Operator Matematika',
        posterHeadline: ['PYTHON', 'PRINT &', 'OPERATOR'],
        description: [
          'Pelajari kegunaan perintah print, aturan penulisan string dengan tanda kutip, serta cara mengolah angka dan teks menggunakan operator aritmetika di Python.',
        ],
        articleBlocks: [
          {
            type: 'heading',
            number: '01',
            text: 'Apa Kegunaan Print di Python?',
          },
          {
            type: 'paragraph',
            text: 'Saat kamu menulis kode, komputer sebenarnya memproses semuanya secara diam-diam di belakang layar. Kamu tidak akan tahu apa yang sedang terjadi jika komputer tidak menampilkannya.',
          },
          {
            type: 'paragraph',
            text: 'Di sinilah fungsi `print` bekerja. Perintah `print` digunakan untuk menampilkan hasil, pesan, atau informasi apa pun dari dalam kode ke layar komputer agar bisa dibaca oleh manusia.',
          },
          {
            type: 'code',
            language: 'python',
            code: `print("Halo, dunia!")`,
            output: `Halo, dunia!`,
          },
          {
            type: 'practice',
            id: 'py-l1-cp1',
            badge: 'Coba Mandiri · Poin 01',
            language: 'python',
            prompt:
              'Sekarang giliranmu! Gunakan **1 perintah `print`** untuk menampilkan nama panggilanmu atau kalimat sapaan bebas pertamamu ke layar komputer.',
            check: {
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Membedah Rumus Print',
          },
          {
            type: 'paragraph',
            text: 'Menulis `print` di Python memiliki aturan baku. Jika ada satu bagian saja yang hilang, komputer akan bingung dan memunculkan pesan error.',
          },
          {
            type: 'paragraph',
            text: 'Pertama, kamu harus mengetik kata kunci `print` dengan huruf kecil semua. Setelah itu, langsung ikuti dengan tanda kurung buka dan tutup `()`.',
          },
          {
            type: 'paragraph',
            text: 'Di dalam tanda kurung tersebut, masukkan tanda kutip dua `""`. Nah, di antara tanda kutip itulah kamu bebas menuliskan karakter apa saja, mulai dari kata-kata, kalimat, angka, hingga simbol.',
          },
          {
            type: 'code',
            language: 'python',
            code: `print("Selamat datang di kelas Python")
print("12345")
print("Level 1: Siap mulai! @#$")`,
            output: `Selamat datang di kelas Python
12345
Level 1: Siap mulai! @#$`,
          },
          {
            type: 'practice',
            id: 'py-l1-cp2',
            badge: 'Coba Mandiri · Poin 02',
            language: 'python',
            prompt:
              'Dua baris kode di bawah ini masih **salah aturan penulisannya** sehingga komputer akan bingung dan error. Perbaiki kedua baris tersebut sesuai rumus baku `print` agar keduanya berhasil tampil di layar!',
            starterCode: `Print("Aku sudah paham rumus print")
print("Siap lanjut ke Poin 03!"`,
            check: {
              minPrintCalls: 2,
              minOutputLines: 2,
            },
            successMessage:
              'Tepat sekali! Huruf kecil `print` dan tanda kurung tutup `)` sudah lengkap. Poin 03 sekarang terbuka!',
          },
          {
            type: 'heading',
            number: '03',
            text: 'Kenapa Harus Ada Tanda Kutip?',
          },
          {
            type: 'paragraph',
            text: 'Coba pikirkan sejenak. Kenapa kita tidak langsung menulis `print(Halo)` saja tanpa tanda kutip?',
          },
          {
            type: 'paragraph',
            text: 'Jawabannya sederhana. Komputer itu pada dasarnya tidak sepintar manusia. Komputer tidak bisa menebak apa yang sedang kita pikirkan. Jika kamu menulis kata tanpa tanda kutip, komputer akan mengira itu adalah perintah rahasia atau rumus tertentu, lalu langsung error karena tidak mengenalinya.',
          },
          {
            type: 'paragraph',
            text: 'Tanda kutip berfungsi sebagai penanda agar komputer tahu bahwa semua karakter di dalamnya hanyalah sebuah tulisan biasa yang harus ditampilkan apa adanya.',
          },
          {
            type: 'paragraph',
            text: 'Dalam dunia pemrograman, kumpulan karakter yang berada di dalam tanda kutip ini disebut dengan **String**. Jadi, setiap kali kamu membungkus teks dengan tanda kutip, kamu sedang membuat sebuah *string*.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Komputer paham ini adalah String (teks biasa)
print("Belajar Python itu seru")

# Tanpa tanda kutip, komputer akan bingung dan error
# print(Belajar Python itu seru)`,
            output: `Belajar Python itu seru`,
          },
          {
            type: 'practice',
            id: 'py-l1-cp3',
            badge: 'Coba Mandiri · Poin 03',
            language: 'python',
            prompt:
              'Baris kode di bawah ini belum memakai tanda kutip sehingga akan error. Bungkus tulisannya dengan tanda kutip dua `""` agar menjadi **String**, lalu tambahkan **1 baris `print` baru** di bawahnya berisi game atau makanan favoritmu!',
            starterCode: `print(Belajar String di Python)`,
            check: {
              minPrintCalls: 2,
              minOutputLines: 2,
              requireStringLiteral: true,
              mustIncludeOutput: ['Belajar String di Python'],
            },
            successMessage:
              'Keren! Kedua teks sudah dikenali sebagai String dan tercetak mulus. Poin 04 (terakhir!) sekarang terbuka!',
          },
          {
            type: 'heading',
            number: '04',
            text: 'Operator Aritmetika',
          },
          {
            type: 'paragraph',
            text: 'Selain menampilkan teks, Python juga bisa bekerja layaknya kalkulator canggih menggunakan **Operator Aritmetika**. Operator ini adalah simbol-simbol matematika yang dipakai untuk mengoperasikan dua nilai atau lebih.',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa langsung menuliskan operasi matematika di dalam `print` tanpa tanda kutip, agar Python menghitung hasilnya terlebih dahulu sebelum menampilkannya ke layar.',
          },
          {
            type: 'code',
            language: 'python',
            code: `print(10 + 5)   # Penjumlahan
print(20 - 8)   # Pengurangan
print(4 * 3)    # Perkalian
print(10 / 2)   # Pembagian`,
            output: `15
12
12
5.0`,
          },
          {
            type: 'paragraph',
            text: 'Menariknya, operator seperti `+` tidak hanya bekerja untuk angka. Jika kamu menggunakannya pada dua buah *string*, Python akan menggabungkan kedua teks tersebut menjadi satu kalimat utuh.',
          },
          {
            type: 'code',
            language: 'python',
            code: `print("Halo " + "Coder!")
print("Skor kamu: " + "100")`,
            output: `Halo Coder!
Skor kamu: 100`,
          },
          {
            type: 'practice',
            id: 'py-l1-cp4',
            badge: 'Coba Mandiri · Poin 04',
            language: 'python',
            prompt:
              'Tantangan penutup sebelum membuka **Study Cases**! Buat **2 baris perintah `print`**: baris pertama menghitung operasi matematika angka secara langsung **tanpa tanda kutip** (`+`, `-`, `*`, atau `/`), dan baris kedua menggabungkan **dua buah *string*** menggunakan tanda `+`.',
            check: {
              minPrintCalls: 2,
              minOutputLines: 2,
              requireNumericMath: true,
              requireStringConcat: true,
            },
          },
        ],
        cases: [
          {
            id: 'py-l1-c1',
            folderName: 'make-your-own-program',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah tampilan teks bebas sesuai minatmu. Kamu bisa membuat profil karakter game, poster acara musik, daftar menu kafe, atau kartu identitas fiktif.',
            tasks: [
              'Gunakan minimal **5 perintah `print`** yang berbeda.',
              'Gabungkan minimal **2** *string* menggunakan tanda `+`, serta pakai tanda `*` pada *string* untuk membuat garis pembatas atau dekorasi teks.',
              'Masukkan minimal **3 jenis operator matematika** yang berbeda (`+`, `-`, `*`, atau `/`) untuk menghitung angka secara langsung di dalam `print`.',
            ],
          },
          {
            id: 'py-l1-c2',
            folderName: 'struk-kedai-kopi',
            title: 'Study Case 2: Struk Pesanan Kedai Kopi',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik kedai kopi dan ingin mencetak struk sederhana di layar komputer. Hari ini ada pelanggan yang membeli 3 gelas es kopi susu seharga Rp18.000 per gelas, dan 2 porsi roti bakar seharga Rp15.000 per porsi. Karena hari ini ada promo, total belanjanya dipotong Rp5.000."*',
            },
            scenario:
              'Nama kedai, nama menu, dan label keterangan adalah teks biasa (*string*), jadi kamu harus membungkusnya dengan tanda kutip. Sementara itu, perhitungan harga kopi, roti, total belanja, dan potongan promo adalah angka, sehingga kamu menuliskannya tanpa tanda kutip menggunakan operator `*`, `+`, dan `-`.',
            tasks: [
              'Cetak nama kedai kopi dan rincian setiap menu (3 es kopi susu @ Rp18.000 dan 2 roti bakar @ Rp15.000) dengan rapi menggunakan `print`.',
              'Hitung subtotal tiap menu, total sebelum promo, dan total akhir setelah potongan promo Rp5.000 memakai operator `*`, `+`, dan `-` tanpa tanda kutip.',
              'Tampilkan struk pesanan lengkap dari atas hingga total akhir yang harus dibayar pelanggan.',
            ],
          },
          {
            id: 'py-l1-c3',
            folderName: 'pengemasan-kue-toko-roti',
            title: 'Study Case 3: Pengemasan Kue di Toko Roti',
            duration: '20 mins',
            mode: 'Solo',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya baru saja memanggang 50 potong kue kering. Setiap kotak kemasan hanya bisa menampung 8 potong kue. Saya butuh program yang bisa langsung menampilkan berapa kotak penuh yang bisa saya jual, dan berapa potong sisa kue yang tidak muat ke dalam kotak."*',
            },
            scenario:
              'Jika kamu memakai pembagian biasa (`/`), hasilnya akan berupa angka desimal. Cari tahu secara mandiri cara kerja operator **Floor Division (`//`)** dan **Modulo (`%`)** di Python melalui dokumentasi seperti W3Schools atau Google.',
            tasks: [
              'Eksplorasi cara kerja operator **Floor Division (`//`)** dan **Modulo (`%`)** di Python melalui dokumentasi seperti W3Schools atau Google.',
              'Gunakan kedua operator baru tersebut di dalam perintah `print` untuk menampilkan jumlah kotak penuh dan jumlah sisa kue dari 50 kue berkapasitas 8 per kotak.',
              'Di akhir kode, tulis penjelasan singkat maksimal **2 kalimat** di dalam komentar (`#`) tentang perbedaan fungsi `//` dan `%` dengan bahasamu sendiri.',
            ],
          },
        ],
      },
      {
        id: 'py-l2',
        label: 'Lesson 2',
        topic: 'Variable, Input, Tipe Data & List',
        posterHeadline: ['VARIABLE,', 'INPUT, TIPE', 'DATA & LIST'],
        description: [
          'Pelajari cara menyimpan data di dalam variable, berinteraksi dengan pengguna lewat input, mengenal empat tipe data utama beserta type casting, serta mengelola sekumpulan data menggunakan List.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'Variable, Input, dan Tipe Data',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Pengenalan Variable',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **kotak penyimpanan yang ditempeli label nama**. Kamu bisa memasukkan barang ke dalamnya, lalu mengambilnya kembali kapan saja cukup dengan memanggil nama labelnya.',
          },
          {
            type: 'paragraph',
            text: 'Dalam pemrograman, kotak berlabel ini disebut **Variable**. Variable adalah tempat di dalam memori komputer yang digunakan untuk menyimpan data sementara agar bisa dipakai berulang kali di baris kode berikutnya.',
          },
          {
            type: 'paragraph',
            text: 'Untuk memasukkan nilai ke dalam variable, kita menggunakan tanda sama dengan `=`. Dalam dunia coding, proses ini disebut **Assignment** (penugasan nilai). Jadi, tanda `=` di Python bukan berarti "sama dengan" seperti di matematika, melainkan perintah untuk "simpan nilai di sebelah kanan ke dalam kotak di sebelah kiri".',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus pembuatan variable:
# nama_variable = nilai

nama = "Alex"
umur = 14`,
          },
          {
            type: 'paragraph',
            text: 'Setelah data tersimpan di dalam variable, kamu bisa menampilkannya lewat `print`, menggabungkannya dengan teks lain menggunakan tanda koma `,`, atau langsung menghitungnya dengan operator aritmetika.',
          },
          {
            type: 'code',
            language: 'python',
            code: `harga_kopi = 15000
jumlah = 3
total = harga_kopi * jumlah

print("Pembeli:", nama)
print("Total yang harus dibayar:", total)`,
            output: `Pembeli: Alex
Total yang harus dibayar: 45000`,
          },
          {
            type: 'paragraph',
            text: 'Variable bisa menyimpan hampir segala hal di dalam programmu, mulai dari skor game, nyawa karakter, nama pengguna, hingga hasil perhitungan yang rumit.',
          },
          {
            type: 'practice',
            id: 'py-l2-p1-cp1',
            language: 'python',
            prompt:
              'Buat minimal **2 buah variable** menggunakan tanda `=` (misalnya nama barang dan harganya, atau nama game dan skornya), lalu tampilkan isinya ke layar menggunakan perintah `print()`.',
            check: {
              minVariableAssignments: 2,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Pengenalan Input',
          },
          {
            type: 'paragraph',
            text: 'Selama ini, semua data di dalam kodemu masih ditulis secara manual. Bagaimana jika kamu ingin programmu berinteraksi dan bertanya langsung kepada pengguna?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan seorang **resepsionis** yang menyodorkan formulir kosong. Program akan berhenti sejenak, menunggu pengguna mengetikkan jawaban di keyboard, lalu menekan Enter.',
          },
          {
            type: 'paragraph',
            text: 'Secara teknis, Python menyediakan perintah `input()` untuk menangkap ketikan pengguna tersebut. Teks yang kamu tulis di dalam tanda kurung `input()` disebut **Prompt**, yaitu pesan atau pertanyaan yang muncul di layar agar pengguna tahu apa yang harus mereka ketik.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus pembuatan input:
# nama_variable = input("Teks prompt atau pertanyaan: ")`,
            hideOutput: true,
          },
          {
            type: 'paragraph',
            text: 'Ada beberapa variasi untuk menggunakan `input()` bersama `print()`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: Simpan ke Variable, lalu Tampilkan',
          },
          {
            type: 'code',
            language: 'python',
            code: `nama_player = input("Masukkan nama karaktermu: ")
print("Selamat datang di arena,", nama_player)`,
            output: `Masukkan nama karaktermu: Kairo
Selamat datang di arena, Kairo`,
          },
          {
            type: 'paragraph',
            text: 'Pada baris pertama, Python menampilkan teks *prompt* `"Masukkan nama karaktermu: "` dan menunggu ketikan pengguna. Begitu pengguna menekan Enter, teks yang diketik langsung disimpan ke dalam variable `nama_player`.',
          },
          {
            type: 'paragraph',
            text: 'Di baris kedua, `print()` menggabungkan teks biasa dengan isi variable `nama_player` menggunakan tanda koma `,` sebagai pemisah yang otomatis menambahkan spasi.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Menggabungkan Beberapa Input Sekaligus',
          },
          {
            type: 'code',
            language: 'python',
            code: `kota = input("Kamu berasal dari kota mana? ")
hobi = input("Apa hobi utamamu? ")
print("Kamu dari", kota, "dan sangat suka", hobi)`,
            output: `Kamu berasal dari kota mana? Bandung
Apa hobi utamamu? Menggambar
Kamu dari Bandung dan sangat suka Menggambar`,
          },
          {
            type: 'paragraph',
            text: 'Di sini, program menjalankan dua perintah `input()` secara berurutan. Baris kedua baru akan muncul setelah pengguna selesai menjawab baris pertama.',
          },
          {
            type: 'paragraph',
            text: 'Setelah kedua data tersimpan di masing-masing variable (`kota` dan `hobi`), baris ketiga merangkai semuanya menjadi satu kalimat utuh di dalam satu perintah `print()`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 3: Input Langsung di dalam Print',
          },
          {
            type: 'code',
            language: 'python',
            code: `print("Makanan favoritmu adalah:", input("Apa makanan favoritmu? "))`,
            output: `Apa makanan favoritmu? Ramen
Makanan favoritmu adalah: Ramen`,
          },
          {
            type: 'paragraph',
            text: 'Jika datanya hanya dipakai satu kali dan tidak perlu disimpan untuk baris berikutnya, kamu bisa menaruh `input()` langsung di dalam `print()`.',
          },
          {
            type: 'paragraph',
            text: 'Python akan mengerjakan bagian terdalam lebih dulu. Artinya, `input()` akan dijalankan untuk meminta jawaban pengguna. Setelah pengguna menekan Enter, jawabannya langsung menggantikan posisi `input()` tersebut dan dicetak bersama teks `"Makanan favoritmu adalah:"`.',
          },
          {
            type: 'practice',
            id: 'py-l2-p1-cp2',
            language: 'python',
            prompt:
              'Gunakan perintah **`input()`** untuk menanyakan nama atau hobi pengguna, lalu tampilkan hasilnya ke layar menggunakan **`print()`**. *(Setelah menekan Jalankan & Cek, ketik jawabanmu pada kolom input yang muncul di bawah terminal).*',
            check: {
              allowInput: true,
              minInputCalls: 1,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Pengenalan Tipe Data',
          },
          {
            type: 'paragraph',
            text: 'Pada Lesson 1, kamu sudah mengenal **String**, yaitu kumpulan karakter yang dibungkus tanda kutip. Di Python, setiap data memiliki jenisnya masing-masing agar komputer tahu cara mengolahnya. Jenis-jenis ini disebut **Tipe Data**.',
          },
          {
            type: 'paragraph',
            text: 'Ada 4 tipe data utama yang paling sering digunakan dalam pemrograman.',
          },
          {
            type: 'subheading',
            text: 'String (`str`)',
          },
          {
            type: 'paragraph',
            text: 'Digunakan untuk menyimpan teks atau karakter apa pun yang dibungkus tanda kutip.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nama_toko = "Kedai Senja"
alamat = "Jl. Merdeka 10"`,
          },
          {
            type: 'subheading',
            text: 'Integer (`int`)',
          },
          {
            type: 'paragraph',
            text: 'Digunakan untuk menyimpan bilangan bulat tanpa koma, baik positif maupun negatif.',
          },
          {
            type: 'code',
            language: 'python',
            code: `stok_barang = 25
suhu_kulkas = -5`,
          },
          {
            type: 'subheading',
            text: 'Float (`float`)',
          },
          {
            type: 'paragraph',
            text: 'Digunakan untuk menyimpan bilangan desimal atau pecahan yang menggunakan tanda titik.',
          },
          {
            type: 'code',
            language: 'python',
            code: `rating = 4.8
tinggi_badan = 172.5`,
          },
          {
            type: 'subheading',
            text: 'Boolean (`bool`)',
          },
          {
            type: 'paragraph',
            text: 'Hanya memiliki dua nilai mutlak, yaitu `True` (benar) atau `False` (salah). Biasanya dipakai untuk menandai status, misalnya apakah toko sedang buka atau apakah pemain masih hidup.',
          },
          {
            type: 'code',
            language: 'python',
            code: `sedang_buka = True
sedang_diskon = False`,
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa menampilkan keempat tipe data tersebut secara bersamaan menggunakan `print()`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `print(nama_toko, "| Stok:", stok_barang, "| Rating:", rating, "| Buka:", sedang_buka)`,
            output: `Kedai Senja | Stok: 25 | Rating: 4.8 | Buka: True`,
          },
          {
            type: 'paragraph',
            text: 'Satu hal penting yang perlu kamu ingat: hasil dari `input()` di Python selalu dianggap sebagai **String**, meskipun pengguna mengetikkan angka.',
          },
          {
            type: 'paragraph',
            text: 'Agar angka dari `input()` bisa dihitung dengan operator matematika, kita harus melakukan **Type Casting**. Type Casting adalah proses mengubah satu tipe data menjadi tipe data lain, misalnya membungkus `input()` dengan `int()` untuk bilangan bulat, atau `float()` untuk bilangan desimal.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Mengubah input menjadi Integer (bilangan bulat)
uang_jajan = int(input("Masukkan uang jajan hari ini: "))
sisa_uang = uang_jajan - 10000
print("Sisa uang setelah beli makan:", sisa_uang)

# Mengubah input menjadi Float (bilangan desimal)
berat_paket = float(input("Masukkan berat paket (kg): "))
biaya = berat_paket * 12000
print("Total biaya kirim:", biaya)`,
            output: `Masukkan uang jajan hari ini: 25000
Sisa uang setelah beli makan: 15000
Masukkan berat paket (kg): 1.5
Total biaya kirim: 18000.0`,
          },
          {
            type: 'practice',
            id: 'py-l2-p1-cp3',
            language: 'python',
            prompt:
              'Kode di bawah ini akan error saat dihitung karena hasil `input()` masih bertipe **String**. Bungkus `input(...)` menggunakan **Type Casting `int(...)`** agar uang kembaliannya berhasil dihitung dan ditampilkan!',
            starterCode: `uang_bayar = input("Masukkan uang bayar: ")
kembalian = uang_bayar - 15000
print("Kembalianmu:", kembalian)`,
            check: {
              allowInput: true,
              minInputCalls: 1,
              requireTypeCast: true,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk melatih variable, input, tipe data, dan type casting di halaman workspace.',
            caseIds: ['py-l2-p1-c1', 'py-l2-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Pengenalan List',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu List dan Kegunaannya?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu harus menyimpan banyak nama teman sekelasmu. Jika menggunakan variable biasa, kamu terpaksa membuat banyak variable terpisah yang membuat kode jadi berantakan.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Menggunakan variable biasa (kurang efisien)
teman1 = "Budi"
teman2 = "Sinta"
teman3 = "Raka"

# Menggunakan List (rapi dalam 1 variable)
daftar_teman = ["Budi", "Sinta", "Raka"]`,
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **rak loker bernomor** yang memanjang. Dalam satu rak, kamu bisa menyimpan banyak barang sekaligus secara berurutan.',
          },
          {
            type: 'paragraph',
            text: 'Dalam Python, rak loker ini disebut **List**. List adalah salah satu bentuk **Struktur Data**, yaitu cara khusus komputer mengatur dan menyimpan banyak data sekaligus di dalam satu variable agar rapi dan mudah diambil.',
          },
          {
            type: 'paragraph',
            text: 'Gunakan List kapan pun kamu memiliki sekumpulan data yang sejenis, seperti daftar belanja, isi tas karakter game (*inventory*), atau daftar nilai ujian.',
          },
          {
            type: 'practice',
            id: 'py-l2-p2-cp1',
            language: 'python',
            prompt:
              'Buatlah **1 variable List** menggunakan tanda kurung siku `[]` yang berisi minimal **3 item** bebas (misalnya daftar teman, game, atau jajanan), lalu cetak List tersebut menggunakan `print()`.',
            check: {
              requireListLiteralMinItems: 3,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Cara Membuat dan Menggunakan List',
          },
          {
            type: 'paragraph',
            text: 'Untuk membuat List, kamu cukup membungkus data-datamu dengan tanda kurung siku `[]` dan memisahkan setiap isinya dengan tanda koma `,`. Setiap data tunggal yang tersimpan di dalam List disebut **Element** atau **Item**.',
          },
          {
            type: 'paragraph',
            text: 'Setiap *element* di dalam List memiliki nomor alamat atau posisi urutan yang disebut **Index**. Hal terpenting yang wajib diingat di Python adalah **Index selalu dimulai dari angka 0**, bukan 1.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Visualisasi rak loker List:
# +----------+-----------+----------+
# | "Pedang" | "Perisai" | "Ramuan" |
# +----------+-----------+----------+
#   Index 0     Index 1    Index 2

inventory = ["Pedang", "Perisai", "Ramuan"]

print(inventory)
print("Senjata utama:", inventory[0])
print("Item cadangan:", inventory[2])`,
            output: `['Pedang', 'Perisai', 'Ramuan']
Senjata utama: Pedang
Item cadangan: Ramuan`,
          },
          {
            type: 'paragraph',
            text: 'Pada contoh di atas, `print(inventory)` akan mencetak seluruh isi rak loker lengkap dengan kurung sikunya. Sementara `inventory[0]` hanya mengambil satu *element* yang berada di posisi paling depan, yaitu `"Pedang"`.',
          },
          {
            type: 'paragraph',
            text: 'Kamu juga bisa mengganti isi loker tertentu secara langsung dengan memanggil nomor index-nya, lalu memberikan nilai baru.',
          },
          {
            type: 'code',
            language: 'python',
            code: `inventory[1] = "Zirah Baja"
print("Inventory terbaru:", inventory)`,
            output: `Inventory terbaru: ['Pedang', 'Zirah Baja', 'Ramuan']`,
          },
          {
            type: 'paragraph',
            text: 'Baris pertama menimpa isi index `1` yang tadinya `"Perisai"` menjadi `"Zirah Baja"`, sehingga saat dicetak ulang, isi List sudah berubah.',
          },
          {
            type: 'practice',
            id: 'py-l2-p2-cp2',
            language: 'python',
            prompt:
              'Gunakan List `menu_kafe` di bawah ini untuk melakukan 2 hal: pertama, tampilkan item `"Kopi Susu"` menggunakan **Index `0`**; kedua, ubah isi **Index `1`** (`"Teh Tarik"`) menjadi menu baru pilihanmu lalu cetak seluruh `menu_kafe` terbaru!',
            starterCode: `menu_kafe = ["Kopi Susu", "Teh Tarik", "Roti Bakar"]\n`,
            check: {
              requireIndexAccess: true,
              requireIndexAssignment: true,
              minPrintCalls: 2,
              minOutputLines: 2,
              mustIncludeOutput: ['Kopi Susu'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Kombinasi Penggunaan List',
          },
          {
            type: 'paragraph',
            text: 'List tidak hanya bisa diam dan dibaca. Kamu bisa memodifikasinya menggunakan **Method**. Method adalah perintah atau aksi bawaan yang menempel pada tipe data tertentu, dan selalu ditulis dengan tanda titik `.` di depannya.',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: Menambah Data Baru dengan Input dan `.append()`',
          },
          {
            type: 'paragraph',
            text: 'Salah satu method yang paling sering dipakai pada List adalah `.append()`. Method ini berfungsi untuk menambahkan satu *element* baru ke urutan paling belakang dari sebuah List.',
          },
          {
            type: 'code',
            language: 'python',
            code: `playlist = ["Lagu A", "Lagu B"]
lagu_baru = input("Tambahkan judul lagu baru: ")
playlist.append(lagu_baru)

print("Daftar playlist sekarang:", playlist)
print("Lagu paling baru:", playlist[2])`,
            output: `Tambahkan judul lagu baru: Lagu C
Daftar playlist sekarang: ['Lagu A', 'Lagu B', 'Lagu C']
Lagu paling baru: Lagu C`,
          },
          {
            type: 'paragraph',
            text: 'Di sini, `playlist` awalnya hanya memiliki 2 *element* (index `0` dan `1`). Setelah pengguna mengetikkan judul lagu ke dalam variable `lagu_baru`, perintah `playlist.append(lagu_baru)` memasukkannya ke posisi paling belakang, yaitu index `2`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Menghitung Isi List dengan Operator Matematika',
          },
          {
            type: 'paragraph',
            text: 'Jika List berisi angka (`int` atau `float`), kamu bisa langsung mengambil *element*-nya menggunakan index lalu mengoperasikannya dengan operator matematika.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nilai_ujian = [80, 90, 85]
rata_rata = (nilai_ujian[0] + nilai_ujian[1] + nilai_ujian[2]) / 3

print("Nilai rata-rata:", rata_rata)`,
            output: `Nilai rata-rata: 85.0`,
          },
          {
            type: 'paragraph',
            text: 'Pada baris kedua, Python mengambil masing-masing angka dari index `0`, `1`, dan `2`, menjumlahkannya di dalam tanda kurung, lalu membaginya dengan `3` untuk mendapatkan nilai rata-rata.',
          },
          {
            type: 'practice',
            id: 'py-l2-p2-cp3',
            language: 'python',
            prompt:
              'Minta **1 nama barang baru** dari pengguna menggunakan `input()`, masukkan ke urutan paling belakang List `inventory` menggunakan method **`.append()`**, lalu tampilkan seluruh isi `inventory` terbaru dengan `print()`!',
            starterCode: `inventory = ["Pedang", "Perisai"]\n`,
            check: {
              allowInput: true,
              minInputCalls: 1,
              requireMethodCall: 'append',
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk melatih pembuatan List, akses Index, dan method .append() di halaman workspace.',
            caseIds: ['py-l2-p2-c1', 'py-l2-p2-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l2-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-input-program',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program interaktif dengan tema bebas sesuai minatmu. Kamu bisa membuat formulir pendaftaran guild game, kalkulator patungan nongkrong, atau generator biodata karakter.',
            tasks: [
              'Pastikan programmu menggunakan minimal **3 perintah `input()`** untuk menerima data dari pengguna, serta menyimpan data tersebut ke dalam variable yang rapi.',
              'Gunakan keempat tipe data (`str`, `int`, `float`, dan `bool`) di dalam kodemu.',
              'Lakukan minimal **2 operasi matematika** dari data yang ada, lalu tampilkan seluruh hasilnya dengan `print`.',
            ],
          },
          {
            id: 'py-l2-p1-c2',
            partLabel: 'Part 1',
            folderName: 'kasir-warung-sederhana',
            title: 'Study Case 2: Kasir Warung Sederhana',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya punya warung kecil dan butuh program kasir yang bisa diinput langsung oleh penjaga warung. Penjaga warung harus bisa mengetikkan nama pembeli, harga barang, jumlah barang yang dibeli, serta jumlah uang yang diberikan pembeli. Program harus langsung menampilkan total harga dan uang kembaliannya."*',
            },
            scenario:
              'Ubah setiap data yang perlu diketik penjaga warung menjadi perintah `input()`, lalu simpan ke dalam variable masing-masing. Karena harga, jumlah, dan uang bayar akan dihitung, lakukan **Type Casting** menjadi tipe data `int`.',
            tasks: [
              'Ubah setiap data yang perlu diketik penjaga warung (nama pembeli, harga barang, jumlah barang, dan uang bayar) menjadi perintah `input()`, lalu simpan ke dalam variable masing-masing.',
              'Lakukan **Type Casting** menjadi tipe data `int` pada harga barang, jumlah barang, dan jumlah uang yang diberikan pembeli.',
              'Gunakan operator `*` untuk menghitung total belanja dan operator `-` untuk menghitung uang kembalian, lalu cetak hasilnya dalam format struk singkat menggunakan `print`.',
            ],
          },
          {
            id: 'py-l2-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-list-program',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program bertema bebas yang memanfaatkan List untuk mengelola sekumpulan data. Kamu bisa membuat sistem *inventory* karakter RPG, daftar menu kafe, atau daftar target tabungan bulanan.',
            tasks: [
              'Buat minimal **1 List** yang sudah berisi **3 *element* awal**.',
              'Setelah itu, gunakan `input()` dan method `.append()` agar pengguna bisa menambahkan **1 data baru** ke dalam List tersebut.',
              'Ubah salah satu data lama menggunakan nomor **Index**-nya, lalu tampilkan keseluruhan isi List beserta salah satu item spesifiknya menggunakan `print`.',
            ],
          },
          {
            id: 'py-l2-p2-c2',
            partLabel: 'Part 2',
            folderName: 'sistem-antrean-klinik',
            title: 'Study Case 2: Sistem Antrean Klinik',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya admin di sebuah klinik. Saat ini sudah ada 3 pasien di daftar antrean, yaitu Budi, Sinta, dan Raka. Saya butuh program yang bisa menampilkan nama pasien urutan pertama yang harus segera dipanggil, lalu mengizinkan saya mengetikkan 1 nama pasien baru yang barusan datang untuk masuk ke antrean paling belakang."*',
            },
            scenario:
              'Simpan ketiga nama pasien awal ke dalam sebuah List. Tampilkan nama pasien urutan pertama menggunakan **Index `0`** agar admin tahu siapa yang harus masuk ruangan.',
            tasks: [
              'Simpan ketiga nama pasien awal (`"Budi"`, `"Sinta"`, dan `"Raka"`) ke dalam sebuah List.',
              'Tampilkan nama pasien urutan pertama menggunakan **Index `0`** agar admin tahu siapa yang harus segera dipanggil.',
              'Gunakan `input()` untuk menerima nama pasien baru, masukkan ke dalam List menggunakan method `.append()`, lalu cetak seluruh daftar antrean terbaru ke layar.',
            ],
          },
        ],
      },
      {
        id: 'py-l3',
        label: 'Lesson 3',
        topic: 'Data Structure, Managing List & Dictionary',
        posterHeadline: ['DATA', 'STRUCTURE,', 'LIST & DICT'],
        description: [
          'Pelajari peran Data Structure di Python, perbandingan penggunaan List dan Dictionary, cara memodifikasi serta mengurutkan isi List, hingga mengelola pasangan Key dan Value di dalam Dictionary.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'Pengenalan Data Structure',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Kenapa Kita Butuh Data Structure?',
          },
          {
            type: 'paragraph',
            text: 'Saat programmu masih kecil, menyimpan data di dalam variable biasa terasa mudah. Namun, bayangkan jika kamu membuat aplikasi toko online yang memiliki 500 nama produk, atau game yang memiliki 100 daftar skor pemain.',
          },
          {
            type: 'paragraph',
            text: 'Membuat variable satu per satu jelas tidak mungkin dilakukan. Kode akan menjadi sangat panjang, sulit dicari, dan hampir mustahil untuk diperbarui.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Tanpa Data Structure (repot jika datanya ratusan)
produk1 = "Sepatu"
produk2 = "Jaket"
produk3 = "Topi"
print(produk1, produk2, produk3)

# Dengan Data Structure (rapi dalam 1 wadah)
daftar_produk = ["Sepatu", "Jaket", "Topi"]
print(daftar_produk)`,
            output: `Sepatu Jaket Topi
['Sepatu', 'Jaket', 'Topi']`,
          },
          {
            type: 'paragraph',
            text: 'Di sinilah **Data Structure** (Struktur Data) berperan. Data Structure adalah cara khusus untuk mengatur, mengelompokkan, dan menyimpan banyak data sekaligus di dalam satu tempat agar komputer bisa mengolahnya dengan cepat dan rapi.',
          },
          {
            type: 'practice',
            id: 'py-l3-p1-cp1',
            language: 'python',
            prompt:
              'Tiga barang di bawah ini masih disimpan di variable terpisah satu per satu. Rapikan ketiganya ke dalam **1 variable List** menggunakan kurung siku `[]`, lalu tampilkan List barumu ke layar dengan `print()`!',
            starterCode: `produk1 = "Mouse"\nproduk2 = "Keyboard"\nproduk3 = "Headset"\n`,
            check: {
              requireListLiteralMinItems: 3,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Contoh Dasar: List dan Dictionary',
          },
          {
            type: 'paragraph',
            text: 'Di Python, ada dua Data Structure yang paling sering digunakan oleh programmer, yaitu **List** dan **Dictionary**.',
          },
          {
            type: 'paragraph',
            text: '**List** digunakan saat kamu hanya butuh menyimpan daftar data secara berurutan menggunakan kurung siku `[]`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Contoh List: menyimpan daftar nama buah secara berurutan
daftar_buah = ["Apel", "Mangga", "Jeruk"]
print(daftar_buah)`,
            output: `['Apel', 'Mangga', 'Jeruk']`,
          },
          {
            type: 'paragraph',
            text: '**Dictionary** digunakan saat kamu butuh menyimpan data yang memiliki label atau keterangan khusus menggunakan kurung kurawal `{}`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Contoh Dictionary: menyimpan data satu buah beserta harganya
harga_buah = {
  "Apel": 15000,
  "Mangga": 20000
}
print(harga_buah)`,
            output: `{'Apel': 15000, 'Mangga': 20000}`,
          },
          {
            type: 'practice',
            id: 'py-l3-p1-cp2',
            language: 'python',
            prompt:
              'Buatlah **1 buah List** menggunakan `[]` (minimal 2 item) dan **1 buah Dictionary** menggunakan `{}` (minimal 2 pasang data dengan tanda `:`), lalu tampilkan keduanya menggunakan `print()`!',
            check: {
              requireListLiteralMinItems: 2,
              requireDictLiteralMinPairs: 2,
              minPrintCalls: 1,
              mustIncludeOutput: ['[', '{'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Mana yang Lebih Baik untuk Digunakan?',
          },
          {
            type: 'paragraph',
            text: 'Jadi, apakah kita harus selalu menggunakan salah satu dari konsep Data Structure yang ada? Jika iya, mana yang lebih baik antara List dan Dictionary?',
          },
          {
            type: 'paragraph',
            text: 'Jawabannya adalah tidak ada yang lebih baik secara mutlak. Semuanya tergantung pada bentuk data yang sedang kamu tangani.',
          },
          {
            type: 'paragraph',
            text: 'Jika kamu hanya ingin menyimpan kumpulan data yang sejenis dan mementingkan urutan, seperti daftar antrean atau daftar nama siswa, gunakan **List**.',
          },
          {
            type: 'paragraph',
            text: 'Namun, jika setiap data memiliki pasangan label dan nilai yang spesifik, seperti biodata pengguna atau daftar harga barang, maka **Dictionary** adalah pilihan yang jauh lebih tepat.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Cocok pakai List: hanya butuh urutan antrean
antrean = ["Budi", "Sinta", "Raka"]
print("Antrean pertama:", antrean[0])

# Cocok pakai Dictionary: butuh label yang jelas untuk tiap data
biodata = {
  "nama": "Budi",
  "umur": 15,
  "kota": "Balikpapan"
}
print("Kota asal:", biodata["kota"])`,
            output: `Antrean pertama: Budi
Kota asal: Balikpapan`,
          },
          {
            type: 'practice',
            id: 'py-l3-p1-cp3',
            language: 'python',
            prompt:
              'Gunakan kedua struktur data di bawah ini sesuai keunggulannya: tampilkan nama antrean kedua (`"Sinta"`) dari List `antrean` menggunakan **Index**, lalu tampilkan kota asal dari Dictionary `biodata` menggunakan **Key `"kota"`** lewat `print()`!',
            starterCode: `antrean = ["Budi", "Sinta", "Raka"]\nbiodata = {\n  "nama": "Sinta",\n  "umur": 15,\n  "kota": "Balikpapan"\n}\n`,
            check: {
              requireIndexAccess: true,
              requireDictKeyAccess: true,
              minPrintCalls: 1,
              mustIncludeOutput: ['Sinta', 'Balikpapan'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk mempraktikkan pemilihan dan penggunaan List serta Dictionary di halaman workspace.',
            caseIds: ['py-l3-p1-c1', 'py-l3-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Managing Item di dalam List',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Membuat dan Memodifikasi List',
          },
          {
            type: 'paragraph',
            text: 'Di dunia nyata, isi sebuah daftar jarang sekali diam di tempat. Daftar belanja bisa bertambah, salah ketik perlu diubah, dan barang yang batal dibeli harus dihapus.',
          },
          {
            type: 'paragraph',
            text: 'Mari kita mulai dengan membuat satu List awal.',
          },
          {
            type: 'code',
            language: 'python',
            code: `tas = ["Buku", "Pulpen", "Botol"]
print(tas)`,
            output: `['Buku', 'Pulpen', 'Botol']`,
          },
          {
            type: 'subheading',
            text: 'Menambah Item di Akhir dengan `.append()`',
          },
          {
            type: 'paragraph',
            text: 'Method `.append()` digunakan untuk memasukkan satu item baru ke urutan paling belakang.',
          },
          {
            type: 'code',
            language: 'python',
            code: `tas.append("Kunci")
print(tas)`,
            output: `['Buku', 'Pulpen', 'Botol', 'Kunci']`,
          },
          {
            type: 'subheading',
            text: 'Menyisipkan Item di Posisi Tertentu dengan `.insert()`',
          },
          {
            type: 'paragraph',
            text: 'Jika kamu ingin memasukkan item di posisi tertentu, gunakan `.insert(index, item)`. Item yang sudah ada di posisi tersebut akan otomatis bergeser ke kanan.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Menyisipkan "Dompet" di index 1
tas.insert(1, "Dompet")
print(tas)`,
            output: `['Buku', 'Dompet', 'Pulpen', 'Botol', 'Kunci']`,
          },
          {
            type: 'subheading',
            text: 'Mengubah Data yang Sudah Ada',
          },
          {
            type: 'paragraph',
            text: 'Untuk mengganti isi item tertentu, cukup panggil nomor **Index**-nya lalu berikan nilai baru dengan tanda `=`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Mengubah index 0 ("Buku") menjadi "Laptop"
tas[0] = "Laptop"
print(tas)`,
            output: `['Laptop', 'Dompet', 'Pulpen', 'Botol', 'Kunci']`,
          },
          {
            type: 'subheading',
            text: 'Menghapus Item dengan `.remove()`',
          },
          {
            type: 'paragraph',
            text: 'Method `.remove()` digunakan untuk menghapus item tertentu berdasarkan nama nilainya.',
          },
          {
            type: 'code',
            language: 'python',
            code: `tas.remove("Pulpen")
print(tas)`,
            output: `['Laptop', 'Dompet', 'Botol', 'Kunci']`,
          },
          {
            type: 'subheading',
            divider: true,
            text: 'Kenapa Kita Harus Tahu Cara Mengelola List?',
          },
          {
            type: 'paragraph',
            text: 'Kenapa kita tidak langsung saja mengetik ulang isi List secara manual dari awal?',
          },
          {
            type: 'paragraph',
            text: 'Karena saat aplikasi sudah berjalan dan dipakai oleh pengguna, programmer tidak bisa lagi ikut campur mengedit kode. Pengguna harus bisa menambah barang ke keranjang belanja, mengganti pesanan, atau menghapus item sendiri.',
          },
          {
            type: 'paragraph',
            text: 'Dengan menguasai `.append()`, `.insert()`, ubah index, dan `.remove()`, programmu menjadi hidup dan mampu merespons perubahan data secara otomatis.',
          },
          {
            type: 'practice',
            id: 'py-l3-p2-cp1',
            language: 'python',
            prompt:
              'Kelola isi List `keranjang` di bawah ini: tambahkan 1 barang baru menggunakan **`.append()`** atau **`.insert()`**, hapus `"Pensil"` menggunakan **`.remove()`**, lalu tampilkan isi `keranjang` terbaru dengan `print()`!',
            starterCode: `keranjang = ["Buku", "Pensil", "Penghapus"]\n`,
            check: {
              requireAnyMethodCall: ['append', 'insert'],
              requireMethodCall: 'remove',
              minPrintCalls: 1,
              mustIncludeOutput: ['['],
              mustExcludeLastLine: ['Pensil'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Sorting dan Grouping Data',
          },
          {
            type: 'paragraph',
            text: 'Ketika data di dalam List semakin banyak, kita sering kali perlu merapikannya agar mudah dibaca.',
          },
          {
            type: 'subheading',
            text: 'Sorting (Mengurutkan Data)',
          },
          {
            type: 'paragraph',
            text: '**Sorting** adalah proses mengurutkan isi List, baik dari kecil ke besar untuk angka, maupun dari A ke Z untuk teks. Di Python, kamu cukup menggunakan method `.sort()`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `skor = [45, 90, 15, 75]
skor.sort()
print("Skor terurut:", skor)`,
            output: `Skor terurut: [15, 45, 75, 90]`,
          },
          {
            type: 'subheading',
            text: 'Grouping (Mengelompokkan Data)',
          },
          {
            type: 'paragraph',
            text: '**Grouping** adalah cara mengelompokkan beberapa List kecil ke dalam satu List besar. Dalam istilah pemrograman, List yang berada di dalam List lain disebut **Nested List**.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Mengelompokkan menu berdasarkan kategori makanan dan minuman
makanan = ["Nasi Goreng", "Mie Ayam"]
minuman = ["Es Teh", "Kopi"]

menu_kafe = [makanan, minuman]
print("Semua menu:", menu_kafe)
print("Grup minuman:", menu_kafe[1])`,
            output: `Semua menu: [['Nasi Goreng', 'Mie Ayam'], ['Es Teh', 'Kopi']]
Grup minuman: ['Es Teh', 'Kopi']`,
          },
          {
            type: 'paragraph',
            text: 'Pada contoh di atas, `menu_kafe[1]` mengambil seluruh grup List `minuman` sekaligus karena posisinya berada di index 1.',
          },
          {
            type: 'subheading',
            divider: true,
            text: 'Kenapa Kita Harus Tahu Sorting dan Grouping?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan membuka daftar kontak di HP yang namanya acak-acakan, atau melihat papan skor game (*leaderboard*) yang angkanya tidak berurutan. Pasti sangat membingungkan.',
          },
          {
            type: 'paragraph',
            text: 'Sorting membuat data jauh lebih mudah dicari oleh manusia. Sementara Grouping membantu kita memisahkan data berdasarkan kategorinya, seperti memisahkan folder senjata dan folder baju di dalam *inventory* game.',
          },
          {
            type: 'practice',
            id: 'py-l3-p2-cp2',
            language: 'python',
            prompt:
              'Urutkan angka di dalam List `skor_turnamen` dari nilai terkecil ke terbesar menggunakan method **`.sort()`**, lalu cetak hasilnya ke layar dengan `print()`!',
            starterCode: `skor_turnamen = [70, 95, 40, 85]\n`,
            check: {
              requireMethodCall: 'sort',
              minPrintCalls: 1,
              mustIncludeOutput: ['[40, 70, 85, 95]'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk melatih modifikasi List dengan .append(), .insert(), .remove(), serta pengurutan .sort() di halaman workspace.',
            caseIds: ['py-l3-p2-c1', 'py-l3-p2-c2'],
          },
          {
            type: 'part',
            label: 'Part 3',
            title: 'Pengenalan Dictionary',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu Dictionary?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **kamus bahasa** atau **buku kontak di HP**. Saat kamu ingin mencari nomor telepon "Budi", kamu tidak perlu menghafal bahwa Budi ada di urutan ke-47. Kamu cukup mencari label namanya, lalu langsung menemukan nomornya.',
          },
          {
            type: 'paragraph',
            text: 'Dalam Python, konsep ini disebut **Dictionary**. Dictionary adalah struktur data yang menyimpan informasi secara berpasangan dalam format **Key** dan **Value**.',
          },
          {
            type: 'paragraph',
            text: '**Key** adalah label atau kata kuncinya (harus unik, tidak boleh kembar). Sedangkan **Value** adalah isi atau nilai yang tersimpan di balik label tersebut.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Visualisasi buku kontak dalam bentuk Dictionary:
#   Key (Label)  :  Value (Isi)
kontak = {
  "Budi": "0812-3456-7890",
  "Sinta": "0852-9876-5432"
}

# Cukup panggil Key-nya, tidak perlu hafal nomor urutan
print("Nomor Budi:", kontak["Budi"])`,
            output: `Nomor Budi: 0812-3456-7890`,
          },
          {
            type: 'practice',
            id: 'py-l3-p3-cp1',
            language: 'python',
            prompt:
              'Buatlah **1 buah Dictionary** menggunakan kurung kurawal `{}` yang memiliki minimal **2 pasangan Key dan Value** bebas (misalnya daftar kontak teman atau harga menu), lalu panggil salah satu **Key**-nya di dalam `print()`!',
            check: {
              requireDictLiteralMinPairs: 2,
              requireDictKeyAccess: true,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Struktur Dictionary vs. List',
          },
          {
            type: 'paragraph',
            text: 'Perbedaan paling mendasar antara List dan Dictionary ada pada cara kita memanggil datanya.',
          },
          {
            type: 'paragraph',
            text: 'Di dalam **List**, data dipanggil menggunakan nomor urutan (**Index**) seperti `0`, `1`, `2`. Cara ini bagus untuk daftar sederhana, tapi membingungkan jika datanya punya banyak keterangan berbeda.',
          },
          {
            type: 'paragraph',
            text: 'Di dalam **Dictionary**, data dipanggil menggunakan label (**Key**) seperti `"nama"` atau `"level"`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Struktur Dictionary:
# nama_dict = { "key1": value1, "key2": value2 }

karakter = {
  "nama": "Kairo",
  "level": 10,
  "hp": 100
}`,
          },
          {
            type: 'practice',
            id: 'py-l3-p3-cp2',
            language: 'python',
            prompt:
              'Ubah data barang pada komentar di bawah menjadi sebuah **Dictionary** yang rapi dengan **3 Key** yang jelas (misalnya `"nama"`, `"harga"`, dan `"stok"`), lalu tampilkan Dictionary tersebut dengan `print()`!',
            starterCode: `# Data di bawah masih tanpa label:\n# ["Mechanical Keyboard", 450000, 12]\n`,
            check: {
              requireDictLiteralMinPairs: 3,
              minPrintCalls: 1,
              mustIncludeOutput: ['{'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Cara Menggunakan Dictionary',
          },
          {
            type: 'subheading',
            text: 'Membuat dan Mengakses Data',
          },
          {
            type: 'paragraph',
            text: 'Untuk mengambil satu nilai dari Dictionary, tuliskan nama Dictionary diikuti tanda kurung siku `[]` yang berisi nama **Key**-nya.',
          },
          {
            type: 'code',
            language: 'python',
            code: `karakter = {
  "nama": "Kairo",
  "level": 10,
  "hp": 100
}

print("Nama karakter:", karakter["nama"])
print("Level saat ini:", karakter["level"])`,
            output: `Nama karakter: Kairo
Level saat ini: 10`,
          },
          {
            type: 'subheading',
            text: 'Menambah Data Baru',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa langsung menambahkan pasangan *Key* dan *Value* baru kapan saja cukup dengan menuliskan nama *Key* baru di dalam kurung siku `[]`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `karakter["senjata"] = "Pedang Kayu"
print(karakter)`,
            output: `{'nama': 'Kairo', 'level': 10, 'hp': 100, 'senjata': 'Pedang Kayu'}`,
          },
          {
            type: 'subheading',
            text: 'Mengubah Data yang Sudah Ada',
          },
          {
            type: 'paragraph',
            text: 'Caranya sama persis dengan menambah data. Jika *Key* yang kamu tulis sudah ada sebelumnya, Python akan otomatis menimpa *Value* lamanya dengan yang baru.',
          },
          {
            type: 'code',
            language: 'python',
            code: `karakter["level"] = 11
print("Level naik menjadi:", karakter["level"])`,
            output: `Level naik menjadi: 11`,
          },
          {
            type: 'subheading',
            text: 'Menghapus Data dengan `.pop()`',
          },
          {
            type: 'paragraph',
            text: 'Untuk menghapus satu pasangan data dari Dictionary, gunakan method `.pop()` dan masukkan nama *Key* yang ingin dibuang.',
          },
          {
            type: 'code',
            language: 'python',
            code: `karakter.pop("hp")
print(karakter)`,
            output: `{'nama': 'Kairo', 'level': 11, 'senjata': 'Pedang Kayu'}`,
          },
          {
            type: 'subheading',
            divider: true,
            text: 'Kenapa Kita Harus Tahu Tentang Dictionary?',
          },
          {
            type: 'paragraph',
            text: 'Hampir semua data di aplikasi modern berbentuk objek yang punya banyak keterangan. Contohnya profil akun Instagram (username, followers, bio) atau data barang di e-commerce (nama produk, harga, stok).',
          },
          {
            type: 'paragraph',
            text: 'Jika data profil seperti itu dipaksa masuk ke List, kamu akan kesulitan mengingat apakah index `1` itu umur, skor, atau jumlah followers.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Jika dipaksa pakai List (membingungkan saat dibaca)
akun_list = ["rvn_dev", 1250, True]
print("Angka apa ini?", akun_list[1])

# Jika pakai Dictionary (langsung jelas maknanya)
akun_dict = {
  "username": "rvn_dev",
  "followers": 1250,
  "verified": True
}
print("Jumlah followers:", akun_dict["followers"])`,
            output: `Angka apa ini? 1250
Jumlah followers: 1250`,
          },
          {
            type: 'paragraph',
            text: 'Dengan Dictionary, kode menjadi jauh lebih mudah dibaca manusia karena setiap data punya label (*Key*) yang jelas.',
          },
          {
            type: 'practice',
            id: 'py-l3-p3-cp3',
            language: 'python',
            prompt:
              'Modifikasi Dictionary `karakter` di bawah ini: tambahkan Key baru atau ubah salah satu nilai Key menggunakan `karakter["..."] = ...`, hapus Key `"hp"` menggunakan **`.pop("hp")`**, lalu tampilkan isi `karakter` terbaru dengan `print()`!',
            starterCode: `karakter = {\n  "nama": "Kairo",\n  "level": 10,\n  "hp": 100\n}\n`,
            check: {
              requireDictKeyAssignment: true,
              requireMethodCall: 'pop',
              minPrintCalls: 1,
              mustIncludeOutput: ['{'],
              mustExcludeLastLine: ["'hp'"],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 3',
            description:
              'Buka salah satu study case Part 3 untuk melatih pembuatan, penambahan, pembaruan, dan penghapusan Key-Value pada Dictionary di halaman workspace.',
            caseIds: ['py-l3-p3-c1', 'py-l3-p3-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l3-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-data-structure',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Pilih satu tema yang kamu suka, misalnya daftar karakter game favorit, daftar menu kafe, atau koleksi buku.',
            tasks: [
              'Buatlah **1 List** untuk menyimpan minimal **3 nama item** secara berurutan.',
              'Buatlah **1 Dictionary** untuk menyimpan detail dari salah satu item tersebut (minimal **2 pasang data**).',
              'Tampilkan keduanya menggunakan `print()` agar kamu bisa melihat langsung perbedaan tampilan antara List dan Dictionary.',
            ],
          },
          {
            id: 'py-l3-p1-c2',
            partLabel: 'Part 1',
            folderName: 'koleksi-toko-musik',
            title: 'Study Case 2: Catatan Koleksi Toko Musik',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya punya toko piringan hitam kecil. Saya ingin menyimpan daftar 3 genre musik yang paling laris di toko saya, yaitu Rock, Jazz, dan Pop. Selain itu, saya juga ingin mencatat detail satu album terbaru: judulnya \'Midnight\', artisnya \'The Echo\', dan harganya 250000."*',
            },
            scenario:
              'Pikirkan mana data yang cocok masuk ke List dan mana yang cocok masuk ke Dictionary. Daftar genre hanya berupa urutan teks biasa, jadi gunakan **List**. Sementara detail album memiliki label yang jelas (judul, artis, harga), jadi gunakan **Dictionary**.',
            tasks: [
              'Simpan daftar 3 genre musik yang paling laris (`"Rock"`, `"Jazz"`, dan `"Pop"`) ke dalam sebuah **List**.',
              'Simpan detail satu album terbaru (judul `"Midnight"`, artis `"The Echo"`, dan harga `250000`) ke dalam sebuah **Dictionary** dengan label Key yang jelas.',
              'Buat kedua struktur data tersebut dan cetak hasilnya ke layar menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l3-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-list-manager',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program pengelola daftar dengan tema bebas, misalnya daftar lagu favorit, daftar tugas harian, atau daftar pemain tim olahraga.',
            tasks: [
              'Mulai dengan **1 List** berisi **3 item awal**.',
              'Lakukan keempat aksi ini secara berurutan: tambahkan 1 item di akhir (`.append()`), sisipkan 1 item di posisi awal (`.insert()`), ubah 1 item lama, dan hapus 1 item (`.remove()`).',
              'Terakhir, urutkan List tersebut menggunakan `.sort()` dan tampilkan hasil akhirnya dengan `print()`.',
            ],
          },
          {
            id: 'py-l3-p2-c2',
            partLabel: 'Part 2',
            folderName: 'pengelola-pesanan-kafe',
            title: 'Study Case 2: Pengelola Pesanan Kafe',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya kasir kafe. Saat ini ada pesanan di layar: [\'Kopi\', \'Teh\', \'Roti\']. Tiba-tiba pelanggan menambah \'Kue\' di urutan terakhir, lalu ada pesanan VIP \'Matcha\' yang harus diselipkan di urutan paling depan (index 0). Setelah itu, pelanggan membatalkan \'Teh\'. Tolong rapikan daftar pesanannya sesuai abjad agar dapur mudah membacanya."*',
            },
            scenario:
              'Buat List awal sesuai pesanan yang ada. Gunakan `.append()` untuk memasukkan `"Kue"`, lalu `.insert(0, "Matcha")` untuk menyelipkan pesanan VIP.',
            tasks: [
              'Buat List awal berisi daftar pesanan `["Kopi", "Teh", "Roti"]`.',
              'Gunakan `.append()` untuk memasukkan `"Kue"`, lalu `.insert(0, "Matcha")` untuk menyelipkan pesanan VIP di urutan paling depan.',
              'Gunakan `.remove()` untuk menghapus `"Teh"`, lalu akhiri dengan `.sort()` dan tampilkan daftar pesanan finalnya ke layar.',
            ],
          },
          {
            id: 'py-l3-p3-c1',
            partLabel: 'Part 3',
            folderName: 'make-your-own-dictionary',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah Dictionary untuk mendeskripsikan satu objek sesuai minatmu, misalnya profil karakter game, spesifikasi gadget impian, atau biodata hewan peliharaan.',
            tasks: [
              'Masukkan minimal **3 pasang *Key* dan *Value* awal**, lalu tampilkan salah satu nilainya menggunakan `print()`.',
              'Lakukan 3 perubahan pada Dictionary tersebut: tambahkan **1 *Key* baru**, ubah nilai dari **1 *Key* yang sudah ada**, dan hapus **1 *Key*** menggunakan `.pop()`.',
              'Cetak isi Dictionary terakhirnya ke layar menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l3-p3-c2',
            partLabel: 'Part 3',
            folderName: 'kartu-stok-toko-buku',
            title: 'Study Case 2: Kartu Stok Barang Toko Buku',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya butuh program untuk mencatat detail satu buku di gudang. Awalnya buku tersebut punya judul \'Laskar Pelangi\', stok 15, dan harga 85000. Hari ini ada tambahan informasi baru, yaitu rak \'A2\'. Selain itu, ada 5 buku yang terjual sehingga stoknya sekarang berubah menjadi 10. Karena sedang ada revisi harga, hapus dulu data \'harga\' dari catatan tersebut."*',
            },
            scenario:
              'Buat Dictionary awal berisi `judul`, `stok`, dan `harga`. Tambahkan key baru `rak` dengan nilai `"A2"`, ubah `stok` menjadi `10`, lalu hapus `harga` menggunakan `.pop()`.',
            tasks: [
              'Buat Dictionary awal berisi `judul` (`"Laskar Pelangi"`), `stok` (`15`), dan `harga` (`85000`).',
              'Tambahkan key baru `"rak"` dengan nilai `"A2"`, lalu ubah nilai `"stok"` menjadi `10`.',
              'Hapus key `"harga"` menggunakan `.pop()`, kemudian tampilkan seluruh isi Dictionary terbaru ke layar menggunakan `print()`.',
            ],
          },
        ],
      },
      {
        id: 'py-l4',
        label: 'Lesson 4',
        topic: 'Loops di Python',
        posterHeadline: ['LOOPS:', 'FOR &', 'WHILE'],
        description: [
          'Pelajari cara menjalankan kode secara berulang menggunakan For Loop dan While Loop, aturan wajib indentasi di Python, serta cara menghindari Infinite Loop.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'Pengenalan Loops',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Kenapa Kita Butuh Loop?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu diminta mencetak kalimat `"Saya siap belajar Python"` sebanyak 50 kali di layar. Jika ditulis manual, kamu harus mengetik `print()` sebanyak 50 baris.',
          },
          {
            type: 'paragraph',
            text: 'Cara seperti itu sangat membuang waktu dan membuat kode menjadi sangat panjang. Jika ada satu huruf yang salah ketik, kamu harus memperbaikinya di 50 tempat.',
          },
          {
            type: 'paragraph',
            text: 'Di sinilah **Loop** (Perulangan) bekerja. Loop adalah cara komputer menjalankan satu blok kode yang sama secara berulang-ulang secara otomatis. Setiap satu kali putaran perulangan disebut **Iteration** (Iterasi).',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Tanpa Loop (melelahkan jika harus mencetak 100 kali)
print("Halo Coder!")
print("Halo Coder!")
print("Halo Coder!")

# Dengan Loop (cukup 2 baris untuk mengulang berapa kali pun)
for i in range(3):
  print("Halo Coder!")`,
            output: `Halo Coder!
Halo Coder!
Halo Coder!`,
          },
          {
            type: 'paragraph',
            text: 'Dengan menggunakan Loop, kodemu menjadi jauh lebih singkat, rapi, dan mudah diperbaiki.',
          },
          {
            type: 'practice',
            id: 'py-l4-p1-cp1',
            language: 'python',
            prompt:
              'Empat baris `print()` di bawah ini masih ditulis berulang secara manual. Ganti keempat baris tersebut menjadi **1 buah `for` loop** menggunakan `range(4)` yang mencetak kalimatnya 4 kali secara otomatis!',
            starterCode: `print("Siap belajar Loop!")\nprint("Siap belajar Loop!")\nprint("Siap belajar Loop!")\nprint("Siap belajar Loop!")`,
            check: {
              requireForLoop: true,
              requireRangeCall: true,
              minPrintCalls: 1,
              maxPrintCalls: 1,
              minOutputLines: 4,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Dua Jenis Loop: For Loop dan While Loop',
          },
          {
            type: 'paragraph',
            text: 'Di Python, ada dua jenis Loop utama yang akan kita pelajari, yaitu **For Loop** dan **While Loop**. Keduanya sama-sama mengulang kode, tetapi cara kerjanya berbeda.',
          },
          {
            type: 'paragraph',
            text: '**For Loop** digunakan ketika kamu **sudah tahu pasti** berapa kali kode harus diulang. Contohnya, mengulang tepat 5 kali, atau membaca setiap item di dalam sebuah List yang jumlahnya sudah jelas.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Contoh For Loop: kita tahu pasti ingin mengulang 3 kali
for angka in range(3):
  print("Putaran ke:", angka)`,
            output: `Putaran ke: 0
Putaran ke: 1
Putaran ke: 2`,
          },
          {
            type: 'paragraph',
            text: '**While Loop** digunakan ketika kamu **belum tahu pasti** berapa kali kode akan diulang. Perulangan akan terus berjalan selama sebuah syarat atau **Condition** (Kondisi) masih bernilai benar (`True`).',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **toko yang sedang buka**. Selama papan tanda di pintu bertuliskan `"BUKA"`, kasir akan terus melayani pelanggan yang datang, tidak peduli apakah pelanggannya 5 orang atau 50 orang. Begitu papan tanda diubah menjadi `"TUTUP"`, kasir langsung berhenti bekerja.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Contoh While Loop: analogi toko buka dan tutup
toko_buka = True

while toko_buka == True:
  print("Selamat datang! Silakan berbelanja.")
  toko_buka = False

print("Maaf, toko sudah tutup.")`,
            output: `Selamat datang! Silakan berbelanja.
Maaf, toko sudah tutup.`,
          },
          {
            type: 'practice',
            id: 'py-l4-p1-cp2',
            language: 'python',
            prompt:
              'Kode `while` di bawah ini belum mengubah kondisi `mesin_aktif`, sehingga jika dijalankan akan berulang terus tanpa henti! Tambahkan perintah untuk mengubah `mesin_aktif` menjadi **`False`** di dalam blok `while` agar mesin berhenti dengan aman.',
            starterCode: `mesin_aktif = True\n\nwhile mesin_aktif == True:\n  print("Mesin sedang bekerja...")\n\nprint("Mesin dimatikan.")`,
            check: {
              requireWhileLoop: true,
              minPrintCalls: 2,
              minOutputLines: 2,
              mustIncludeOutput: ['Mesin sedang bekerja...', 'Mesin dimatikan.'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk mempraktikkan pembuatan perulangan dasar di halaman workspace.',
            caseIds: ['py-l4-p1-c1', 'py-l4-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Pembuatan dan Penggunaan For Loop',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Membedah Sintaks For Loop',
          },
          {
            type: 'paragraph',
            text: 'Mari kita bedah bagian-bagian penting saat menulis `for` loop di Python.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus dasar For Loop:
# for nama_counter in range(jumlah_ulang):
#   kode yang ingin diulang

for i in range(4):
  print("Nomor:", i)`,
            output: `Nomor: 0
Nomor: 1
Nomor: 2
Nomor: 3`,
          },
          {
            type: 'paragraph',
            text: 'Kata kunci `for` memberi tahu Python bahwa kita akan memulai perulangan.',
          },
          {
            type: 'paragraph',
            text: 'Huruf `i` disebut **Counter Variable** (Variable Penghitung). Variable ini otomatis menyimpan angka urutan putaran saat ini. Kamu bebas menamainya apa saja, seperti `angka`, `item`, atau `hitung`.',
          },
          {
            type: 'paragraph',
            text: 'Kata kunci `in range(4)` artinya Python akan membuat rentang angka sebanyak 4 kali, yang selalu dimulai dari `0` sampai `3` (berhenti sebelum angka 4). Tanda titik dua `:` di akhir baris wajib ditulis sebagai penanda awal blok kode yang akan diulang.',
          },
          {
            type: 'practice',
            id: 'py-l4-p2-cp1',
            language: 'python',
            prompt:
              'Buatlah sebuah **`for` loop** menggunakan `range(5)` dan cetak nilai **Counter Variable**-nya di setiap putaran menggunakan `print()` (sehingga layar menampilkan angka `0` sampai `4`).',
            check: {
              requireForLoop: true,
              requireRangeCall: true,
              minPrintCalls: 1,
              maxPrintCalls: 1,
              minOutputLines: 5,
              mustIncludeOutput: ['0', '4'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Eksplorasi Penggunaan For Loop',
          },
          {
            type: 'paragraph',
            text: 'For Loop bisa dikombinasikan dengan semua materi yang sudah kamu pelajari sebelumnya.',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: Menggunakan Input di dalam Loop',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa menaruh `input()` di dalam loop agar program bertanya berulang kali tanpa harus menulis banyak variable.',
          },
          {
            type: 'code',
            language: 'python',
            code: `for i in range(3):
  nama = input("Masukkan nama tamu: ")
  print("Halo,", nama)`,
            output: `Masukkan nama tamu: Budi
Halo, Budi
Masukkan nama tamu: Sinta
Halo, Sinta
Masukkan nama tamu: Raka
Halo, Raka`,
          },
          {
            type: 'paragraph',
            text: 'Di sini, Python menjalankan `input()` dan `print()` sebanyak 3 kali secara berurutan. Setiap putaran baru, isi variable `nama` langsung diperbarui dengan ketikan pengguna yang terbaru.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Kombinasi dengan Variable dan Counter Variable',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa menggabungkan *counter variable* dengan variable lain untuk membuat perhitungan total secara bertahap.',
          },
          {
            type: 'code',
            language: 'python',
            code: `total_tabungan = 0

for hari in range(1, 4):
  total_tabungan = total_tabungan + 5000
  print("Hari ke-", hari, "Total tabungan:", total_tabungan)`,
            output: `Hari ke- 1 Total tabungan: 5000
Hari ke- 2 Total tabungan: 10000
Hari ke- 3 Total tabungan: 15000`,
          },
          {
            type: 'paragraph',
            text: 'Penggunaan `range(1, 4)` membuat hitungan dimulai dari angka `1` dan berhenti sebelum `4` (yaitu `1, 2, 3`). Di setiap putaran, variable `total_tabungan` ditambah `5000` lalu dicetak bersama *counter variable* `hari`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 3: Loop pada List',
          },
          {
            type: 'paragraph',
            text: 'Kamu tidak selalu harus memakai `range()`. For Loop bisa langsung membaca isi sebuah List satu per satu dari depan sampai belakang.',
          },
          {
            type: 'code',
            language: 'python',
            code: `inventory = ["Pedang", "Perisai", "Ramuan"]

for item in inventory:
  print("Kamu membawa:", item)`,
            output: `Kamu membawa: Pedang
Kamu membawa: Perisai
Kamu membawa: Ramuan`,
          },
          {
            type: 'paragraph',
            text: 'Pada contoh ini, variable `item` akan otomatis mengambil setiap *element* di dalam `inventory` secara bergantian hingga isi List habis.',
          },
          {
            type: 'subheading',
            text: 'Variasi 4: Loop pada Dictionary',
          },
          {
            type: 'paragraph',
            text: 'For Loop juga bisa dipakai untuk membaca seluruh isi Dictionary menggunakan method `.items()` agar kita mendapatkan pasangan **Key** dan **Value**-nya sekaligus.',
          },
          {
            type: 'code',
            language: 'python',
            code: `harga_menu = {
  "Kopi": 15000,
  "Teh": 10000,
  "Roti": 12000
}

for menu, harga in harga_menu.items():
  print(menu, "harganya Rp", harga)`,
            output: `Kopi harganya Rp 15000
Teh harganya Rp 10000
Roti harganya Rp 12000`,
          },
          {
            type: 'paragraph',
            text: 'Di setiap putaran, variable `menu` akan mengambil *Key*-nya, dan variable `harga` akan mengambil *Value*-nya.',
          },
          {
            type: 'practice',
            id: 'py-l4-p2-cp2',
            language: 'python',
            prompt:
              'Gunakan **`for` loop** untuk membaca setiap item di dalam List `daftar_menu` di bawah ini satu per satu, lalu tampilkan ke layar menggunakan `print()`!',
            starterCode: `daftar_menu = ["Nasi Goreng", "Mie Ayam", "Es Teh"]\n`,
            check: {
              requireForLoop: true,
              minPrintCalls: 1,
              maxPrintCalls: 1,
              minOutputLines: 3,
              mustIncludeOutput: ['Nasi Goreng', 'Mie Ayam', 'Es Teh'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Mini Literacy: Indentasi di Python',
          },
          {
            type: 'paragraph',
            text: 'Pernahkah kamu memperhatikan bahwa kode di dalam `for` selalu ditulis agak menjorok ke kanan? Jarak spasi di awal baris ini disebut **Indentation** (Indentasi).',
          },
          {
            type: 'paragraph',
            text: 'Di Python, indentasi bukan sekadar hiasan agar kode terlihat rapi. Indentasi adalah aturan wajib untuk memberi tahu komputer baris kode mana saja yang termasuk di dalam Loop, dan baris mana yang berada di luar Loop. Biasanya kita menggunakan 2 atau 4 spasi (atau 1 kali tombol `Tab`).',
          },
          {
            type: 'subheading',
            text: 'Contoh 1: Kode Tanpa Indentasi (Error)',
          },
          {
            type: 'code',
            language: 'python',
            code: `# SALAH: Tidak ada spasi di depan print
for i in range(3):
print("Halo")`,
            output: `IndentationError: expected an indented block`,
          },
          {
            type: 'paragraph',
            text: 'Karena `print("Halo")` sejajar dengan `for`, Python bingung dan langsung memunculkan pesan `IndentationError`.',
          },
          {
            type: 'subheading',
            text: 'Contoh 2: Kode dengan Indentasi yang Benar',
          },
          {
            type: 'code',
            language: 'python',
            code: `# BENAR: Baris di dalam loop menjorok ke kanan
for i in range(3):
  print("Di dalam loop")

print("Di luar loop, hanya dicetak sekali")`,
            output: `Di dalam loop
Di dalam loop
Di dalam loop
Di luar loop, hanya dicetak sekali`,
          },
          {
            type: 'paragraph',
            text: 'Baris pertama yang menjorok ke kanan akan diulang sebanyak 3 kali. Begitu indentasi kembali rata kiri, Python tahu bahwa perulangan sudah selesai dan baris terakhir hanya dijalankan satu kali.',
          },
          {
            type: 'practice',
            id: 'py-l4-p2-cp3',
            language: 'python',
            prompt:
              'Kode di bawah ini masih terkena `IndentationError`! Berikan **indentasi (spasi di awal baris)** hanya pada baris `print` pertama agar diulang 3 kali di dalam loop, dan biarkan `print("Selesai pemanasan!")` tetap rata kiri di luar loop agar hanya dicetak **1 kali** di akhir.',
            starterCode: `for i in range(3):\nprint("Pemanasan putaran ke-", i)\nprint("Selesai pemanasan!")`,
            check: {
              requireForLoop: true,
              minPrintCalls: 2,
              minOutputLines: 4,
              maxOutputLines: 4,
              maxOutputLinesFeedback:
                'Pastikan `print("Selesai pemanasan!")` tetap rata kiri (tanpa spasi di depannya) agar berada di luar loop dan hanya dicetak 1 kali!',
              mustIncludeOutput: [
                'Pemanasan putaran ke-',
                'Selesai pemanasan!',
              ],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk melatih penggunaan For Loop pada List maupun Dictionary beserta aturan indentasi di halaman workspace.',
            caseIds: ['py-l4-p2-c1', 'py-l4-p2-c2'],
          },
          {
            type: 'part',
            label: 'Part 3',
            title: 'Pembuatan dan Penggunaan While Loop',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Membedah Konsep While Loop',
          },
          {
            type: 'paragraph',
            text: 'Berbeda dengan `for` yang mengulang berdasarkan jumlah, `while` bekerja berdasarkan **Condition** (Syarat). Selama syarat tersebut masih bernilai benar (`True`), kode di dalamnya akan terus berjalan.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus dasar While Loop:
# while kondisi:
#   kode yang ingin diulang
#   perubahan kondisi (agar loop bisa berhenti)

nyawa = 3

while nyawa > 0:
  print("Karakter masih bermain. Sisa nyawa:", nyawa)
  nyawa = nyawa - 1

print("Game Over!")`,
            output: `Karakter masih bermain. Sisa nyawa: 3
Karakter masih bermain. Sisa nyawa: 2
Karakter masih bermain. Sisa nyawa: 1
Game Over!`,
          },
          {
            type: 'paragraph',
            text: 'Pada contoh di atas, syaratnya adalah `nyawa > 0`. Di setiap putaran, kita mengurangi `nyawa` sebanyak `1`. Begitu `nyawa` menyentuh `0`, syarat menjadi salah (`False`), sehingga perulangan langsung berhenti dan mencetak `"Game Over!"`.',
          },
          {
            type: 'paragraph',
            text: 'Hati-hati, jika kamu lupa mengubah nilai `nyawa` di dalam loop, syaratnya akan selalu benar selamanya. Kondisi perulangan yang tidak pernah berhenti ini disebut **Infinite Loop**.',
          },
          {
            type: 'practice',
            id: 'py-l4-p3-cp1',
            language: 'python',
            prompt:
              'Buatlah sebuah **`while` loop** dengan syarat `energi > 0` yang mencetak nilai `energi` lalu mengurangi `energi` sebanyak `1` di setiap putaran (`energi = energi - 1`) agar tidak terjadi Infinite Loop!',
            starterCode: `energi = 3\n`,
            check: {
              requireWhileLoop: true,
              minPrintCalls: 1,
              minOutputLines: 3,
              mustIncludeOutput: ['3', '2', '1'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kapan dan Kenapa Kita Memakai While Loop?',
          },
          {
            type: 'paragraph',
            text: 'Kita menggunakan `while` saat jumlah perulangannya bergantung pada aksi pengguna atau kejadian yang tidak bisa ditebak sebelumnya.',
          },
          {
            type: 'paragraph',
            text: 'Contohnya saat membuat sistem login yang terus meminta password sampai benar, atau game yang terus berjalan sampai pemain memilih menu `"keluar"`.',
          },
          {
            type: 'practice',
            id: 'py-l4-p3-cp2',
            language: 'python',
            prompt:
              'Buat simulasi menu game sederhana! Gunakan **`while menu != "keluar":`** untuk terus meminta `input()` ke dalam variable `menu`, lalu cetak pesan penutup di luar loop setelah pengguna mengetik `keluar`. *(Saat terminal meminta input, coba ketik menu bebas dulu, lalu ketik `keluar` untuk berhenti).*',
            starterCode: `menu = ""\n`,
            check: {
              allowInput: true,
              requireWhileLoop: true,
              minInputCalls: 1,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Eksplorasi Penggunaan While Loop',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: While Loop dengan Input Pengguna',
          },
          {
            type: 'paragraph',
            text: 'Di sini, program akan terus bertanya sampai pengguna mengetikkan kata kunci tertentu untuk berhenti.',
          },
          {
            type: 'code',
            language: 'python',
            code: `status_toko = "buka"

while status_toko == "buka":
  print("Melayani pelanggan baru...")
  status_toko = input("Apakah toko masih buka? (ketik 'buka' atau 'tutup'): ")

print("Toko resmi ditutup. Terima kasih!")`,
            output: `Melayani pelanggan baru...
Apakah toko masih buka? (ketik 'buka' atau 'tutup'): buka
Melayani pelanggan baru...
Apakah toko masih buka? (ketik 'buka' atau 'tutup'): tutup
Toko resmi ditutup. Terima kasih!`,
          },
          {
            type: 'paragraph',
            text: 'Selama pengguna mengetik `"buka"`, loop akan terus mengulang. Begitu pengguna mengetik `"tutup"`, kondisi `status_toko == "buka"` menjadi salah dan program berhenti.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Mengumpulkan Data ke dalam List dengan While',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa mengombinasikan `while`, `input()`, dan `.append()` untuk mengisi List tanpa membatasi berapa banyak data yang dimasukkan pengguna.',
          },
          {
            type: 'code',
            language: 'python',
            code: `daftar_belanja = []
barang = ""

while barang != "selesai":
  barang = input("Masukkan nama barang (ketik 'selesai' untuk berhenti): ")
  daftar_belanja.append(barang)

print("Isi catatan belanjamu:", daftar_belanja)`,
            output: `Masukkan nama barang (ketik 'selesai' untuk berhenti): Susu
Masukkan nama barang (ketik 'selesai' untuk berhenti): Roti
Masukkan nama barang (ketik 'selesai' untuk berhenti): selesai
Isi catatan belanjamu: ['Susu', 'Roti', 'selesai']`,
          },
          {
            type: 'paragraph',
            text: 'Tanda `!=` artinya "tidak sama dengan". Jadi, selama isi variable `barang` bukan `"selesai"`, program akan terus meminta input dan memasukkannya ke dalam List `daftar_belanja`.',
          },
          {
            type: 'practice',
            id: 'py-l4-p3-cp3',
            language: 'python',
            prompt:
              'Kombinasikan **`while`**, **`input()`**, dan **`.append()`**! Selama `item != "selesai"`, minta nama barang dari pengguna lalu tambahkan ke dalam List `tas_petualang`. Setelah loop berhenti, tampilkan isi `tas_petualang` dengan `print()`. *(Ketik 1–2 barang di terminal, lalu ketik `selesai`).*',
            starterCode: `tas_petualang = []\nitem = ""\n`,
            check: {
              allowInput: true,
              requireWhileLoop: true,
              minInputCalls: 1,
              requireMethodCall: 'append',
              minPrintCalls: 1,
              mustIncludeOutput: ['['],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 3',
            description:
              'Buka salah satu study case Part 3 untuk membangun program interaktif menggunakan While Loop di halaman workspace.',
            caseIds: ['py-l4-p3-c1', 'py-l4-p3-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l4-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-for-loop',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program perulangan sederhana dengan tema bebas sesuai minatmu, misalnya mencetak yel-yel tim, hitungan pemanasan olahraga, atau pesan selamat datang di game.',
            tasks: [
              'Pilih satu pesan bertema bebas sesuai minatmu (misalnya yel-yel tim, hitungan pemanasan olahraga, atau pesan selamat datang di game).',
              'Gunakan **For Loop** dasar dengan `range(5)` untuk mencetak pesanmu sebanyak **5 kali** secara otomatis tanpa menulis 5 baris `print()`.',
            ],
          },
          {
            id: 'py-l4-p1-c2',
            partLabel: 'Part 1',
            folderName: 'pengumuman-stasiun-kereta',
            title: 'Study Case 2: Pengumuman Stasiun Kereta',
            duration: '15 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya petugas stasiun kereta. Setiap kali kereta akan berangkat, layar pengumuman harus menampilkan pesan \'Kereta segera berangkat!\' sebanyak 4 kali berturut-turut agar semua penumpang sempat membacanya."*',
            },
            scenario:
              'Gunakan **For Loop** dengan `range(4)` untuk mencetak pesan pengumuman tersebut ke layar terminal secara otomatis.',
            tasks: [
              'Buat perulangan **For Loop** menggunakan `range(4)`.',
              'Cetak pesan `"Kereta segera berangkat!"` di dalam blok loop agar tampil sebanyak 4 kali berturut-turut secara otomatis.',
            ],
          },
          {
            id: 'py-l4-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-list-loop',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program bertema bebas yang memanfaatkan **For Loop**. Kamu bisa membuat daftar putar lagu, daftar belanjaan, atau daftar skor pemain.',
            tasks: [
              'Siapkan minimal **1 List** yang berisi **4 item** sesuai tema pilihanmu.',
              'Gunakan `for` loop untuk mencetak seluruh isi List tersebut satu per satu dengan rapi.',
              'Tambahkan **1 baris `print()` di luar loop** (tanpa indentasi) sebagai kalimat penutup program.',
            ],
          },
          {
            id: 'py-l4-p2-c2',
            partLabel: 'Part 2',
            folderName: 'papan-menu-kedai-kopi',
            title: 'Study Case 2: Papan Menu Kedai Kopi',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik kedai kopi. Saya punya Dictionary berisi 3 menu beserta harganya: Kopi seharga 18000, Matcha seharga 22000, dan Cokelat seharga 20000. Saya ingin program yang otomatis mencetak daftar menu tersebut ke layar satu per satu agar pelanggan bisa langsung melihat nama minuman dan harganya."*',
            },
            scenario:
              'Simpan ketiga menu tersebut ke dalam sebuah Dictionary. Gunakan **For Loop** dengan `.items()` untuk menampilkan setiap nama minuman dan harganya secara otomatis ke layar terminal.',
            tasks: [
              'Simpan ketiga menu (`"Kopi": 18000`, `"Matcha": 22000`, dan `"Cokelat": 20000`) ke dalam sebuah **Dictionary**.',
              'Gunakan **For Loop** bersama method `.items()` untuk mengambil pasangan nama minuman dan harganya di setiap putaran.',
              'Tampilkan setiap nama minuman beserta harganya secara otomatis ke layar terminal menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l4-p3-c1',
            partLabel: 'Part 3',
            folderName: 'make-your-own-while-loop',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program interaktif bertema bebas menggunakan **While Loop**. Kamu bisa membuat simulasi energi karakter game yang terus berkurang saat berlatih, atau program tanya-jawab yang baru berhenti saat pengguna mengetik `"stop"`.',
            tasks: [
              'Rancang sebuah perulangan **While Loop** dengan syarat (*Condition*) yang jelas.',
              'Pastikan di dalam blok loop terdapat **perubahan kondisi** (baik lewat pengurangan angka maupun lewat `input()`) agar programmu tidak terkena **Infinite Loop**.',
              'Tambahkan pesan penutup menggunakan `print()` di luar loop saat perulangan selesai.',
            ],
          },
          {
            id: 'py-l4-p3-c2',
            partLabel: 'Part 3',
            folderName: 'pintu-keamanan-markas-rahasia',
            title: 'Study Case 2: Pintu Keamanan Markas Rahasia',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya butuh program kunci pintu digital. Password rahasianya adalah \'python123\'. Selama pengguna mengetikkan password yang salah, program harus terus meminta mereka memasukkan password lagi. Begitu password yang diketik benar, perulangan berhenti dan layar menampilkan \'Akses Diterima!\'."*',
            },
            scenario:
              'Buat sebuah variable `password = ""`. Gunakan **While Loop** dengan kondisi `while password != "python123":` untuk terus meminta input dari pengguna, lalu tampilkan `"Akses Diterima!"` di luar loop.',
            tasks: [
              'Buat sebuah variable awal `password = ""`.',
              'Gunakan **While Loop** dengan kondisi `while password != "python123":` untuk terus meminta password dari pengguna menggunakan `input()`.',
              'Di luar loop (tanpa indentasi), cetak pesan `"Akses Diterima!"` yang hanya akan muncul setelah pengguna mengetikkan password yang benar.',
            ],
          },
        ],
      },
      {
        id: 'py-l5',
        label: 'Lesson 5',
        topic: 'Conditional dan Conditional Loops',
        posterHeadline: ['CONDITIONAL', 'IF / ELIF', '& LOOPS'],
        description: [
          'Pelajari cara memberi kemampuan mengambil keputusan pada program Python menggunakan if, elif, dan else, operator perbandingan serta logika, sifat Case Sensitive, hingga menggabungkan percabangan di dalam loop.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'Pengenalan Konsep Conditional',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu Conditional?',
          },
          {
            type: 'paragraph',
            text: 'Selama ini, semua kode yang kamu tulis berjalan lurus dari atas ke bawah. Komputer mengeksekusi baris pertama, lalu baris kedua, lalu baris ketiga tanpa pernah berpikir atau memilih.',
          },
          {
            type: 'paragraph',
            text: 'Di dunia nyata, hidup tidak berjalan lurus seperti itu. Setiap hari kita mengambil keputusan berdasarkan situasi. Jika hari hujan, kita membawa payung. Jika tidak hujan, kita langsung berangkat.',
          },
          {
            type: 'paragraph',
            text: 'Dalam pemrograman, kemampuan komputer untuk mengambil keputusan berdasarkan syarat tertentu disebut **Conditional** (Percabangan).',
          },
          {
            type: 'code',
            language: 'python',
            code: `cuaca = "hujan"

if cuaca == "hujan":
  print("Bawa payung sebelum keluar rumah.")`,
            output: `Bawa payung sebelum keluar rumah.`,
          },
          {
            type: 'practice',
            id: 'py-l5-p1-cp1',
            language: 'python',
            prompt:
              'Gunakan perintah **`if`** dan tanda sama dengan ganda **`==`** untuk mengecek apakah `baterai == 100`. Jika terpenuhi, tampilkan pesan bebas (misalnya `"Baterai sudah penuh!"`) menggunakan `print()`!',
            starterCode: `baterai = 100\n`,
            check: {
              requireIfStatement: true,
              requireComparisonOp: true,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kenapa Conditional Adalah Fondasi yang Penting?',
          },
          {
            type: 'paragraph',
            text: 'Tanpa conditional, sebuah program hanyalah mesin cetak yang kaku dan tidak pintar. Program tidak akan bisa merespons pilihan atau situasi pengguna yang berbeda-beda.',
          },
          {
            type: 'paragraph',
            text: 'Hampir semua fitur modern yang kamu pakai setiap hari dibangun di atas fondasi ini. Sistem login mengecek apakah password benar atau salah. Game mengecek apakah nyawa karakter sudah habis atau belum. Aplikasi belanja mengecek apakah saldo cukup untuk membayar.',
          },
          {
            type: 'subheading',
            text: 'Perbandingan Situasi: Sistem Pembayaran',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu sedang membuat fitur pembayaran di aplikasi belanja. Harga barang adalah `50000`, sedangkan saldo pengguna saat ini hanya `20000`.',
          },
          {
            type: 'paragraph',
            text: '**Tanpa Conditional (Kaku dan Berbahaya)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `saldo = 20000
harga_barang = 50000

# Program langsung memproses tanpa mengecek saldo
print("Pembayaran berhasil! Barang segera dikirim.")`,
            output: `Pembayaran berhasil! Barang segera dikirim.`,
          },
          {
            type: 'paragraph',
            text: 'Karena tidak ada pengecekan, program tetap meloloskan transaksi meskipun uang pengguna tidak cukup. Di dunia nyata, hal ini bisa membuat toko mengalami kerugian.',
          },
          {
            type: 'paragraph',
            text: '**Dengan Conditional (Pintar dan Aman)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `saldo = 20000
harga_barang = 50000

# Program mengecek dulu apakah saldo mencukupi
if saldo >= harga_barang:
  print("Pembayaran berhasil! Barang segera dikirim.")
else:
  print("Pembayaran gagal. Saldo kamu tidak cukup.")`,
            output: `Pembayaran gagal. Saldo kamu tidak cukup.`,
          },
          {
            type: 'paragraph',
            text: 'Dengan conditional, program mampu menilai situasi terlebih dahulu sebelum bertindak. Kamu mulai memberikan "otak" pada programmu agar bisa berpikir dan bereaksi secara mandiri.',
          },
          {
            type: 'practice',
            id: 'py-l5-p1-cp2',
            language: 'python',
            prompt:
              'Kode toko item game di bawah ini masih kaku karena langsung berhasil padahal `koin` belum cukup! Amankan menggunakan **`if koin >= harga_pedang:`** dan tambahkan cabang **`else:`** untuk mencetak pesan gagal saat koin kurang.',
            starterCode: `koin = 150\nharga_pedang = 300\n\nprint("Pedang berhasil dibeli!")`,
            check: {
              requireIfStatement: true,
              requireElseBranch: true,
              requireComparisonOp: true,
              minPrintCalls: 2,
              minOutputLines: 1,
              mustExcludeLastLine: ['Pedang berhasil dibeli!'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk mempraktikkan pengecekan kondisi dasar menggunakan perintah if di halaman workspace.',
            caseIds: ['py-l5-p1-c1', 'py-l5-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Operator Conditional',
          },
          {
            type: 'paragraph',
            text: 'Sebelum membuat keputusan, komputer harus bisa membandingkan data terlebih dahulu. Hasil dari setiap perbandingan ini selalu berupa tipe data **Boolean**, yaitu `True` (Benar) atau `False` (Salah).',
          },
          {
            type: 'paragraph',
            text: 'Untuk melakukannya, Python menyediakan dua kelompok operator: **Comparison Operator** dan **Logical Operator**.',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Comparison Operator (Operator Perbandingan)',
          },
          {
            type: 'paragraph',
            text: '**Comparison Operator** digunakan untuk membandingkan dua nilai. Berikut adalah 6 simbol yang wajib kamu kenali beserta contohnya.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# 1. Sama dengan (==)
print(10 == 10)

# 2. Tidak sama dengan (!=)
print(10 != 5)

# 3. Lebih besar dari (>)
print(8 > 12)

# 4. Lebih kecil dari (<)
print(8 < 12)

# 5. Lebih besar atau sama dengan (>=)
print(75 >= 75)

# 6. Lebih kecil atau sama dengan (<=)
print(50 <= 40)`,
            output: `True
True
False
True
True
False`,
          },
          {
            type: 'paragraph',
            text: 'Perhatikan perbedaan antara `=` dan `==`. Tanda satu sama dengan (`=`) dipakai untuk menyimpan data ke variable, sedangkan dua sama dengan (`==`) dipakai untuk membandingkan apakah dua nilai itu sama persis.',
          },
          {
            type: 'practice',
            id: 'py-l5-p2-cp1',
            language: 'python',
            prompt:
              'Gunakan minimal **2 Comparison Operator** (`==`, `!=`, `>`, `<`, `>=`, atau `<=`) di dalam **2 perintah `print()`** sehingga salah satunya menghasilkan `True` dan satunya menghasilkan `False`!',
            check: {
              requireComparisonOp: true,
              minPrintCalls: 2,
              minOutputLines: 2,
              mustIncludeOutput: ['True', 'False'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Logical Operator (Operator Logika)',
          },
          {
            type: 'paragraph',
            text: 'Banyak pemula bingung dengan tugas **Logical Operator**. Padahal, tugasnya sangat sederhana: menggabungkan dua atau lebih syarat sekaligus, atau membalikkan sebuah hasil.',
          },
          {
            type: 'paragraph',
            text: 'Ada tiga kata kunci utama: `and`, `or`, dan `not`.',
          },
          {
            type: 'subheading',
            text: 'Operator `and` (Dan)',
          },
          {
            type: 'paragraph',
            text: 'Operator `and` bersifat sangat ketat. Hasilnya hanya akan menjadi `True` jika **semua** syarat bernilai benar. Jika ada satu saja yang salah, hasilnya langsung `False`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `punya_kunci = True
pintu_terbuka = False

print(punya_kunci and pintu_terbuka)`,
            output: `False`,
          },
          {
            type: 'subheading',
            text: 'Operator `or` (Atau)',
          },
          {
            type: 'paragraph',
            text: 'Operator `or` bersifat lebih longgar. Hasilnya akan menjadi `True` asalkan **minimal satu** syarat bernilai benar. Hasilnya hanya menjadi `False` jika semua syarat salah.',
          },
          {
            type: 'code',
            language: 'python',
            code: `bawa_uang_tunai = False
bawa_kartu = True

print(bawa_uang_tunai or bawa_kartu)`,
            output: `True`,
          },
          {
            type: 'subheading',
            text: 'Operator `not` (Bukan)',
          },
          {
            type: 'paragraph',
            text: 'Operator `not` bertugas membalikkan fakta. Jika awalnya `True`, ia ubah menjadi `False`. Jika awalnya `False`, ia ubah menjadi `True`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `sedang_hujan = False

print(not sedang_hujan)`,
            output: `True`,
          },
          {
            type: 'practice',
            id: 'py-l5-p2-cp2',
            language: 'python',
            prompt:
              'Gunakan operator perbandingan `>=` bersama **Logical Operator `and`** di dalam `print()` untuk mengecek apakah `nilai_ujian >= 80` **dan** `kehadiran >= 90` sekaligus!',
            starterCode: `nilai_ujian = 88\nkehadiran = 92\n`,
            check: {
              requireComparisonOp: true,
              requireLogicalOp: true,
              minPrintCalls: 1,
              mustIncludeOutput: ['True'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk menguji penggabungan Comparison Operator dan Logical Operator di halaman workspace.',
            caseIds: ['py-l5-p2-c1', 'py-l5-p2-c2'],
          },
          {
            type: 'part',
            label: 'Part 3',
            title: 'Base Conditional (if, elif, else)',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Mengenal if, elif, dan else',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu sedang berdiri di depan **mesin penjual minuman otomatis (vending machine)**.',
          },
          {
            type: 'paragraph',
            text: '**`if`** adalah pilihan pertama yang dicek oleh mesin. Jika kamu menekan tombol A, mesin mengeluarkan Kopi.',
          },
          {
            type: 'paragraph',
            text: '**`elif`** (singkatan dari *else if*) adalah pilihan alternatif jika syarat sebelumnya tidak terpenuhi. Jika bukan A, mesin mengecek apakah kamu menekan tombol B untuk Teh, atau tombol C untuk Air Mineral. Kamu bisa membuat `elif` sebanyak yang dibutuhkan.',
          },
          {
            type: 'paragraph',
            text: '**`else`** adalah jalur cadangan terakhir. Jika semua syarat `if` dan `elif` di atasnya salah, maka kode di dalam `else` yang akan dijalankan. Bagian `else` tidak memerlukan syarat apa pun.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nilai = 82

if nilai >= 90:
  print("Grade: A")
elif nilai >= 75:
  print("Grade: B")
else:
  print("Grade: C")`,
            output: `Grade: B`,
          },
          {
            type: 'paragraph',
            text: 'Python selalu mengecek dari atas ke bawah. Begitu satu syarat terpenuhi (`nilai >= 75`), Python langsung menjalankan perintahnya dan mengabaikan sisa pilihan di bawahnya.',
          },
          {
            type: 'practice',
            id: 'py-l5-p3-cp1',
            language: 'python',
            prompt:
              'Buatlah struktur percabangan lengkap **`if`**, **`elif`**, dan **`else`** untuk menilai variable `skor` di bawah ini (misalnya `>= 90` cetak `"Rank S"`, `>= 75` cetak `"Rank A"`, selain itu cetak `"Rank B"`)!',
            starterCode: `skor = 78\n`,
            check: {
              requireIfStatement: true,
              requireElifBranch: true,
              requireElseBranch: true,
              requireComparisonOp: true,
              minPrintCalls: 3,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Eksplorasi Penggunaan Conditional',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: Kombinasi dengan Input dan Variable',
          },
          {
            type: 'code',
            language: 'python',
            code: `umur = int(input("Masukkan umurmu: "))

if umur >= 17:
  print("Kamu sudah bisa membuat KTP.")
else:
  print("Kamu belum cukup umur untuk membuat KTP.")`,
            output: `Masukkan umurmu: 15
Kamu belum cukup umur untuk membuat KTP.`,
          },
          {
            type: 'paragraph',
            text: 'Program mengambil angka dari pengguna lewat `input()`, mengubahnya menjadi integer dengan `int()`, lalu langsung membandingkannya di dalam `if`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Menggunakan 2 atau Lebih `elif`',
          },
          {
            type: 'code',
            language: 'python',
            code: `lampu = input("Warna lampu lalu lintas: ")

if lampu == "merah":
  print("Berhenti!")
elif lampu == "kuning":
  print("Hati-hati, bersiap berhenti.")
elif lampu == "hijau":
  print("Silakan jalan.")
else:
  print("Warna lampu tidak dikenali.")`,
            output: `Warna lampu lalu lintas: kuning
Hati-hati, bersiap berhenti.`,
          },
          {
            type: 'paragraph',
            text: 'Dengan menumpuk beberapa `elif`, program bisa menangani banyak kemungkinan sekaligus secara rapi. Jika pengguna mengetik warna selain merah, kuning, atau hijau, `else` akan menangkapnya.',
          },
          {
            type: 'subheading',
            text: 'Variasi 3: Kombinasi dengan List',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa menggunakan kata kunci `in` di dalam `if` untuk mengecek apakah sebuah data ada di dalam List.',
          },
          {
            type: 'code',
            language: 'python',
            code: `inventory = ["Pedang", "Perisai", "Kunci"]
cari = input("Barang yang dicari: ")

if cari in inventory:
  print("Barang ditemukan di dalam tas!")
else:
  print("Barang tidak ada di dalam tas.")`,
            output: `Barang yang dicari: Kunci
Barang ditemukan di dalam tas!`,
          },
          {
            type: 'paragraph',
            text: 'Python otomatis memeriksa seluruh isi List `inventory`. Jika teks yang diketik pengguna cocok dengan salah satu *element*, syarat `cari in inventory` bernilai `True`.',
          },
          {
            type: 'practice',
            id: 'py-l5-p3-cp2',
            language: 'python',
            prompt:
              'Gunakan kata kunci **`in`** di dalam **`if`** (lengkap dengan **`else`**) untuk mengecek apakah `pesanan` pengguna ada di dalam List `menu_tersedia`, lalu cetak pesan hasilnya dengan `print()`!',
            starterCode: `menu_tersedia = ["Kopi", "Matcha", "Roti"]\npesanan = input("Mau pesan apa? ")\n`,
            check: {
              allowInput: true,
              minInputCalls: 1,
              requireIfStatement: true,
              requireElseBranch: true,
              requireInKeyword: true,
              minPrintCalls: 2,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Menggunakan Logical Operator di dalam Conditional',
          },
          {
            type: 'paragraph',
            text: 'Sekarang, mari kita gabungkan `and`, `or`, dan `not` langsung ke dalam `if` agar syarat keputusanmu jauh lebih pintar.',
          },
          {
            type: 'subheading',
            text: 'Menggunakan `and` di dalam `if`',
          },
          {
            type: 'code',
            language: 'python',
            code: `level = 12
punya_tiket = True

if level >= 10 and punya_tiket == True:
  print("Selamat datang di Dungeon Boss!")
else:
  print("Syarat masuk belum terpenuhi.")`,
            output: `Selamat datang di Dungeon Boss!`,
          },
          {
            type: 'paragraph',
            text: 'Kedua syarat wajib benar. Jika `level` kurang dari 10 atau `punya_tiket` bernilai `False`, pemain langsung dilempar ke bagian `else`.',
          },
          {
            type: 'subheading',
            text: 'Menggunakan `or` di dalam `if`',
          },
          {
            type: 'code',
            language: 'python',
            code: `member = False
total_belanja = 150000

if member == True or total_belanja >= 100000:
  print("Kamu berhak mendapatkan diskon 10%!")
else:
  print("Belanja lagi untuk mendapatkan diskon.")`,
            output: `Kamu berhak mendapatkan diskon 10%!`,
          },
          {
            type: 'paragraph',
            text: 'Meskipun pembeli bukan member (`False`), total belanjanya mencapai `150000`. Karena kita memakai `or`, satu syarat yang benar saja sudah cukup untuk memberikan diskon.',
          },
          {
            type: 'subheading',
            text: 'Menggunakan `not` di dalam `if`',
          },
          {
            type: 'code',
            language: 'python',
            code: `sedang_maintenance = False

if not sedang_maintenance:
  print("Server online. Silakan login.")
else:
  print("Server sedang dalam perbaikan.")`,
            output: `Server online. Silakan login.`,
          },
          {
            type: 'paragraph',
            text: 'Karena `sedang_maintenance` bernilai `False`, perintah `not sedang_maintenance` membaliknya menjadi `True`, sehingga pesan server online ditampilkan.',
          },
          {
            type: 'practice',
            id: 'py-l5-p3-cp3',
            language: 'python',
            prompt:
              'Gabungkan **Logical Operator** (`and`, `or`, atau `not`) langsung di dalam syarat **`if`** untuk memeriksa `level_pemain` dan `punya_kunci_boss`, lengkap dengan cabang **`else`** dan `print()`!',
            starterCode: `level_pemain = 15\npunya_kunci_boss = True\n`,
            check: {
              requireIfStatement: true,
              requireLogicalOp: true,
              requireElseBranch: true,
              minPrintCalls: 2,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '04',
            text: 'Mini Literacy: Case Sensitive di Pemrograman',
          },
          {
            type: 'paragraph',
            text: 'Pernahkah kamu mengetik `"kunci"` padahal di dalam List tertulis `"Kunci"`, lalu program bilang barang tidak ditemukan?',
          },
          {
            type: 'paragraph',
            text: 'Itu terjadi karena Python bersifat **Case Sensitive**. Artinya, komputer menganggap huruf besar (`A`) dan huruf kecil (`a`) sebagai dua karakter yang sama sekali berbeda.',
          },
          {
            type: 'paragraph',
            text: 'Komputer tidak sepintar manusia yang bisa langsung paham bahwa `"Kopi"` dan `"kopi"` itu benda yang sama. Komputer hanya membaca kode angka di balik setiap huruf, sehingga kita wajib memberikan instruksi yang sangat spesifik dan persis.',
          },
          {
            type: 'subheading',
            text: 'Contoh 1: Gagal Karena Perbedaan Huruf Besar',
          },
          {
            type: 'code',
            language: 'python',
            code: `password_asli = "Rahasia"
input_user = "rahasia"

if input_user == password_asli:
  print("Login Berhasil")
else:
  print("Password Salah!")`,
            output: `Password Salah!`,
          },
          {
            type: 'subheading',
            text: 'Contoh 2: Berhasil Karena Penulisan Sama Persis',
          },
          {
            type: 'code',
            language: 'python',
            code: `password_asli = "Rahasia"
input_user = "Rahasia"

if input_user == password_asli:
  print("Login Berhasil")
else:
  print("Password Salah!")`,
            output: `Login Berhasil`,
          },
          {
            type: 'practice',
            id: 'py-l5-p3-cp4',
            language: 'python',
            prompt:
              'Program di bawah ini masih menolak voucher karena Python bersifat **Case Sensitive**. Perbaiki nilai `ketikan_pembeli` agar huruf besar/kecilnya sama persis dengan `kode_voucher` sehingga mencetak `"Voucher berhasil dipakai!"`!',
            starterCode: `kode_voucher = "DISKON50"\nketikan_pembeli = "diskon50"\n\nif ketikan_pembeli == kode_voucher:\n  print("Voucher berhasil dipakai!")\nelse:\n  print("Kode voucher tidak valid.")`,
            check: {
              requireIfStatement: true,
              requireComparisonOp: true,
              minPrintCalls: 2,
              mustIncludeOutput: ['Voucher berhasil dipakai!'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 3',
            description:
              'Buka salah satu study case Part 3 untuk merancang sistem keputusan multi-cabang dengan if, elif, else, dan operator logika di halaman workspace.',
            caseIds: ['py-l5-p3-c1', 'py-l5-p3-c2'],
          },
          {
            type: 'part',
            label: 'Part 4',
            title: 'Conditional Loop',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Kenapa Belajar Ini Lagi? Padahal Sudah Belajar While Loop?',
          },
          {
            type: 'paragraph',
            text: 'Kamu mungkin bertanya, "Bukankah di Lesson 4 kita sudah belajar `while` loop yang juga pakai syarat? Apa bedanya?"',
          },
          {
            type: 'paragraph',
            text: 'Di Lesson 4, `while` loop hanya mengulang tugas yang sama persis secara membabi buta sampai syarat berhentinya tercapai. Programnya belum bisa memilih atau memilah di tengah-tengah perulangan.',
          },
          {
            type: 'paragraph',
            text: '**Conditional Loop** adalah teknik menggabungkan perulangan (`for` atau `while`) dengan percabangan (`if`, `elif`, `else`) di dalamnya. Dengan teknik ini, komputer bisa mengulang banyak data sekaligus sambil mengambil keputusan berbeda untuk setiap data yang ia temui.',
          },
          {
            type: 'practice',
            id: 'py-l5-p4-cp1',
            language: 'python',
            prompt:
              'Buat **Conditional Loop** pertamamu! Gunakan **`for` loop** untuk membaca setiap angka di dalam `daftar_angka`, lalu tambahkan **`if`** di dalam loop untuk mencetak hanya angka yang **lebih besar dari 8** (`> 8`).',
            starterCode: `daftar_angka = [10, 3, 25, 7]\n`,
            check: {
              requireForLoop: true,
              requireIfStatement: true,
              requireComparisonOp: true,
              minPrintCalls: 1,
              minOutputLines: 2,
              maxOutputLines: 2,
              maxOutputLinesFeedback:
                'Pastikan `print()` menjorok di dalam blok `if` sehingga hanya angka di atas 8 (`10` dan `25`) yang tercetak!',
              mustIncludeOutput: ['10', '25'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Eksplorasi Kasus Conditional Loop',
          },
          {
            type: 'subheading',
            text: 'Kasus 1: Menyaring Data di dalam For Loop',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu punya daftar nilai satu kelas, dan ingin komputer otomatis memisahkan siapa yang lulus dan siapa yang remedial.',
          },
          {
            type: 'code',
            language: 'python',
            code: `daftar_nilai = [85, 60, 92, 70, 78]

for nilai in daftar_nilai:
  if nilai >= 75:
    print("Nilai", nilai, ": LULUS")
  else:
    print("Nilai", nilai, ": REMEDIAL")`,
            output: `Nilai 85 : LULUS
Nilai 60 : REMEDIAL
Nilai 92 : LULUS
Nilai 70 : REMEDIAL
Nilai 78 : LULUS`,
          },
          {
            type: 'paragraph',
            text: 'Setiap kali `for` mengambil satu angka dari List, blok `if / else` di dalamnya langsung menilai angka tersebut dan mencetak status yang berbeda-beda.',
          },
          {
            type: 'subheading',
            text: 'Kasus 2: Menu Interaktif dengan While Loop',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa membuat aplikasi berbasis menu yang terus berjalan dan merespons pilihan berbeda dari pengguna.',
          },
          {
            type: 'code',
            language: 'python',
            code: `pilihan = ""

while pilihan != "3":
  print("1. Mulai Game | 2. Lihat Skor | 3. Keluar")
  pilihan = input("Pilih menu (1/2/3): ")

  if pilihan == "1":
    print("Memulai permainan...")
  elif pilihan == "2":
    print("Skor tertinggi saat ini: 950")
  elif pilihan == "3":
    print("Sampai jumpa!")
  else:
    print("Menu tidak valid, coba lagi.")`,
            output: `1. Mulai Game | 2. Lihat Skor | 3. Keluar
Pilih menu (1/2/3): 2
Skor tertinggi saat ini: 950
1. Mulai Game | 2. Lihat Skor | 3. Keluar
Pilih menu (1/2/3): 3
Sampai jumpa!`,
          },
          {
            type: 'paragraph',
            text: 'Loop akan terus menampilkan menu selama pengguna belum memilih `"3"`. Di dalam setiap putaran, `if / elif / else` menentukan aksi apa yang harus dijalankan berdasarkan ketikan pengguna.',
          },
          {
            type: 'subheading',
            text: 'Kasus 3: Menghentikan Loop Lebih Cepat dengan `break`',
          },
          {
            type: 'paragraph',
            text: 'Terkadang, kamu ingin menghentikan perulangan secara paksa di tengah jalan begitu kondisi tertentu terpenuhi. Untuk itu, kita menggunakan kata kunci **`break`**.',
          },
          {
            type: 'paragraph',
            text: '**`break`** adalah perintah khusus untuk langsung keluar dari Loop saat itu juga, meskipun masih ada sisa putaran.',
          },
          {
            type: 'code',
            language: 'python',
            code: `tas = ["Batu", "Kayu", "Emas", "Kain"]

for item in tas:
  print("Memeriksa:", item)
  if item == "Emas":
    print("Harta karun ditemukan! Pencarian dihentikan.")
    break`,
            output: `Memeriksa: Batu
Memeriksa: Kayu
Memeriksa: Emas
Harta karun ditemukan! Pencarian dihentikan.`,
          },
          {
            type: 'paragraph',
            text: 'Perhatikan bahwa `"Kain"` tidak pernah diperiksa. Begitu `if item == "Emas"` bernilai benar, perintah `break` langsung memutus perulangan.',
          },
          {
            type: 'practice',
            id: 'py-l5-p4-cp2',
            language: 'python',
            prompt:
              'Periksa isi `laci` satu per satu menggunakan **`for` loop** dan cetak setiap barang yang diperiksa. Jika barang tersebut adalah **`"Kunci Rahasia"`**, cetak pesan ditemukan lalu hentikan perulangan menggunakan **`break`** (sehingga `"Buku"` tidak ikut diperiksa)!',
            starterCode: `laci = ["Kertas", "Pensil", "Kunci Rahasia", "Buku"]\n`,
            check: {
              requireForLoop: true,
              requireIfStatement: true,
              requireBreakKeyword: true,
              minPrintCalls: 1,
              mustIncludeOutput: ['Kunci Rahasia'],
              mustExcludeOutput: ['Buku'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 4',
            description:
              'Buka salah satu study case Part 4 untuk membangun aplikasi interaktif berbasis Conditional Loop di halaman workspace.',
            caseIds: ['py-l5-p4-c1', 'py-l5-p4-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l5-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-conditional',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program pengecekan sederhana dengan tema bebas, misalnya mengecek apakah karakter game sudah naik level, apakah cuaca sedang panas, atau apakah baterai HP sudah penuh.',
            tasks: [
              'Buat **1 variable** untuk menyimpan kondisi awal sesuai tema pilihanmu.',
              'Gunakan **1 perintah `if` sederhana** untuk mencetak pesan ke layar jika kondisi tersebut terpenuhi.',
            ],
          },
          {
            id: 'py-l5-p1-c2',
            partLabel: 'Part 1',
            folderName: 'pengecekan-tiket-bioskop',
            title: 'Study Case 2: Pengecekan Tiket Bioskop',
            duration: '15 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya petugas pintu masuk bioskop. Saya butuh program sederhana yang mengecek status tiket pengunjung. Jika variable `punya_tiket` bernilai `True`, layar harus langsung menampilkan pesan \'Silakan masuk ke studio.\'."*',
            },
            scenario:
              'Buat variable `punya_tiket = True`. Gunakan perintah `if` untuk mengecek apakah nilai variable tersebut benar, lalu cetak pesan yang diminta ke layar terminal.',
            tasks: [
              'Buat sebuah variable `punya_tiket = True`.',
              'Gunakan perintah `if` untuk mengecek apakah nilai `punya_tiket` bernilai `True`.',
              'Cetak pesan `"Silakan masuk ke studio."` ke layar terminal menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l5-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-operator-lab',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program eksperimen operator dengan tema bebas, misalnya mengecek syarat masuk wahana bermain atau syarat mengikuti turnamen game.',
            tasks: [
              'Buat minimal **3 variable** (kombinasi angka dan Boolean).',
              'Tampilkan hasil perbandingan menggunakan minimal **2 Comparison Operator** langsung di dalam `print()`.',
              'Tampilkan juga hasil penggabungan syarat menggunakan minimal **2 Logical Operator** (`and`, `or`, atau `not`) di dalam `print()`.',
            ],
          },
          {
            id: 'py-l5-p2-c2',
            partLabel: 'Part 2',
            folderName: 'cek-syarat-beasiswa',
            title: 'Study Case 2: Cek Syarat Beasiswa',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya admin sekolah. Seorang siswa bisa mendaftar beasiswa jika nilainya minimal 85 (`nilai >= 85`) DAN kehadirannya minimal 90 (`kehadiran >= 90`). Saat ini ada siswa bernama Raka dengan nilai 88 dan kehadiran 85. Tolong cek apakah Raka memenuhi syarat atau tidak."*',
            },
            scenario:
              'Simpan nilai dan kehadiran Raka ke dalam dua variable. Gunakan operator `>=` dan operator logika `and` di dalam `print()` untuk menampilkan hasil Boolean (`True` atau `False`) di layar terminal.',
            tasks: [
              'Simpan data Raka ke dalam dua variable: nilai `88` dan kehadiran `85`.',
              'Gunakan operator perbandingan `>=` untuk memeriksa syarat `nilai >= 85` dan `kehadiran >= 90`.',
              'Gabungkan kedua syarat tersebut dengan operator logika `and` di dalam `print()` untuk menampilkan hasil Boolean (`True` atau `False`).',
            ],
          },
          {
            id: 'py-l5-p3-c1',
            partLabel: 'Part 3',
            folderName: 'make-your-own-decision-tree',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program penentu keputusan dengan tema bebas, misalnya penentu rank game berdasarkan poin, rekomendasi pakaian berdasarkan suhu, atau sistem diskon kafe.',
            tasks: [
              'Gunakan perintah `input()` untuk menerima data dari pengguna.',
              'Bangun struktur keputusan menggunakan minimal **1 `if`**, minimal **2 `elif`**, dan **1 `else`**.',
              'Sertakan minimal **1 Logical Operator** (`and`, `or`, atau `not`) di dalam salah satu syarat percabanganmu.',
            ],
          },
          {
            id: 'py-l5-p3-c2',
            partLabel: 'Part 3',
            folderName: 'sistem-tiket-wahana-ekstrem',
            title: 'Study Case 2: Sistem Tiket Wahana Ekstrem',
            duration: '25 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pengelola taman hiburan. Untuk naik Roller Coaster, pengunjung harus memiliki tinggi minimal 140 cm DAN umur minimal 12 tahun. Jika tinggi di bawah 140 cm tapi umur minimal 12 tahun, tampilkan \'Tinggi belum cukup\'. Jika umur di bawah 12 tahun tapi tinggi minimal 140 cm, tampilkan \'Umur belum cukup\'. Jika keduanya tidak memenuhi, tampilkan \'Maaf, kamu belum boleh naik.\'."*',
            },
            scenario:
              'Minta input `tinggi` dan `umur` dari pengguna dalam bentuk integer. Gunakan struktur `if`, dua `elif`, dan `else` yang dikombinasikan dengan operator `and` untuk menampilkan pesan yang sesuai dengan aturan pengelola.',
            tasks: [
              'Minta input `tinggi` dan `umur` dari pengguna lalu ubah keduanya menjadi `int` menggunakan Type Casting `int(input(...))`.',
              'Gunakan `if`, dua `elif`, dan `else` yang dikombinasikan dengan operator `and` untuk memeriksa keempat kondisi tinggi dan umur.',
              'Tampilkan pesan keputusan yang tepat sesuai aturan pengelola taman hiburan.',
            ],
          },
          {
            id: 'py-l5-p4-c1',
            partLabel: 'Part 4',
            folderName: 'make-your-own-conditional-loop',
            title: 'Study Case 1: Make Your Own Program',
            duration: '30 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program bertema bebas yang menggabungkan Loop (`for` atau `while`) dengan `if / elif / else` di dalamnya. Kamu bisa membuat aplikasi menu kasir, penyaring daftar angka, atau mini game tebak-tebakan.',
            tasks: [
              'Gunakan perulangan `for` atau `while` untuk memproses data atau interaksi berulang.',
              'Masukkan minimal **2 cabang keputusan** (`if` dengan `elif` atau `else`) di dalam blok loop agar komputer melakukan aksi berbeda sesuai data yang ditemui.',
              'Tampilkan hasil prosesnya dengan jelas ke layar terminal.',
            ],
          },
          {
            id: 'py-l5-p4-c2',
            partLabel: 'Part 4',
            folderName: 'mesin-atm-sederhana',
            title: 'Study Case 2: Mesin ATM Sederhana',
            duration: '30 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya butuh simulasi menu ATM sederhana dengan saldo awal 500000. Program harus terus menampilkan 3 pilihan menu: \'1\' untuk Cek Saldo, \'2\' untuk Tarik Tunai 100000, dan \'3\' untuk Keluar. Jika pengguna memilih Tarik Tunai tapi saldonya 0, tampilkan pesan \'Saldo tidak cukup!\'."*',
            },
            scenario:
              'Buat variable `saldo = 500000` dan gunakan `while` loop yang terus berjalan selama pilihan bukan `"3"`. Di dalam loop, gunakan `if`, `elif`, dan `else` untuk memproses setiap menu, termasuk mengecek apakah saldo masih cukup saat pengguna memilih tarik tunai.',
            tasks: [
              'Buat variable `saldo = 500000` dan variable penampung pilihan menu, lalu jalankan `while` loop selama pilihan bukan `"3"`.',
              'Di dalam loop, tampilkan 3 opsi menu (`1` Cek Saldo, `2` Tarik Tunai `100000`, `3` Keluar) dan minta input pengguna.',
              'Gunakan `if`, `elif`, dan `else` untuk menangani tiap menu, termasuk mengecek jika `saldo` sudah `0` (atau kurang dari `100000`) agar menampilkan `"Saldo tidak cukup!"` tanpa mengurangi saldo menjadi minus.',
            ],
          },
        ],
      },
      {
        id: 'py-l6',
        label: 'Lesson 6',
        topic: 'Function pada Pemrograman',
        posterHeadline: ['FUNCTION:', 'BUILT-IN', '& DEF'],
        description: [
          'Pelajari cara membungkus kode ke dalam Function agar rapi dan reusable, mengenal Built-in Function bawaan Python seperti len(), sum(), max(), min(), dan round(), serta merancang program modular dengan User-Defined Function.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'Pengenalan Function',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Kenapa Harus Pakai Function?',
          },
          {
            type: 'paragraph',
            text: 'Banyak pemula bertanya, "Kenapa kita harus repot membuat function? Bukankah kode bisa langsung ditulis berurutan dari atas ke bawah?"',
          },
          {
            type: 'paragraph',
            text: 'Jika programmu hanya 10 baris, menulis langsung dari atas ke bawah memang terasa lebih cepat. Namun, bayangkan kamu membuat game yang memiliki aksi "Tampilkan Status Pemain" di 15 tempat berbeda.',
          },
          {
            type: 'paragraph',
            text: 'Tanpa function, kamu harus melakukan copy-paste kode yang sama sebanyak 15 kali. Jika suatu hari kamu ingin mengubah tampilan statusnya, kamu terpaksa mengedit 15 tempat tersebut satu per satu.',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **mesin kopi otomatis**. Di dalamnya ada proses rumit: menggiling biji, memanaskan air, lalu menuangkannya ke gelas. Kamu tidak perlu melakukan semua langkah itu secara manual setiap pagi. Kamu cukup menekan satu tombol bertuliskan **"Buat Kopi"**, dan mesin langsung mengerjakan semuanya.',
          },
          {
            type: 'paragraph',
            text: 'Dalam pemrograman, tombol tersebut adalah **Function**. Function adalah sekumpulan baris kode yang dibungkus menjadi satu blok dan diberi nama khusus, sehingga bisa dipanggil berkali-kali kapan saja dibutuhkan.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Tanpa Function (harus menulis ulang kode yang sama berkali-kali)
print("==================")
print("SELAMAT DATANG")
print("==================")

# ... kode lain ...

print("==================")
print("SELAMAT DATANG")
print("==================")`,
            output: `==================
SELAMAT DATANG
==================
==================
SELAMAT DATANG
==================`,
          },
          {
            type: 'code',
            language: 'python',
            code: `# Dengan Function (cukup buat 1 kali, panggil berkali-kali)
def tampilkan_banner():
  print("==================")
  print("SELAMAT DATANG")
  print("==================")

tampilkan_banner()
tampilkan_banner()`,
            output: `==================
SELAMAT DATANG
==================
==================
SELAMAT DATANG
==================`,
          },
          {
            type: 'practice',
            id: 'py-l6-p1-cp1',
            language: 'python',
            prompt:
              'Function `tampilkan_header()` di bawah ini sudah dibuat satu kali, tetapi belum pernah dipanggil! Panggil **`tampilkan_header()`** sebanyak **2 kali** di bagian bawah (rata kiri, tanpa menulis ulang `print`) agar tampilannya muncul dua kali.',
            starterCode: `def tampilkan_header():\n  print("=== TOKO GAME ===")\n  print("Selamat berbelanja!")\n`,
            check: {
              minFunctionDefs: 1,
              minCustomFunctionCalls: 2,
              maxPrintCalls: 2,
              minOutputLines: 4,
              mustIncludeOutput: ['=== TOKO GAME ===', 'Selamat berbelanja!'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kapan Kita Harus Menggunakan Function?',
          },
          {
            type: 'paragraph',
            text: 'Gunakan function saat kamu menemukan kode yang akan dipakai berulang kali di tempat berbeda.',
          },
          {
            type: 'paragraph',
            text: 'Selain itu, gunakan function saat programmu mulai panjang. Memecah kode besar menjadi beberapa function kecil membuat kodemu jauh lebih rapi, mudah dibaca, dan mudah diperbaiki jika ada error.',
          },
          {
            type: 'practice',
            id: 'py-l6-p1-cp2',
            language: 'python',
            prompt:
              'Tiga baris `print()` di bawah ini masih diketik berulang secara manual. Bungkus `print("--- BATAS SEKSI ---")` ke dalam **1 buah function `def`** buatanmu, lalu panggil function tersebut **3 kali**!',
            starterCode: `print("--- BATAS SEKSI ---")\nprint("--- BATAS SEKSI ---")\nprint("--- BATAS SEKSI ---")`,
            check: {
              minFunctionDefs: 1,
              minCustomFunctionCalls: 3,
              minPrintCalls: 1,
              maxPrintCalls: 1,
              minOutputLines: 3,
              mustIncludeOutput: ['--- BATAS SEKSI ---'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk mempraktikkan pembuatan dan pemanggilan function berulang di halaman workspace.',
            caseIds: ['py-l6-p1-c1', 'py-l6-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Tipe Function di Python',
          },
          {
            type: 'paragraph',
            text: 'Di Python, function terbagi menjadi dua jenis utama: **Built-in Function** dan **User-Defined Function**.',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Built-in Function (Fungsi Bawaan)',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu baru saja membeli **smartphone baru**. Di dalamnya sudah tersedia aplikasi bawaan seperti Kalkulator, Kamera, dan Jam. Kamu tidak perlu merakit kameranya sendiri, cukup langsung dipakai.',
          },
          {
            type: 'paragraph',
            text: 'Secara teknis, **Built-in Function** adalah function yang sudah disediakan langsung oleh Python sejak awal. Kamu sebenarnya sudah sering memakainya tanpa sadar, seperti `print()`, `input()`, dan `int()`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `angka = [10, 25, 5, 40]

print("Jumlah item:", len(angka))
print("Nilai terbesar:", max(angka))
print("Total semua angka:", sum(angka))`,
            output: `Jumlah item: 4
Nilai terbesar: 40
Total semua angka: 80`,
          },
          {
            type: 'paragraph',
            text: '**Kelebihan:** Sangat cepat digunakan, tidak perlu menulis logika dari nol, dan sudah teruji bebas dari error.',
          },
          {
            type: 'paragraph',
            text: '**Kelemahan:** Fungsinya terbatas pada tugas-tugas umum saja. Kamu tidak bisa mengubah cara kerja di dalamnya untuk kebutuhan yang terlalu spesifik.',
          },
          {
            type: 'practice',
            id: 'py-l6-p2-cp1',
            language: 'python',
            prompt:
              'Gunakan minimal **2 Built-in Function berbeda** dari `len()`, `max()`, atau `sum()` untuk mengolah List `skor_tim` di bawah ini, lalu tampilkan hasilnya menggunakan `print()`!',
            starterCode: `skor_tim = [15, 40, 25, 30]\n`,
            check: {
              minBuiltinCallsFrom: {
                names: ['len', 'max', 'min', 'sum', 'round'],
                minDistinct: 2,
              },
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'User-Defined Function (Fungsi Buatan Sendiri)',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **resep masakan rahasia** yang kamu tulis sendiri di buku catatan. Setiap kali ingin memasak menu khusus tersebut, kamu tinggal membuka catatan itu dan mengikuti langkahnya.',
          },
          {
            type: 'paragraph',
            text: 'Secara teknis, **User-Defined Function** adalah function yang kamu rancang dan buat sendiri menggunakan kata kunci **`def`** (singkatan dari *define* atau mendefinisikan).',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Membuat User-Defined Function
def sapa_pemain():
  print("Halo petualang!")
  print("Siap memulai misi hari ini?")

# Memanggil Function
sapa_pemain()`,
            output: `Halo petualang!
Siap memulai misi hari ini?`,
          },
          {
            type: 'paragraph',
            text: '**Kelebihan:** Sangat fleksibel. Kamu bebas menentukan nama, isi kode, dan aturan logikanya sesuai kebutuhan aplikasimu sendiri.',
          },
          {
            type: 'paragraph',
            text: '**Kelemahan:** Kamu harus menulis kodenya dari nol dan memastikan sendiri bahwa tidak ada bug atau kesalahan logika di dalamnya.',
          },
          {
            type: 'practice',
            id: 'py-l6-p2-cp2',
            language: 'python',
            prompt:
              'Buatlah **1 User-Defined Function** buatanmu sendiri menggunakan kata kunci **`def`** yang di dalamnya mencetak minimal **2 baris teks** dengan `print()`, lalu **panggil** function tersebut!',
            check: {
              minFunctionDefs: 1,
              minCustomFunctionCalls: 1,
              minPrintCalls: 2,
              minOutputLines: 2,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk memadukan Built-in Function dan User-Defined Function di halaman workspace.',
            caseIds: ['py-l6-p2-c1', 'py-l6-p2-c2'],
          },
          {
            type: 'part',
            label: 'Part 3',
            title: 'Deep Dive ke Built-in Function',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Mengenal Lebih Banyak Built-in Function',
          },
          {
            type: 'paragraph',
            text: 'Selain `print()` dan `input()`, ada beberapa Built-in Function yang sangat berguna saat mengolah data di project nyata.',
          },
          {
            type: 'paragraph',
            text: '**`len()`** digunakan untuk menghitung panjang sebuah teks atau jumlah item di dalam List.',
          },
          {
            type: 'paragraph',
            text: '**`sum()`** digunakan untuk menjumlahkan seluruh angka di dalam List.',
          },
          {
            type: 'paragraph',
            text: '**`max()` dan `min()`** digunakan untuk mencari nilai paling besar dan paling kecil.',
          },
          {
            type: 'paragraph',
            text: '**`round()`** digunakan untuk membulatkan angka desimal (`float`) agar lebih rapi saat dibaca manusia.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nilai_kelas = [78, 92, 65, 88, 74]

jumlah_siswa = len(nilai_kelas)
total_nilai = sum(nilai_kelas)
rata_rata = total_nilai / jumlah_siswa

print("Jumlah siswa:", jumlah_siswa)
print("Nilai tertinggi:", max(nilai_kelas))
print("Nilai terendah:", min(nilai_kelas))
print("Rata-rata (asli):", rata_rata)
print("Rata-rata (dibulatkan):", round(rata_rata, 1))`,
            output: `Jumlah siswa: 5
Nilai tertinggi: 92
Nilai terendah: 65
Rata-rata (asli): 79.4
Rata-rata (dibulatkan): 79.4`,
          },
          {
            type: 'paragraph',
            text: 'Pada `round(rata_rata, 1)`, angka `1` memberi tahu Python untuk membulatkan hasil menjadi 1 angka di belakang koma.',
          },
          {
            type: 'practice',
            id: 'py-l6-p3-cp1',
            language: 'python',
            prompt:
              'Hitung nilai rata-rata dari List `skor_ujian` di bawah ini menggunakan **`sum()`** dibagi **`len()`**, bulatkan hasilnya menjadi **1 angka desimal** dengan **`round(..., 1)`**, lalu tampilkan lewat `print()`!',
            starterCode: `skor_ujian = [80, 85, 92]\n`,
            check: {
              minBuiltinCallsFrom: {
                names: ['sum', 'len', 'round'],
                minDistinct: 3,
              },
              minPrintCalls: 1,
              mustIncludeOutput: ['85.7'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kombinasi Built-in Function di Project Nyata',
          },
          {
            type: 'paragraph',
            text: 'Di aplikasi nyata, Built-in Function sering digabungkan dengan `input()` dan `if / else` untuk membuat validasi data. Contohnya, mengecek panjang password saat pengguna mendaftar akun.',
          },
          {
            type: 'code',
            language: 'python',
            code: `password = input("Buat password baru (minimal 6 karakter): ")

if len(password) >= 6:
  print("Password diterima! Panjang karakter:", len(password))
else:
  print("Password terlalu pendek. Minimal harus 6 karakter.")`,
            output: `Buat password baru (minimal 6 karakter): abc
Password terlalu pendek. Minimal harus 6 karakter.`,
          },
          {
            type: 'paragraph',
            text: 'Dengan `len(password)`, kita tidak perlu menghitung huruf satu per satu menggunakan loop. Python langsung memberikan jumlah karakternya dalam satu perintah singkat.',
          },
          {
            type: 'practice',
            id: 'py-l6-p3-cp2',
            language: 'python',
            prompt:
              'Gunakan Built-in Function **`len()`** di dalam percabangan **`if / else`** untuk mengecek apakah panjang `username` minimal **4 karakter** (`len(username) >= 4`), lalu tampilkan pesan hasilnya dengan `print()`!',
            starterCode: `username = input("Masukkan username baru: ")\n`,
            check: {
              allowInput: true,
              minInputCalls: 1,
              minBuiltinCallsFrom: {
                names: ['len'],
                minDistinct: 1,
              },
              requireIfStatement: true,
              requireElseBranch: true,
              minPrintCalls: 2,
              minOutputLines: 2,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 3',
            description:
              'Buka salah satu study case Part 3 untuk mengolah dan memvalidasi data menggunakan Built-in Function di halaman workspace.',
            caseIds: ['py-l6-p3-c1', 'py-l6-p3-c2'],
          },
          {
            type: 'part',
            label: 'Part 4',
            title: 'Deep Dive ke User-Defined Function',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Cara Membuat dan Memanggil Function',
          },
          {
            type: 'paragraph',
            text: 'Ada dua tahap penting saat bekerja dengan User-Defined Function: **Membuat (Define)** dan **Memanggil (Call)**.',
          },
          {
            type: 'paragraph',
            text: 'Saat kamu baru menulis `def nama_fungsi():`, kode di dalamnya **belum dijalankan** oleh Python. Python hanya menyimpannya di memori. Kode baru benar-benar berjalan saat kamu memanggil namanya diikuti tanda kurung `()`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
def tampilkan_menu():
  print("1. Nasi Goreng")
  print("2. Mie Ayam")
  print("3. Es Teh")

# --- PEMANGGILAN FUNCTION ---
print("Selamat datang di Warung Coder!")
tampilkan_menu()`,
            output: `Selamat datang di Warung Coder!
1. Nasi Goreng
2. Mie Ayam
3. Es Teh`,
          },
          {
            type: 'paragraph',
            text: 'Sama seperti `for` dan `if`, seluruh isi kode di dalam function wajib menggunakan **Indentasi** (menjorok ke kanan) agar Python tahu baris mana saja yang milik function tersebut.',
          },
          {
            type: 'practice',
            id: 'py-l6-p4-cp1',
            language: 'python',
            prompt:
              'Function `mulai_misi()` di bawah ini baru tersimpan di memori karena belum dipanggil! Tambahkan pemanggilan **`mulai_misi()`** pada bagian pemanggilan di bawah (rata kiri, lengkap dengan tanda kurung `()`).',
            starterCode: `# --- PEMBUATAN FUNCTION ---\ndef mulai_misi():\n  print("Sistem siap.")\n  print("Misi dimulai sekarang!")\n\n# --- PEMANGGILAN FUNCTION ---\n`,
            check: {
              minFunctionDefs: 1,
              minCustomFunctionCalls: 1,
              minPrintCalls: 2,
              mustIncludeOutput: ['Sistem siap.', 'Misi dimulai sekarang!'],
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kombinasi Function dengan Konsep Sebelumnya',
          },
          {
            type: 'paragraph',
            text: 'Kamu bisa memasukkan semua konsep yang sudah dipelajari (variable, `input()`, List, Loop, dan `if / else`) ke dalam function buatanmu.',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: Function dengan Input dan Conditional',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
def cek_tiket():
  umur = int(input("Masukkan umur pengunjung: "))
  if umur >= 12:
    print("Harga tiket: Rp35.000")
  else:
    print("Harga tiket anak: Rp20.000")

# --- PEMANGGILAN FUNCTION ---
cek_tiket()`,
            output: `Masukkan umur pengunjung: 10
Harga tiket anak: Rp20.000`,
          },
          {
            type: 'paragraph',
            text: 'Di sini, seluruh proses meminta input dan menentukan harga dibungkus rapi ke dalam satu function `cek_tiket()`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: Function dengan List dan Loop',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
def tampilkan_inventory():
  tas = ["Pedang", "Perisai", "Ramuan"]
  print("Isi tas kamu:")
  for item in tas:
    print("-", item)

# --- PEMANGGILAN FUNCTION ---
tampilkan_inventory()`,
            output: `Isi tas kamu:
- Pedang
- Perisai
- Ramuan`,
          },
          {
            type: 'paragraph',
            text: 'Setiap kali pemain membuka tas di dalam game, developer cukup memanggil `tampilkan_inventory()` tanpa harus menulis ulang `for` loop-nya.',
          },
          {
            type: 'subheading',
            text: 'Variasi 3: Memecah Program Menjadi Beberapa Function',
          },
          {
            type: 'paragraph',
            text: 'Di project nyata, programmer sering memisahkan tugas program ke dalam beberapa function kecil agar terstruktur.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
def pembuka():
  print("=== KALKULATOR NILAI ===")

def hitung_kelulusan():
  nilai = int(input("Masukkan nilai ujian: "))
  if nilai >= 75:
    print("Status: LULUS")
  else:
    print("Status: REMEDIAL")

def penutup():
  print("=== TERIMA KASIH ===")

# --- PEMANGGILAN FUNCTION ---
pembuka()
hitung_kelulusan()
penutup()`,
            output: `=== KALKULATOR NILAI ===
Masukkan nilai ujian: 80
Status: LULUS
=== TERIMA KASIH ===`,
          },
          {
            type: 'subheading',
            divider: true,
            text: 'Jadi, Kenapa Function Memudahkan Developer?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu bekerja dalam sebuah tim beranggotakan 3 orang untuk membuat satu aplikasi.',
          },
          {
            type: 'paragraph',
            text: 'Dengan function, pekerjaan bisa dibagi dengan jelas. Orang pertama membuat function login, orang kedua membuat function hitung belanja, dan orang ketiga membuat function cetak struk.',
          },
          {
            type: 'paragraph',
            text: 'Selain itu, jika fitur cetak struk mengalami error, developer tidak perlu membaca ribuan baris kode dari awal. Mereka cukup langsung menuju ke blok `def cetak_struk():` dan memperbaikinya di sana.',
          },
          {
            type: 'paragraph',
            text: 'Itulah alasan utama kenapa function menjadi fondasi wajib bagi setiap developer: kode menjadi **terorganisir**, **reusable** (bisa dipakai ulang), dan **mudah dirawat**.',
          },
          {
            type: 'practice',
            id: 'py-l6-p4-cp2',
            language: 'python',
            prompt:
              'Lengkapi program modular di bawah ini! Buat **1 function `def` baru** lagi yang mencetak daftar item dari sebuah List menggunakan **`for` loop**, lalu panggil **kedua function** tersebut secara berurutan di bagian bawah!',
            starterCode: `# --- PEMBUATAN FUNCTION ---\ndef pembuka():\n  print("=== DAFTAR MENU ===")\n\n\n# --- PEMANGGILAN FUNCTION ---\n`,
            check: {
              minFunctionDefs: 2,
              minCustomFunctionCalls: 2,
              requireForLoop: true,
              minPrintCalls: 2,
              minOutputLines: 3,
              mustIncludeOutput: ['=== DAFTAR MENU ==='],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 4',
            description:
              'Buka salah satu study case Part 4 untuk menyusun aplikasi modular dengan beberapa User-Defined Function di halaman workspace.',
            caseIds: ['py-l6-p4-c1', 'py-l6-p4-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l6-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-function',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program sederhana dengan tema bebas, misalnya menampilkan garis pembatas dekoratif, pesan sambutan aplikasi, atau aturan bermain sebuah game.',
            tasks: [
              'Buat **1 function sederhana** menggunakan `def` yang mencetak minimal **3 baris teks**.',
              'Panggil function tersebut sebanyak **2 kali** agar kamu bisa melihat bagaimana satu blok kode bisa dipakai berulang tanpa copy-paste.',
            ],
          },
          {
            id: 'py-l6-p1-c2',
            partLabel: 'Part 1',
            folderName: 'pengumuman-toko-sebelum-tutup',
            title: 'Study Case 2: Pengumuman Toko Sebelum Tutup',
            duration: '15 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya manajer supermarket. Menjelang jam tutup, sistem audio kami harus memutar pengumuman \'Perhatian, toko akan tutup dalam 10 menit. Silakan menuju kasir.\' sebanyak 3 kali di waktu yang berbeda."*',
            },
            scenario:
              'Buatlah sebuah function bernama `pengumuman_tutup()` yang berisi perintah `print()` untuk kalimat tersebut. Panggil function itu sebanyak 3 kali secara berurutan.',
            tasks: [
              'Buat sebuah function bernama `pengumuman_tutup()` menggunakan kata kunci `def`.',
              'Di dalam function tersebut, cetak pesan `"Perhatian, toko akan tutup dalam 10 menit. Silakan menuju kasir."` menggunakan `print()`.',
              'Panggil `pengumuman_tutup()` sebanyak **3 kali** secara berurutan.',
            ],
          },
          {
            id: 'py-l6-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-hybrid-function',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program yang menggabungkan kedua tipe function sekaligus dengan tema bebas, misalnya menampilkan daftar harga barang atau daftar skor game.',
            tasks: [
              'Buat **1 List** yang berisi minimal **4 angka** sesuai tema pilihanmu.',
              'Gunakan minimal **2 Built-in Function** (seperti `len()`, `max()`, `min()`, atau `sum()`).',
              'Bungkus proses menampilkannya ke dalam **1 User-Defined Function** buatanmu sendiri, lalu panggil function tersebut.',
            ],
          },
          {
            id: 'py-l6-p2-c2',
            partLabel: 'Part 2',
            folderName: 'rekap-pengunjung-kafe',
            title: 'Study Case 2: Rekap Pengunjung Kafe',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik kafe. Hari ini saya mencatat jumlah pengunjung selama 4 hari dalam sebuah List: `[32, 45, 28, 50]`. Saya butuh satu tombol perintah bernama `cek_pengunjung()` yang saat dipanggil langsung menampilkan total pengunjung dan angka pengunjung tertinggi."*',
            },
            scenario:
              'Simpan data pengunjung di dalam List. Buat User-Defined Function `cek_pengunjung()`, lalu di dalamnya gunakan Built-in Function `sum()` dan `max()` untuk mencetak hasil yang diminta. Panggil function tersebut di akhir kode.',
            tasks: [
              'Simpan data jumlah pengunjung `[32, 45, 28, 50]` ke dalam sebuah List.',
              'Buat User-Defined Function bernama `cek_pengunjung()`.',
              'Di dalam `cek_pengunjung()`, gunakan Built-in Function `sum()` dan `max()` untuk menampilkan total pengunjung serta angka pengunjung tertinggi, lalu panggil `cek_pengunjung()` di akhir kode.',
            ],
          },
          {
            id: 'py-l6-p3-c1',
            partLabel: 'Part 3',
            folderName: 'make-your-own-builtin-analyzer',
            title: 'Study Case 1: Make Your Own Program',
            duration: '25 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program analisis data sederhana dengan tema bebas, misalnya mengecek catatan pengeluaran harian, skor pertandingan tim, atau validasi panjang username.',
            tasks: [
              'Siapkan data berupa List angka atau input teks sesuai tema pilihanmu.',
              'Wajib gunakan minimal **3 Built-in Function berbeda** dari `len()`, `sum()`, `max()`, `min()`, atau `round()`.',
              'Tampilkan seluruh hasil analisisnya dengan rapi ke layar terminal menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l6-p3-c2',
            partLabel: 'Part 3',
            folderName: 'validasi-nama-karakter-game',
            title: 'Study Case 2: Validasi Nama Karakter Game',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya developer game. Saat pemain membuat nama karakter baru, panjang namanya tidak boleh kurang dari 3 huruf dan tidak boleh lebih dari 12 huruf. Jika sesuai aturan, tampilkan \'Nama karakter valid!\'. Jika melanggar, tampilkan \'Panjang nama harus antara 3 sampai 12 huruf.\'."*',
            },
            scenario:
              'Gunakan `input()` untuk meminta nama karakter. Manfaatkan Built-in Function `len()` di dalam percabangan `if` yang digabungkan dengan operator logika `and` untuk mengecek syarat panjang namanya.',
            tasks: [
              'Gunakan perintah `input()` untuk meminta nama karakter baru dari pemain.',
              'Gunakan Built-in Function `len()` bersama operator perbandingan (`>= 3` dan `<= 12`) serta operator logika `and` di dalam syarat `if`.',
              'Tampilkan `"Nama karakter valid!"` jika memenuhi aturan, atau `"Panjang nama harus antara 3 sampai 12 huruf."` pada cabang `else`.',
            ],
          },
          {
            id: 'py-l6-p4-c1',
            partLabel: 'Part 4',
            folderName: 'make-your-own-modular-program',
            title: 'Study Case 1: Make Your Own Program',
            duration: '30 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program terstruktur dengan tema bebas sesuai minatmu (misalnya mini kasir, cek status karakter game, atau asisten belajar).',
            tasks: [
              'Pecah programmu menjadi minimal **3 User-Defined Function** berbeda: satu untuk judul/pembuka, satu untuk logika utama (wajib ada `input()` serta `if / else` atau `for` loop), dan satu untuk pesan penutup.',
              'Beri komentar pemisah yang jelas antara bagian `# PEMBUATAN FUNCTION` dan `# PEMANGGILAN FUNCTION`.',
              'Panggil ketiga function tersebut secara berurutan di bagian bawah kode.',
            ],
          },
          {
            id: 'py-l6-p4-c2',
            partLabel: 'Part 4',
            folderName: 'sistem-menu-kafe-otomatis',
            title: 'Study Case 2: Sistem Menu Kafe Otomatis',
            duration: '30 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik kafe. Saya ingin kode program kasir saya lebih rapi dan dibagi menjadi dua tugas terpisah. Pertama, function `tampilkan_menu()` untuk mencetak daftar 3 minuman dari sebuah List menggunakan `for` loop. Kedua, function `proses_pesanan()` untuk meminta input nama minuman yang dipilih pelanggan, lalu mengecek dengan `if / else` apakah minuman tersebut ada di daftar menu atau tidak."*',
            },
            scenario:
              'Buat kedua function tersebut secara terpisah. Di bagian bawah kode, panggil `tampilkan_menu()` terlebih dahulu, lalu panggil `proses_pesanan()` agar pelanggan bisa melihat menu sebelum memesan.',
            tasks: [
              'Siapkan sebuah List berisi 3 nama minuman kafe.',
              'Buat function `tampilkan_menu()` yang mencetak seluruh daftar minuman menggunakan `for` loop, dan buat function `proses_pesanan()` yang meminta `input()` pelanggan lalu mengecek ketersediaannya menggunakan `if / else`.',
              'Panggil `tampilkan_menu()` terlebih dahulu diikuti `proses_pesanan()` pada bagian bawah kode.',
            ],
          },
        ],
      },
      {
        id: 'py-l7',
        label: 'Lesson 7',
        topic: 'One Liner, Scope, dan Function Parameter',
        posterHeadline: ['ONE LINER,', 'SCOPE &', 'PARAMETER'],
        description: [
          'Pelajari teknik meringkas kode dengan One Liner (Ternary Operator & List Comprehension), aturan ruang lingkup Global Scope dan Local Scope, serta cara merancang Function fleksibel menggunakan Parameter, Default Parameter, dan Keyword Argument.',
        ],
        articleBlocks: [
          {
            type: 'part',
            label: 'Part 1',
            title: 'One Liner',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu One Liner?',
          },
          {
            type: 'paragraph',
            text: 'Dalam Python, **One Liner** adalah teknik menulis sebuah logika kode yang biasanya memakan 3 sampai 5 baris menjadi hanya **1 baris saja**.',
          },
          {
            type: 'paragraph',
            text: 'Kegunaan utamanya adalah membuat kode terlihat lebih ringkas dan cepat ditulis untuk tugas-tugas sederhana. Programmer sering memakainya saat hanya ingin mengecek syarat singkat atau membuat List baru secara cepat.',
          },
          {
            type: 'paragraph',
            text: '**Tanpa One Liner (4 baris)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `umur = 18

if umur >= 17:
  tiket = "Dewasa"
else:
  tiket = "Anak"

print("Hasil biasa:", tiket)`,
            output: `Hasil biasa: Dewasa`,
          },
          {
            type: 'paragraph',
            text: '**Dengan One Liner (1 baris)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `umur = 18
tiket_cepat = "Dewasa" if umur >= 17 else "Anak"

print("Hasil one liner:", tiket_cepat)`,
            output: `Hasil one liner: Dewasa`,
          },
          {
            type: 'practice',
            id: 'py-l7-p1-cp1',
            language: 'python',
            prompt:
              'Tulis sebuah **One Liner Conditional** dalam 1 baris untuk menentukan status `suhu` (misalnya `"Panas" if suhu >= 30 else "Sejuk"`), lalu tampilkan hasilnya ke layar dengan `print()`!',
            starterCode: `suhu = 32\n`,
            check: {
              requireTernaryOneLiner: true,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Membedah Rumus One Liner',
          },
          {
            type: 'paragraph',
            text: 'Ada dua bentuk One Liner yang paling sering digunakan di Python.',
          },
          {
            type: 'subheading',
            text: 'Variasi 1: One Liner Conditional (Ternary Operator)',
          },
          {
            type: 'paragraph',
            text: 'Biasanya, kita menulis `if / else` dalam 4 baris. Dengan One Liner, kita bisa merangkumnya menjadi satu baris menggunakan format **Ternary Operator**.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus One Liner if/else:
# variable = nilai_jika_benar if kondisi else nilai_jika_salah

nilai = 80
status_cepat = "Lulus" if nilai >= 75 else "Remedial"

print(status_cepat)`,
            output: `Lulus`,
          },
          {
            type: 'paragraph',
            text: 'Cara membacanya sangat natural seperti bahasa Inggris: simpan `"Lulus"` **jika** `nilai >= 75`, **selain itu** simpan `"Remedial"`.',
          },
          {
            type: 'subheading',
            text: 'Variasi 2: One Liner List (List Comprehension)',
          },
          {
            type: 'paragraph',
            text: '**List Comprehension** adalah cara singkat membuat List baru dari sebuah perulangan `for` hanya dalam satu baris.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Rumus List Comprehension:
# list_baru = [aksi for item in data_awal]

angka = [1, 2, 3, 4]
hasil = [x * 10 for x in angka]

print(hasil)`,
            output: `[10, 20, 30, 40]`,
          },
          {
            type: 'paragraph',
            text: 'Python akan mengambil setiap item di dalam `angka` sebagai `x`, mengalikannya dengan `10`, lalu langsung memasukkannya ke dalam List `hasil`.',
          },
          {
            type: 'practice',
            id: 'py-l7-p1-cp2',
            language: 'python',
            prompt:
              'Gunakan **List Comprehension** (`[... for ... in ...]`) dalam 1 baris untuk mengalikan setiap angka di dalam `poin_awal` dengan `2`, lalu cetak List barunya menggunakan `print()`!',
            starterCode: `poin_awal = [5, 10, 15]\n`,
            check: {
              requireListComprehension: true,
              minPrintCalls: 1,
              mustIncludeOutput: ['[10, 20, 30]'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Apakah One Liner Lebih Baik dari Sintaks Biasa?',
          },
          {
            type: 'paragraph',
            text: 'Banyak pemula mengira semakin pendek kode, semakin hebat programmernya. Kenyataannya di dunia kerja, **tidak selalu seperti itu**.',
          },
          {
            type: 'paragraph',
            text: 'One Liner hanya lebih baik jika logikanya sangat pendek dan mudah dibaca dalam sekali lirik. Jika syaratnya terlalu panjang dan rumit, memaksakan One Liner justru membuat kode susah dipahami oleh dirimu sendiri maupun rekan timmu.',
          },
          {
            type: 'paragraph',
            text: '**One Liner yang terlalu dipaksakan (susah dibaca)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `nilai = 85
grade = "A" if nilai >= 90 else ("B" if nilai >= 80 else ("C" if nilai >= 70 else "D"))
print("Grade:", grade)`,
            output: `Grade: B`,
          },
          {
            type: 'paragraph',
            text: '**Sintaks biasa (jauh lebih nyaman dibaca tim)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `nilai = 85

if nilai >= 90:
  grade = "A"
elif nilai >= 80:
  grade = "B"
elif nilai >= 70:
  grade = "C"
else:
  grade = "D"

print("Grade:", grade)`,
            output: `Grade: B`,
          },
          {
            type: 'paragraph',
            text: 'Apakah tidak apa-apa jika tidak menggunakan One Liner? **Sangat tidak apa-apa.**',
          },
          {
            type: 'paragraph',
            text: 'Di dunia nyata, programmer profesional selalu mengutamakan kode yang **mudah dibaca (readable)** dibanding kode yang sekadar terlihat pendek. Gunakan One Liner hanya saat memang membuat kodemu lebih bersih.',
          },
          {
            type: 'practice',
            id: 'py-l7-p1-cp3',
            language: 'python',
            prompt:
              'One Liner bertumpuk di bawah ini terlalu dipaksakan dan sulit dibaca. Ubah menjadi struktur **`if / elif / else`** biasa yang rapi dan mudah dibaca tim, serta tetap tampilkan hasil `print("Rank:", rank)`!',
            starterCode: `level = 25\nrank = "Master" if level >= 30 else ("Pro" if level >= 20 else "Pemula")\nprint("Rank:", rank)`,
            check: {
              requireIfStatement: true,
              requireElifBranch: true,
              requireElseBranch: true,
              forbidTernaryOneLiner: true,
              minPrintCalls: 1,
              mustIncludeOutput: ['Pro'],
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 1',
            description:
              'Buka salah satu study case Part 1 untuk mempraktikkan One Liner Conditional dan List Comprehension di halaman workspace.',
            caseIds: ['py-l7-p1-c1', 'py-l7-p1-c2'],
          },
          {
            type: 'part',
            label: 'Part 2',
            title: 'Scope dalam Pemrograman',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu Scope?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **rumah** yang memiliki **ruang tamu** dan **kamar tidur pribadi**.',
          },
          {
            type: 'paragraph',
            text: 'Barang yang ditaruh di **ruang tamu** (seperti TV atau sofa) bisa dilihat dan dipakai oleh semua orang di dalam rumah. Sebaliknya, barang yang ada di dalam **kamar pribadimu** hanya bisa dipakai oleh orang yang sedang berada di dalam kamar itu saja.',
          },
          {
            type: 'paragraph',
            text: 'Dalam pemrograman, aturan wilayah tempat sebuah variable bisa dikenali dan diakses disebut **Scope** (Ruang Lingkup).',
          },
          {
            type: 'paragraph',
            text: 'Di Python, ada dua jenis Scope utama. **Global Scope** adalah variable yang dibuat di luar function (seperti ruang tamu), sehingga bisa dibaca dari mana saja. Sedangkan **Local Scope** adalah variable yang dibuat di dalam function (seperti kamar pribadi), yang hanya hidup dan bisa dipakai di dalam function itu saja.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# GLOBAL SCOPE (Ruang Tamu: bisa diakses dari mana saja)
barang_ruang_tamu = "Televisi"

def masuk_kamar():
  # LOCAL SCOPE (Kamar Pribadi: hanya bisa diakses di dalam function ini)
  barang_kamar = "Buku Harian"
  print("Di dalam kamar bisa lihat:", barang_ruang_tamu)
  print("Di dalam kamar bisa lihat:", barang_kamar)

masuk_kamar()
print("Di luar kamar bisa lihat:", barang_ruang_tamu)`,
            output: `Di dalam kamar bisa lihat: Televisi
Di dalam kamar bisa lihat: Buku Harian
Di luar kamar bisa lihat: Televisi`,
          },
          {
            type: 'practice',
            id: 'py-l7-p2-cp1',
            language: 'python',
            prompt:
              'Buatlah **1 Global Variable** di luar function dan **1 function `def`** yang memiliki **1 Local Variable** di dalamnya. Tampilkan kedua variable tersebut dengan `print()`, lalu panggil function-mu!',
            check: {
              minVariableAssignments: 2,
              minFunctionDefs: 1,
              minCustomFunctionCalls: 1,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kenapa Harus Mempelajari Scope?',
          },
          {
            type: 'paragraph',
            text: 'Mengetahui Scope menyelamatkanmu dari error yang membingungkan, seperti `NameError` saat kamu mencoba memanggil variable yang ternyata "terkunci" di dalam function lain.',
          },
          {
            type: 'paragraph',
            text: 'Selain itu, Scope menjaga keamanan data di program besar. Kamu bisa menggunakan nama variable sementara seperti `total` atau `hasil` di beberapa function berbeda tanpa takut isinya saling bertabrakan.',
          },
          {
            type: 'practice',
            id: 'py-l7-p2-cp2',
            language: 'python',
            prompt:
              'Kode di bawah ini mengalami `NameError` karena `bonus` berada di **Local Scope** `hitung_bonus()`, tetapi dipanggil dari luar function! Perbaiki wilayahnya (masukkan `print` ke dalam function atau pindahkan `bonus` ke Global Scope) agar mencetak `"Bonus kamu: 500"`.',
            starterCode: `def hitung_bonus():\n  bonus = 500\n\nhitung_bonus()\nprint("Bonus kamu:", bonus)`,
            check: {
              minFunctionDefs: 1,
              minCustomFunctionCalls: 1,
              minPrintCalls: 1,
              mustIncludeOutput: ['500'],
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Contoh Konsep Scope pada Kasus Berbeda',
          },
          {
            type: 'subheading',
            text: 'Kasus 1: Mengakses Global Variable dari dalam Function',
          },
          {
            type: 'paragraph',
            text: 'Variable yang dibuat di luar function bisa langsung dibaca dari dalam function. Biasanya, untuk data global yang nilainya tetap (konstanta), programmer menulis namanya dengan **HURUF KAPITAL**.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Global Scope (dibuat di luar function)
PAJAK = 2000

def hitung_total():
  # Bisa membaca PAJAK karena sifatnya Global
  harga = 15000
  print("Total bayar:", harga + PAJAK)

hitung_total()
print("Biaya pajak:", PAJAK)`,
            output: `Total bayar: 17000
Biaya pajak: 2000`,
          },
          {
            type: 'subheading',
            text: 'Kasus 2: Local Variable Tidak Bisa Dipanggil dari Luar',
          },
          {
            type: 'paragraph',
            text: 'Jika kamu membuat variable di dalam function, variable tersebut langsung hilang begitu function selesai dijalankan.',
          },
          {
            type: 'code',
            language: 'python',
            code: `def buat_rahasia():
  # Local Scope (hanya hidup di dalam buat_rahasia)
  kode_rahasia = "XYZ-99"
  print("Di dalam function:", kode_rahasia)

buat_rahasia()

# Jika kita coba panggil dari luar, akan terjadi Error:
# print(kode_rahasia) -> NameError: name 'kode_rahasia' is not defined`,
            output: `Di dalam function: XYZ-99`,
          },
          {
            type: 'subheading',
            text: 'Kasus 3: Nama Variable Sama, Wilayah Berbeda',
          },
          {
            type: 'paragraph',
            text: 'Karena wilayahnya terpisah, Local Variable tidak akan merusak nilai Global Variable meskipun namanya persis sama.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nama = "Alex"   # Global Variable

def sapa_tamu():
  nama = "Rina" # Local Variable (terpisah dari yang di luar)
  print("Di dalam function:", nama)

sapa_tamu()
print("Di luar function:", nama)`,
            output: `Di dalam function: Rina
Di luar function: Alex`,
          },
          {
            type: 'practice',
            id: 'py-l7-p2-cp3',
            language: 'python',
            prompt:
              'Gunakan Global Variable `PAJAK` di bawah ini di dalam **1 function `def` baru** yang memiliki Local Variable `harga`, jumlahkan `harga + PAJAK` lalu cetak hasilnya saat function dipanggil!',
            starterCode: `PAJAK = 3000\n`,
            check: {
              minVariableAssignments: 2,
              minFunctionDefs: 1,
              minCustomFunctionCalls: 1,
              minPrintCalls: 1,
              minOutputLines: 1,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 2',
            description:
              'Buka salah satu study case Part 2 untuk mempraktikkan pembagian Global Scope dan Local Scope di halaman workspace.',
            caseIds: ['py-l7-p2-c1', 'py-l7-p2-c2'],
          },
          {
            type: 'part',
            label: 'Part 3',
            title: 'Function Parameter',
          },
          {
            type: 'heading',
            number: '01',
            text: 'Kenapa Tidak Pakai Function Biasa Saja?',
          },
          {
            type: 'paragraph',
            text: 'Di Lesson 6, kita sudah bisa membuat function biasa tanpa isi di dalam tanda kurung `()`. Kamu mungkin bertanya, "Kenapa sekarang harus pakai parameter? Kok malah terasa makin ribet?"',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan kamu membuat game dengan 3 musuh berbeda: Goblin, Orc, dan Naga. Jika memakai function biasa, kamu terpaksa membuat 3 function terpisah padahal cara kerjanya sama persis.',
          },
          {
            type: 'paragraph',
            text: '**Tanpa Parameter (harus buat banyak function)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `def serang_goblin():
  print("Kamu menyerang Goblin!")

def serang_orc():
  print("Kamu menyerang Orc!")

serang_goblin()
serang_orc()`,
            output: `Kamu menyerang Goblin!
Kamu menyerang Orc!`,
          },
          {
            type: 'paragraph',
            text: '**Dengan Parameter (cukup 1 function untuk semua musuh)**',
          },
          {
            type: 'code',
            language: 'python',
            code: `def serang(musuh):
  print("Kamu menyerang", musuh + "!")

serang("Goblin")
serang("Orc")
serang("Naga")`,
            output: `Kamu menyerang Goblin!
Kamu menyerang Orc!
Kamu menyerang Naga!`,
          },
          {
            type: 'paragraph',
            text: 'Dengan **Parameter**, kamu cukup membuat **1 function saja** yang fleksibel dan bisa menerima data berbeda setiap kali dipanggil. Awalnya memang terasa menambah satu langkah, tapi di project nyata, ini justru menghemat ratusan baris kode.',
          },
          {
            type: 'practice',
            id: 'py-l7-p3-cp1',
            language: 'python',
            prompt:
              'Dua function di bawah ini masih dibuat terpisah padahal tugasnya sama. Gabungkan keduanya menjadi **1 function saja** yang memiliki **1 Parameter** (misalnya `def sapa(nama):`), lalu panggil minimal **2 kali** dengan nama berbeda!',
            starterCode: `def sapa_budi():\n  print("Halo, Budi!")\n\ndef sapa_sinta():\n  print("Halo, Sinta!")\n\nsapa_budi()\nsapa_sinta()`,
            check: {
              minFunctionDefs: 1,
              maxFunctionDefs: 1,
              minParameterizedFunctionParams: 1,
              minCustomFunctionCalls: 2,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '02',
            text: 'Membedah Istilah & Alur Kerja Parameter',
          },
          {
            type: 'paragraph',
            text: 'Ada dua istilah teknis utama yang harus kamu bedakan. **Parameter** adalah variable kosong (*placeholder*) yang ditulis di dalam `()` saat **membuat** function. Sedangkan **Argument** adalah nilai asli yang kamu kirimkan di dalam `()` saat **memanggil** function.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
# 'nama' dan 'damage' adalah PARAMETER (wadah penerima)
def serang_musuh(nama, damage):
  print("Kamu menyerang", nama, "sebesar", damage, "HP!")

# --- PEMANGGILAN FUNCTION ---
# "Goblin" dan 25 adalah ARGUMENT (data asli yang dikirim)
serang_musuh("Goblin", 25)
serang_musuh("Naga", 90)`,
            output: `Kamu menyerang Goblin sebesar 25 HP!
Kamu menyerang Naga sebesar 90 HP!`,
          },
          {
            type: 'paragraph',
            text: 'Saat `serang_musuh("Goblin", 25)` dipanggil, Python mengirim `"Goblin"` masuk ke dalam parameter `nama`, dan mengirim `25` masuk ke dalam parameter `damage`. Setelah itu, barulah kode di dalam function dijalankan menggunakan data tersebut.',
          },
          {
            type: 'subheading',
            text: 'Istilah Tambahan: Default Parameter & Keyword Argument',
          },
          {
            type: 'paragraph',
            text: '**Default Parameter** adalah nilai cadangan yang langsung dipasang di parameter. Jika saat memanggil function kamu lupa mengisi argument-nya, Python otomatis memakai nilai cadangan tersebut agar tidak error.',
          },
          {
            type: 'paragraph',
            text: '**Keyword Argument** adalah cara memanggil function dengan menyebutkan nama parameternya secara langsung, sehingga urutannya tidak masalah.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# 'diskon=0' adalah DEFAULT PARAMETER
def hitung_belanja(harga, diskon=0):
  total = harga - diskon
  print("Total yang harus dibayar:", total)

# Pemanggilan normal tanpa mengisi diskon (otomatis pakai 0)
hitung_belanja(50000)

# Pemanggilan menggunakan KEYWORD ARGUMENT
hitung_belanja(diskon=10000, harga=50000)`,
            output: `Total yang harus dibayar: 50000
Total yang harus dibayar: 40000`,
          },
          {
            type: 'practice',
            id: 'py-l7-p3-cp2',
            language: 'python',
            prompt:
              'Buatlah **1 function `def`** yang memiliki **2 Parameter**, dengan salah satunya memiliki **Default Parameter** (contoh: `diskon=0`). Panggil function tersebut **2 kali**: sekali tanpa mengisi parameter default-nya, dan sekali lagi dengan mengubah nilainya!',
            check: {
              minFunctionDefs: 1,
              minParameterizedFunctionParams: 2,
              requireDefaultParam: true,
              minCustomFunctionCalls: 2,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '03',
            text: 'Kombinasi dengan Konsep Lain',
          },
          {
            type: 'paragraph',
            text: 'Parameter menjadi sangat kuat saat digabungkan dengan `input()`, variable, dan `if / else`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# --- PEMBUATAN FUNCTION ---
def cek_kelulusan(nama_siswa, nilai):
  if nilai >= 75:
    print(nama_siswa, "dinyatakan LULUS.")
  else:
    print(nama_siswa, "perlu mengikuti remedial.")

# --- PEMANGGILAN FUNCTION ---
siswa = input("Masukkan nama siswa: ")
skor = int(input("Masukkan nilai ujian: "))

cek_kelulusan(siswa, skor)`,
            output: `Masukkan nama siswa: Raka
Masukkan nilai ujian: 88
Raka dinyatakan LULUS.`,
          },
          {
            type: 'paragraph',
            text: 'Program meminta ketikan pengguna lewat `input()` dan menyimpannya ke variable `siswa` dan `skor`. Kedua variable tersebut lalu dikirim sebagai argument ke function `cek_kelulusan()`. Di dalam function, parameter `nilai` langsung dicek oleh `if / else` untuk menentukan pesan yang dicetak.',
          },
          {
            type: 'practice',
            id: 'py-l7-p3-cp3',
            language: 'python',
            prompt:
              'Lengkapi function `cek_tiket(nama, umur)` di bawah ini menggunakan **`if / else`** (misalnya mengecek `umur >= 12`), ambil data dari pengguna menggunakan **`input()`**, lalu kirimkan ke `cek_tiket(...)` sebagai argument!',
            starterCode: `def cek_tiket(nama, umur):\n  `,
            check: {
              allowInput: true,
              minInputCalls: 1,
              minFunctionDefs: 1,
              minParameterizedFunctionParams: 2,
              requireIfStatement: true,
              requireElseBranch: true,
              minCustomFunctionCalls: 1,
              minPrintCalls: 2,
              minOutputLines: 2,
            },
          },
          {
            type: 'heading',
            number: '04',
            text: 'Gambaran Project Nyata yang Memakai Parameter',
          },
          {
            type: 'paragraph',
            text: 'Menguasai parameter membuat proses coding jauh lebih seru karena kamu tidak lagi membuat program yang kaku. Kamu sedang membangun "mesin" yang bisa memproses data apa pun yang masuk.',
          },
          {
            type: 'paragraph',
            text: 'Di aplikasi nyata, satu function berparameter bisa dipakai ratusan hingga jutaan kali setiap harinya untuk situasi yang berbeda. Berikut adalah tiga gambaran nyatanya.',
          },
          {
            type: 'subheading',
            text: '1. Sistem Pertarungan di Game RPG',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan game RPG yang memiliki 50 karakter dan 100 jenis monster. Setiap karakter punya kekuatan serangan yang berbeda, dan setiap monster punya pertahanan yang berbeda pula.',
          },
          {
            type: 'paragraph',
            text: 'Developer tidak mungkin membuat rumus hitung yang terpisah untuk setiap kombinasi karakter dan monster. Mereka cukup membuat satu function `hitung_damage(serangan, pertahanan)`. Kapan pun ada serangan terjadi di dalam game, komputer tinggal mengirim angka serangan dan pertahanan saat itu ke dalam function tersebut.',
          },
          {
            type: 'code',
            language: 'python',
            code: `def hitung_damage(serangan, pertahanan):
  damage = serangan - pertahanan
  print("Damage masuk:", damage)

# Pertarungan 1: Ksatria menyerang Goblin
hitung_damage(80, 20)

# Pertarungan 2: Penyihir menyerang Naga
hitung_damage(150, 90)`,
            output: `Damage masuk: 60
Damage masuk: 60`,
          },
          {
            type: 'subheading',
            text: '2. Perhitungan Ongkir di Aplikasi E-Commerce',
          },
          {
            type: 'paragraph',
            text: 'Saat kamu belanja online, berat paket dan jarak pengiriman setiap pembeli pasti berbeda-beda.',
          },
          {
            type: 'paragraph',
            text: 'Aplikasi seperti Shopee atau Tokopedia menggunakan satu function utama untuk menghitung biaya kirim. Parameter `berat_kg` dan `tarif_per_kg` membuat sistem bisa langsung menghitung total ongkir untuk paket sekecil casing HP maupun sebesar kulkas hanya dengan satu blok kode yang sama.',
          },
          {
            type: 'code',
            language: 'python',
            code: `def hitung_ongkir(berat_kg, tarif_per_kg):
  total = berat_kg * tarif_per_kg
  print("Total ongkir: Rp", total)

# Pembeli A di dalam kota
hitung_ongkir(2, 12000)

# Pembeli B di luar pulau
hitung_ongkir(5, 25000)`,
            output: `Total ongkir: Rp 24000
Total ongkir: Rp 125000`,
          },
          {
            type: 'subheading',
            text: '3. Fitur Kirim Pesan di Aplikasi Chat',
          },
          {
            type: 'paragraph',
            text: 'Di aplikasi seperti WhatsApp atau Discord, jutaan orang mengirim pesan dengan isi yang berbeda setiap detik.',
          },
          {
            type: 'paragraph',
            text: 'Di balik layar, tombol "Kirim" sebenarnya hanya memanggil satu function yang sama berulang kali, misalnya `kirim_pesan(pengirim, isi_pesan)`. Setiap kali ada orang menekan tombol kirim, aplikasi cukup memasukkan nama pengirim dan teks yang mereka ketik sebagai argument.',
          },
          {
            type: 'code',
            language: 'python',
            code: `def kirim_pesan(pengirim, isi_pesan):
  print(pengirim + ":", isi_pesan)

kirim_pesan("Alex", "Halo, jadi mabar malam ini?")
kirim_pesan("Rina", "Gas! Aku login jam 8 ya.")`,
            output: `Alex: Halo, jadi mabar malam ini?
Rina: Gas! Aku login jam 8 ya.`,
          },
          {
            type: 'paragraph',
            text: 'Dengan memahami parameter, kamu sudah mulai berpikir seperti developer sungguhan: membangun satu alat yang rapi, lalu memakainya untuk menyelesaikan banyak masalah sekaligus.',
          },
          {
            type: 'practice',
            id: 'py-l7-p3-cp4',
            language: 'python',
            prompt:
              'Tantangan penutup Lesson 7! Buatlah **1 function berparameter** (minimal **2 parameter**, bebas bertema Game RPG, E-Commerce, atau Chat), lalu panggil function tersebut **2 kali** dengan argument yang berbeda!',
            check: {
              minFunctionDefs: 1,
              minParameterizedFunctionParams: 2,
              minCustomFunctionCalls: 2,
              minPrintCalls: 1,
              minOutputLines: 2,
            },
          },
          {
            type: 'cases',
            title: 'Study Cases: Part 3',
            description:
              'Buka salah satu study case Part 3 untuk merancang function dinamis dengan Parameter, Default Parameter, dan Keyword Argument di halaman workspace.',
            caseIds: ['py-l7-p3-c1', 'py-l7-p3-c2'],
          },
        ],
        cases: [
          {
            id: 'py-l7-p1-c1',
            partLabel: 'Part 1',
            folderName: 'make-your-own-one-liner',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program singkat dengan tema bebas, misalnya mengecek apakah karakter game cukup kuat untuk melawan boss, atau mengecek apakah stok barang masih tersedia.',
            tasks: [
              'Siapkan variable kondisi awal sesuai tema pilihanmu.',
              'Gunakan **One Liner Conditional** (`if / else` 1 baris) untuk menentukan pesan statusnya.',
              'Cetak hasilnya ke layar terminal menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l7-p1-c2',
            partLabel: 'Part 1',
            folderName: 'konversi-harga-diskon',
            title: 'Study Case 2: Konversi Harga Diskon',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik toko aksesoris. Saya punya daftar harga awal dalam List: `[20000, 35000, 50000, 15000]`. Hari ini semua barang mendapat potongan harga langsung sebesar Rp5.000. Saya ingin membuat List baru berisi harga setelah diskon dengan kode yang singkat."*',
            },
            scenario:
              'Gunakan **List Comprehension** (One Liner `for`) untuk mengurangi setiap angka di dalam List awal dengan `5000`, lalu cetak List harga terbarunya ke layar.',
            tasks: [
              'Simpan daftar harga awal `[20000, 35000, 50000, 15000]` ke dalam sebuah List.',
              'Gunakan **List Comprehension** untuk membuat List baru yang mengurangi setiap harga awal dengan `5000`.',
              'Cetak List harga setelah diskon ke layar terminal menggunakan `print()`.',
            ],
          },
          {
            id: 'py-l7-p2-c1',
            partLabel: 'Part 2',
            folderName: 'make-your-own-scope-demo',
            title: 'Study Case 1: Make Your Own Program',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program dengan tema bebas (misalnya simulasi toko atau status game) yang menunjukkan perbedaan **Global Scope** dan **Local Scope**.',
            tasks: [
              'Buat **1 Global Variable** dengan huruf kapital (misalnya `DISKON = 5000` atau `BONUS_EXP = 50`) di luar function.',
              'Buat **1 function** yang memiliki **Local Variable** sendiri dan menggabungkannya dengan Global Variable tersebut, lalu panggil function-nya.',
              'Tambahkan komentar `#` untuk menandai mana bagian Global Scope dan mana bagian Local Scope.',
            ],
          },
          {
            id: 'py-l7-p2-c2',
            partLabel: 'Part 2',
            folderName: 'biaya-ongkir-tetap',
            title: 'Study Case 2: Biaya Ongkir Tetap',
            duration: '20 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya punya toko online lokal dengan tarif ongkir tetap sebesar `10000` untuk semua pesanan. Saya butuh dua function terpisah: `cek_pesanan_1()` untuk barang seharga `45000`, dan `cek_pesanan_2()` untuk barang seharga `80000`. Keduanya harus menambahkan ongkir tetap tersebut dan mencetak totalnya."*',
            },
            scenario:
              'Simpan `ONGKIR = 10000` di **Global Scope**. Buat kedua function tersebut dengan harga barang masing-masing sebagai **Local Variable**, lalu cetak hasil penjumlahannya dengan `ONGKIR`.',
            tasks: [
              'Simpan `ONGKIR = 10000` di **Global Scope** (di luar function).',
              'Buat function `cek_pesanan_1()` dengan Local Variable harga `45000` dan `cek_pesanan_2()` dengan Local Variable harga `80000` yang masing-masing menjumlahkannya dengan `ONGKIR`.',
              'Panggil kedua function tersebut agar total masing-masing pesanan tampil di layar.',
            ],
          },
          {
            id: 'py-l7-p3-c1',
            partLabel: 'Part 3',
            folderName: 'make-your-own-parameter-app',
            title: 'Study Case 1: Make Your Own Program',
            duration: '30 mins',
            mode: 'Solo',
            scenario:
              'Buat sebuah program bertema bebas yang memanfaatkan **Function Parameter** (misalnya kalkulator *damage* game, cek status kesehatan karakter, atau hitung patungan makan).',
            tasks: [
              'Buat **1 function** yang menerima minimal **2 parameter**, dengan salah satunya memiliki **Default Parameter**.',
              'Di dalam function tersebut, gunakan percabangan `if / else` untuk memproses parameter yang diterima.',
              'Ambil data dari pengguna menggunakan `input()`, lalu panggil function tersebut minimal **2 kali** (salah satunya menggunakan **Keyword Argument**).',
            ],
          },
          {
            id: 'py-l7-p3-c2',
            partLabel: 'Part 3',
            folderName: 'sistem-tiket-bioskop-dinamis',
            title: 'Study Case 2: Sistem Tiket Bioskop Dinamis',
            duration: '30 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pengelola bioskop. Saya butuh satu function bernama `pesan_tiket(nama, jumlah, harga=35000)` yang bisa menghitung total biaya tiket pelanggan. Jika jumlah tiket yang dibeli minimal 4 lembar, tampilkan pesan tambahan \'Kamu dapat bonus 1 Popcorn Gratis!\'. Panggil function tersebut dua kali: pertama untuk pelanggan biasa tanpa mengubah harga, dan kedua untuk pelanggan VIP dengan harga `50000`."*',
            },
            scenario:
              'Buat function `pesan_tiket` sesuai parameter dan nilai default di atas. Gunakan `if` di dalam function untuk mengecek bonus popcorn, lalu panggil function tersebut dua kali sesuai skenario pelanggan.',
            tasks: [
              'Buat function `pesan_tiket(nama, jumlah, harga=35000)` yang menghitung total biaya (`jumlah * harga`) dan menampilkannya ke layar.',
              'Tambahkan pengecekan `if jumlah >= 4:` di dalam function untuk mencetak pesan bonus `"Kamu dapat bonus 1 Popcorn Gratis!"`.',
              'Panggil `pesan_tiket` dua kali: pertama untuk pelanggan biasa tanpa mengubah harga default, dan kedua untuk pelanggan VIP dengan harga `50000`.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'python-gamedev',
    slug: 'python-game-dev',
    title: 'Python Game Dev',
    lessons: [
      {
        id: 'pg-l1',
        label: 'Lesson 1',
        topic: 'Game Loop & 60 FPS Canvas',
        posterHeadline: ['THE 60FPS', 'ARCADE', 'HEARTBEAT'],
        youtubeId: 'AY9MnQ4x3zk',
        description: [
          'Lesson 01.. Games never freeze waiting on text prompts—they run a continuous 60-frames-per-second heartbeat: poll input events, update coordinates, clear the canvas, and draw fresh shapes.',
          'Nail clean event handling and clock.tick(60) first, and every mechanic later builds on solid ground.',
        ],
        cases: [
          {
            id: 'pg-l1-c1',
            folderName: 'arena-palette-flip',
            title: '60 FPS Arena & Theme Switcher',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Open a rock-solid 60 FPS Pygame window with instant arena color-theme switching on keys 1, 2, and 3.',
            tasks: [
              'Initialize window, Clock(), and clean window-close handling.',
              'Swap background and court line colors on keys 1, 2, and 3.',
              'Draw a centered player block locked smoothly at 60 FPS.',
            ],
          },
          {
            id: 'pg-l1-c2',
            folderName: 'corner-bounce-logo',
            title: 'Bouncing Tile Corner Counter',
            duration: '20 mins',
            mode: 'Solo / Pair',
            scenario:
              'Bounce a retro tile diagonally around the screen, changing color on wall hits and celebrating exact corner hits.',
            tasks: [
              'Update (x, y) by velocity every frame and invert on wall bounce.',
              'Cycle tile color on every bounce.',
              'Count near-simultaneous X+Y corner bounces on screen.',
            ],
          },
        ],
      },
      {
        id: 'pg-l2',
        label: 'Lesson 2',
        topic: 'Player Movement & Feel',
        posterHeadline: ['SNAPPY', 'PLAYER', 'MOTION'],
        youtubeId: 'FfWpgLFMI7w',
        description: [
          'Lesson 02.. Arcade games live or die in the first three seconds of moving your character around. Held keys via get_pressed() paired with pygame.Rect clamping keep motion crisp and contained.',
          'Experiment with either a short dash burst or gentle ice-rink momentum so movement feels playful even in an empty room.',
        ],
        cases: [
          {
            id: 'pg-l2-c1',
            folderName: 'sprint-dash-arena',
            title: '4-Way Movement + Cooldown Dash',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Build 4-direction WASD/Arrow movement clamped inside the screen plus a Shift-key dash burst with a 2-second recharge.',
            tasks: [
              'Move smoothly in 4 directions and clamp with clamp_ip().',
              'Trigger a brief speed burst on Shift gated by a 2s cooldown.',
              'Shift character tint while dash is recharging.',
            ],
          },
          {
            id: 'pg-l2-c2',
            folderName: 'ice-drift-physics',
            title: 'Momentum & Friction Glider',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Replace instant stops with smooth acceleration and damping friction so the player skids gently around corners.',
            tasks: [
              'Accelerate velocity (vx, vy) up to a clean max speed.',
              'Multiply velocity by ~0.92 damping each frame.',
              'Rebound softly off arena borders.',
            ],
          },
        ],
      },
      {
        id: 'pg-l3',
        label: 'Lesson 3',
        topic: 'Collisions & Pickups',
        posterHeadline: ['HITBOXES,', 'LOOT &', 'TIMERS'],
        youtubeId: 'y9VG3Pztok8',
        description: [
          'Lesson 03.. Collisions turn moving rectangles into an actual game with stakes. Rect.colliderect() checks overlaps in a single line, while non-blocking millisecond timers add urgency.',
          'Keep spawned pickups padded away from walls and away from the player’s current hitbox so points always feel earned.',
        ],
        cases: [
          {
            id: 'pg-l3-c1',
            folderName: 'vanishing-coins',
            title: '4-Second Vanishing Coin Dash',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Golden coins pop up in random spots and disappear if you do not reach them within 4 seconds.',
            tasks: [
              'Detect colliderect hits and respawn coins safely.',
              'Draw a shrinking countdown bar above the active coin.',
              'Award bonus points for 5 consecutive grabs without a miss.',
            ],
          },
          {
            id: 'pg-l3-c2',
            folderName: 'moving-hill-zone',
            title: 'Shrinking Safe-Zone Capture',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'A glowing zone relocates every 5 seconds—your score ticks upward only while standing inside it.',
            tasks: [
              'Check continuous player-vs-zone overlap each frame.',
              'Teleport and slightly shrink the zone on each shift.',
              'Show a 30-second round clock and final score.',
            ],
          },
        ],
      },
      {
        id: 'pg-l4',
        label: 'Lesson 4',
        topic: 'Spawners & Obstacles',
        posterHeadline: ['WAVES,', 'HAZARDS &', 'DODGING'],
        youtubeId: 'Q-__8Xw9KTM',
        description: [
          'Lesson 04.. Spawners breathe life into an arena by managing a list of active obstacle Rects, adding new hazards on a beat, and pruning off-screen ones immediately.',
          'Nudge speed upward every ten seconds so early moments teach the rhythm and late moments test reflexes.',
        ],
        cases: [
          {
            id: 'pg-l4-c1',
            folderName: 'falling-syntax-bugs',
            title: 'Dodge the Falling Syntax Bugs',
            duration: '30 mins',
            mode: 'Solo / Pair',
            scenario:
              'Weave horizontally at the bottom of the screen while red bug blocks rain down faster every 10 seconds.',
            tasks: [
              'Spawn falling bug Rects at random X positions on a timer.',
              'Remove off-screen blocks and ramp fall speed smoothly.',
              'Show survival timer and instant R-key restart on hit.',
            ],
          },
          {
            id: 'pg-l4-c2',
            folderName: 'four-lane-crosser',
            title: '4-Lane Laser Traffic Crosser',
            duration: '30 mins',
            mode: 'Solo / Pair',
            scenario:
              'Dash from bottom to top across 4 horizontal hazard lanes moving in alternating directions.',
            tasks: [
              'Move obstacles across 4 lanes with alternating speeds.',
              'Score +1 and reset to bottom each time the top safe strip is reached.',
              'Speed lanes up slightly after every crossing.',
            ],
          },
        ],
      },
      {
        id: 'pg-l5',
        label: 'Lesson 5',
        topic: 'Projectiles & Waves',
        posterHeadline: ['LASERS,', 'AIMING &', 'WAVES'],
        youtubeId: 'PVYKRMz999Y',
        description: [
          'Lesson 05.. Projectiles are simply fast lists moving in the opposite direction: spawn bolts from the ship, advance them each tick, and test bolt-vs-target collisions cleanly.',
          'Always gate shots with a short fire-rate cooldown so every press feels intentional.',
        ],
        cases: [
          {
            id: 'pg-l5-c1',
            folderName: 'one-button-defender',
            title: 'One-Button Space Laser Ship',
            duration: '30 mins',
            mode: 'Solo / Pair',
            scenario:
              'Your ship auto-glides horizontally; tapping Spacebar flips drift direction and fires a bolt upward.',
            tasks: [
              'Flip horizontal drift and spawn a cooldown-gated bolt on Space.',
              'Remove hit targets and spawn a faster wave once cleared.',
              'Trigger Game Over if an enemy reaches the bottom line.',
            ],
          },
          {
            id: 'pg-l5-c2',
            folderName: 'mouse-turret-pop',
            title: '360° Mouse Turret Defender',
            duration: '30 mins',
            mode: 'Pair',
            scenario:
              'Aim a center turret toward the mouse cursor and pop drifting orbs before they touch the core.',
            tasks: [
              'Normalize direction vector from center toward mouse position.',
              'Fire pellets along that vector on click.',
              'Track cleared orbs and shot accuracy.',
            ],
          },
        ],
      },
      {
        id: 'pg-l6',
        label: 'Lesson 6',
        topic: 'States, Score & Juice',
        posterHeadline: ['STATES,', 'JUICE &', 'POWERUPS'],
        youtubeId: 'LH8WgrUWG_I',
        description: [
          'Lesson 06.. Separating MENU, PLAY, and WIN states turns a prototype into a real game you can hand to a friend. Write one clean reset_match() function so rematches take a single keypress.',
          'Add one wild mid-match twist—like a mystery court pickup—to make classmates cheer.',
        ],
        cases: [
          {
            id: 'pg-l6-c1',
            folderName: 'pong-mystery-orb',
            title: '2-Player Pong + Wild Power-Up',
            duration: '30 mins',
            mode: 'Pair',
            scenario:
              'Build 2-player Pong with Title/Winner screens and a mystery mid-court orb every 12 seconds.',
            tasks: [
              'Switch cleanly between MENU, PLAY, and first-to-5 WIN states.',
              'Trigger giant paddle or turbo ball when the orb is hit.',
              'Display live score and active effect timer.',
            ],
          },
          {
            id: 'pg-l6-c2',
            folderName: 'combo-brick-breaker',
            title: 'Multi-Hit Combo Breakout',
            duration: '30 mins',
            mode: 'Solo / Pair',
            scenario:
              'Clear 3 rows of 1-HP and 2-HP bricks where consecutive hits before touching the paddle build a score multiplier.',
            tasks: [
              'Color bricks by remaining HP and bounce ball cleanly.',
              'Increment combo multiplier on consecutive brick hits.',
              'Show Victory or Retry screen cleanly.',
            ],
          },
        ],
      },
      {
        id: 'pg-l7',
        label: 'Lesson 7',
        topic: 'Arcade Showcase',
        posterHeadline: ['INSIDE', 'THE GAME', 'SHOWCASE'],
        youtubeId: 'i6xMBig-pP4',
        description: [
          'Lesson 07.. Scope small and polish high! A tight 60-second arcade game with snappy controls, clear visual feedback, and instant rematch beats a sprawling unfinished epic every time.',
          'Pick a showcase brief, tune the feel early, and let a classmate playtest without explaining the keys verbally.',
        ],
        cases: [
          {
            id: 'pg-l7-c1',
            folderName: 'boss-arena-60s',
            title: '60-Second Boss Arena',
            duration: '40 mins',
            mode: 'Pair / Group',
            scenario:
              'Survive and defeat a central boss that alternates between two telegraphed hazard patterns.',
            tasks: [
              'Design 2 readable boss attack phases with warning cues.',
              'Render player HP and boss health bar clearly.',
              'Save best clear time across rematches.',
            ],
          },
          {
            id: 'pg-l7-c2',
            folderName: 'coop-core-shield',
            title: '2-Player Co-Op Core Defender',
            duration: '40 mins',
            mode: 'Pair / Group',
            scenario:
              'Two players team up to defend a central core for 60 seconds—one blocking meteors, one firing.',
            tasks: [
              'Wire WASD and Arrow controls for two distinct roles.',
              'Escalate incoming waves over a 60s countdown.',
              'Celebrate team survival or display wave reached.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'js-dev',
    slug: 'javascript-developer',
    title: 'JavaScript Developer',
    lessons: [
      {
        id: 'js-l1',
        label: 'Lesson 1',
        topic: 'DOM & Click State',
        posterHeadline: ['LIVING', 'DOM &', 'EVENTS'],
        youtubeId: 'y17RuWkWdn8',
        description: [
          'Lesson 01.. JavaScript turns quiet HTML into a living interface. Keep your real state in plain JS variables—never scrape numbers back out of innerText—and funnel updates through one tiny render() function.',
          'That single pattern keeps text, colors, and disabled buttons 100% in sync.',
        ],
        cases: [
          {
            id: 'js-l1-c1',
            folderName: 'workshop-seat-counter',
            title: 'Live Workshop Seat Counter',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Track live event check-ins with color status shifts near capacity and an automatic lock once full.',
            tasks: [
              'Wire +1, -1, and Reset clamped between 0 and maxSeats.',
              'Shift status from Open to Almost Full to Sold Out.',
              'Disable +1 automatically at max capacity.',
            ],
          },
          {
            id: 'js-l1-c2',
            folderName: 'id-card-customizer',
            title: 'Live Student Badge Customizer',
            duration: '20 mins',
            mode: 'Solo / Pair',
            scenario:
              'Mirror typed name, color swatch clicks, and dark/light theme toggles onto a badge card in real time.',
            tasks: [
              'Update preview text live on input with a clean fallback.',
              'Switch accent theme across 4 color swatches.',
              'Toggle dark/light mode via classList.',
            ],
          },
        ],
      },
      {
        id: 'js-l2',
        label: 'Lesson 2',
        topic: 'Forms & Dynamic Lists',
        posterHeadline: ['FORMS,', 'INPUTS &', 'LISTS'],
        youtubeId: 'hdI2bqOjy3c',
        description: [
          'Lesson 02.. Wrapping inputs inside a real <form> gives users natural Enter-key submission for free—just call e.preventDefault() so the page stays put.',
          'Trim inputs, block empty or duplicate entries politely, and render safely using textContent.',
        ],
        cases: [
          {
            id: 'js-l2-c1',
            folderName: 'team-group-shuffler',
            title: 'Classroom Team Randomizer',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Add student names, pick group size, and shuffle everyone into balanced random project teams.',
            tasks: [
              'Reject blank or duplicate names cleanly.',
              'Shuffle array randomly and split into groups of size N.',
              'Render numbered team lists into the page.',
            ],
          },
          {
            id: 'js-l2-c2',
            folderName: 'lecture-qa-upvotes',
            title: 'Live Q&A Upvote Queue',
            duration: '25 mins',
            mode: 'Pair',
            scenario:
              'Let classmates post lecture questions and upvote the ones they want answered first.',
            tasks: [
              'Append new questions starting at 1 vote.',
              'Re-sort questions live from highest votes to lowest.',
              'Support marking answered items resolved.',
            ],
          },
        ],
      },
      {
        id: 'js-l3',
        label: 'Lesson 3',
        topic: 'Timers & Intervals',
        posterHeadline: ['CLOCKS,', 'STATE &', 'RHYTHM'],
        youtubeId: 'MCi6AZMkxcU',
        description: [
          'Lesson 03.. Every developer hits the double-speed timer bug once—clicking Start twice without checking if an interval is already running. Guarding timerId !== null keeps clocks rock solid.',
          'Use String(n).padStart(2, "0") for crisp digital clock strings and mirror active time into document.title.',
        ],
        cases: [
          {
            id: 'js-l3-c1',
            folderName: 'pomodoro-vibe-clock',
            title: 'Focus Pomodoro + Tab Title Sync',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Build a clean 25:00 Focus / 05:00 Break timer with safe interval guards and live browser-tab countdown.',
            tasks: [
              'Wire Start, Pause, and Reset without stacked intervals.',
              'Switch between Focus and Break themes cleanly.',
              'Sync mm:ss live into document.title.',
            ],
          },
          {
            id: 'js-l3-c2',
            folderName: 'demo-pitch-timer',
            title: '3-Minute Demo Pitch Stopwatch',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Keep student demos on schedule with a bold 3-minute countdown, 30-second warning tint, and Spacebar toggle.',
            tasks: [
              'Count down from 03:00 with a final-30s visual cue.',
              'Log checkpoint splits on button press.',
              'Toggle pause/resume via Spacebar.',
            ],
          },
        ],
      },
      {
        id: 'js-l4',
        label: 'Lesson 4',
        topic: 'Keyboard & Audio',
        posterHeadline: ['KEYS,', 'SOUND &', 'MOTION'],
        youtubeId: 'VuN8qwZoego',
        description: [
          'Lesson 04.. Keyboard listeners make web apps feel instant and tactile. Check if (e.repeat) return on keydown so holding a key does not machine-gun events, and clear active states cleanly on keyup.',
          'Route both mouse clicks and keypresses through one shared trigger function.',
        ],
        cases: [
          {
            id: 'js-l4-c1',
            folderName: 'lofi-beat-pad',
            title: 'Keyboard Lo-Fi Beat Pad',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Map keys A-S-D-F-J-K to visual beat pads that play Web Audio synth tones and replay short loops.',
            tasks: [
              'Trigger pad highlight and tone via click or keydown.',
              'Release active styles cleanly on keyup.',
              'Record and replay the last 8 hits using timestamps.',
            ],
          },
          {
            id: 'js-l4-c2',
            folderName: 'code-sprint-typer',
            title: 'Code Snippet WPM Sprint',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Color characters of a short code line as the student types and report final WPM and accuracy.',
            tasks: [
              'Start timing automatically on the first keystroke.',
              'Highlight matched vs mistyped characters live.',
              'Compute WPM and accuracy at line completion.',
            ],
          },
        ],
      },
      {
        id: 'js-l5',
        label: 'Lesson 5',
        topic: 'Array Methods & Search',
        posterHeadline: ['FILTER,', 'MAP &', 'REDUCE'],
        youtubeId: 'R8rmfD9Y5-c',
        description: [
          'Lesson 05.. Declarative array methods—filter, map, and reduce—let you search catalogs, tally quiz streaks, and slice views without ever mutating your original source array.',
          'Derive filtered lists fresh inside render() so clearing a search restores everything instantly.',
        ],
        cases: [
          {
            id: 'js-l5-c1',
            folderName: 'classroom-quiz-card',
            title: 'Interactive Quiz & Streak Card',
            duration: '25 mins',
            mode: 'Group / Pair',
            scenario:
              'Render quiz rounds from an object array with instant feedback, answer locking, and streak tracking.',
            tasks: [
              'Render question and choices dynamically from data.',
              'Lock buttons after selection and update combo streak.',
              'Display final score summary with a clean Play Again reset.',
            ],
          },
          {
            id: 'js-l5-c2',
            folderName: 'resource-live-finder',
            title: 'Instant Study Resource Finder',
            duration: '20 mins',
            mode: 'Solo / Pair',
            scenario:
              'Combine live keyword typing with topic chips to filter a list of 12 study resources.',
            tasks: [
              'Filter by both search query and active topic tag.',
              'Show a live result count line.',
              'Provide a one-click Clear Filters reset on zero matches.',
            ],
          },
        ],
      },
      {
        id: 'js-l6',
        label: 'Lesson 6',
        topic: 'LocalStorage Persistence',
        posterHeadline: ['STATE', 'THAT', 'STAYS'],
        youtubeId: 'GihQAC1I39Q',
        description: [
          'Lesson 06.. Refreshing the tab should never wipe a user’s work. JSON.stringify and JSON.parse paired with localStorage turn transient pages into dependable daily tools.',
          'Wrap JSON.parse inside try / catch so malformed storage keys gracefully fall back to a clean array.',
        ],
        cases: [
          {
            id: 'js-l6-c1',
            folderName: 'club-budget-sheet',
            title: 'Persistent Club Expense Sheet',
            duration: '25 mins',
            mode: 'Solo / Pair',
            scenario:
              'Log club expenses by category, compute live totals, and keep everything intact across reloads.',
            tasks: [
              'Add and remove items with live subtotal updates.',
              'Filter visible items by category tag.',
              'Save and hydrate automatically from localStorage.',
            ],
          },
          {
            id: 'js-l6-c2',
            folderName: 'weekly-habit-grid',
            title: '7-Day Study Habit Checksheet',
            duration: '20 mins',
            mode: 'Solo',
            scenario:
              'Check off Mon–Sun study habits with live weekly completion % persisted in the browser.',
            tasks: [
              'Toggle daily checks per habit and compute completion %.',
              'Persist state cleanly across browser restarts.',
              'Include a New Week reset that clears checks while keeping habits.',
            ],
          },
        ],
      },
      {
        id: 'js-l7',
        label: 'Lesson 7',
        topic: 'Async Fetch & Web App',
        posterHeadline: ['INSIDE', 'THE WEB', 'STUDIO'],
        youtubeId: 'cuEtnrL9-H0',
        description: [
          'Lesson 07.. Async fetch() connects your interface to live data across the web. Because campus Wi-Fi drops and endpoints fail, always pair requests with clear loading states, res.ok checks, and calm offline fallbacks.',
          'Combine live data, localStorage, and clean typography into one personal web tool you would actually keep open.',
        ],
        cases: [
          {
            id: 'js-l7-c1',
            folderName: 'study-desk-widget',
            title: 'Personal Study Desk Page',
            duration: '35 mins',
            mode: 'Pair / Group',
            scenario:
              'Combine a live clock, persistent top-3 study priorities, and an async quote/weather fetch with graceful fallback.',
            tasks: [
              'Fetch JSON with loading cue, res.ok check, and offline fallback.',
              'Persist daily top-3 tasks in localStorage.',
              'Keep the interface calm, fast, and uncluttered.',
            ],
          },
          {
            id: 'js-l7-c2',
            folderName: 'flashcard-mastery',
            title: 'Keyboard Flashcard Deck',
            duration: '35 mins',
            mode: 'Pair / Group',
            scenario:
              'Load a JSON flashcard deck, flip cards with Spacebar, and save Got It vs Review progress locally.',
            tasks: [
              'Load deck data asynchronously with clean error handling.',
              'Flip with Spacebar and rate mastery via keyboard or click.',
              'Filter to Review-only cards and persist progress.',
            ],
          },
        ],
      },
      {
        id: 'js-l12',
        label: 'Lesson 12',
        topic: 'JavaScript Function: Parameter & Argument',
        posterHeadline: ['FUNCTION:', 'PARAMETER', '& ARGUMENT'],
        description: [
          'Pelajari cara merancang function yang dinamis menggunakan parameter dan argument, prinsip DRY, serta kombinasinya dengan variable dan conditional.',
        ],
        articleBlocks: [
          {
            type: 'heading',
            number: '01',
            text: 'Apa itu Parameter & Argument?',
          },
          {
            type: 'paragraph',
            text: 'Bayangkan sebuah **blender**.',
          },
          {
            type: 'paragraph',
            text: '**Parameter** adalah wadah kosongnya, yaitu tempat yang sudah kamu siapkan saat merancang *function*.',
          },
          {
            type: 'paragraph',
            text: 'Sedangkan **Argument** adalah buah asli yang kamu masukkan saat *function* itu dipanggil, seperti mangga, stroberi, atau alpukat.',
          },
          {
            type: 'paragraph',
            text: 'Secara teknis, parameter ditulis di dalam tanda kurung `()` saat **membuat** *function*. Sementara itu, argument dikirim di dalam `()` saat **memanggil** *function*.',
          },
          {
            type: 'code',
            language: 'javascript',
            code: `// 'nama' adalah PARAMETER (wadah kosong)
function sapa(nama) {
  console.log("Halo, " + nama + "! Selamat datang.");
}

// "Alex" dan "Rina" adalah ARGUMENT (nilai asli)
sapa("Alex");
sapa("Rina");`,
            output: `Halo, Alex! Selamat datang.
Halo, Rina! Selamat datang.`,
          },
          {
            type: 'heading',
            number: '02',
            text: 'Kenapa Ini Penting di Dunia Coding?',
          },
          {
            type: 'paragraph',
            text: 'Di dunia nyata, data selalu berubah. Mulai dari total belanja, *damage* di dalam game, sampai nama pengguna yang sedang login. Tanpa parameter, kamu terpaksa membuat banyak *function* yang isinya hampir sama persis.',
          },
          {
            type: 'paragraph',
            text: 'Dengan parameter, kamu menerapkan prinsip **DRY (Don\'t Repeat Yourself)**. Cukup tulis satu *function* yang rapi, lalu pakai berkali-kali untuk data apa pun.',
          },
          {
            type: 'paragraph',
            text: 'Jika suatu hari rumusnya berubah, kamu hanya perlu memperbaikinya di satu tempat saja.',
          },
          {
            type: 'heading',
            number: '03',
            text: 'Normal Function vs. Parameterized Function',
          },
          {
            type: 'paragraph',
            text: '*Normal function* bersifat statis karena datanya terkunci di dalam kode. Bentuk ini hanya cocok untuk aksi tetap, seperti mencetak garis pembatas atau pesan pembuka yang tidak pernah berubah.',
          },
          {
            type: 'paragraph',
            text: 'Sebaliknya, *parameterized function* jauh lebih efisien untuk mengolah data yang dinamis.',
          },
          {
            type: 'code',
            language: 'javascript',
            code: `// Normal Function: harus bikin baru tiap ada user baru
function sapaBudi() {
  console.log("Halo Budi");
}
function sapaSiti() {
  console.log("Halo Siti");
}

// Parameterized Function: cukup 1 function untuk semua
function sapaUser(nama) {
  console.log("Halo " + nama);
}

sapaUser("Budi");
sapaUser("Siti");`,
            output: `Halo Budi
Halo Siti`,
          },
          {
            type: 'heading',
            number: '04',
            text: 'Kombinasi dengan Variable & Conditional',
          },
          {
            type: 'subheading',
            text: 'Mengirim Variable sebagai Argument',
          },
          {
            type: 'paragraph',
            text: 'Kamu tidak harus selalu mengetik nilai secara langsung saat memanggil *function*. Data bisa disimpan di dalam `variable` terlebih dahulu, lalu dikirim sebagai *argument*.',
          },
          {
            type: 'code',
            language: 'javascript',
            code: `let playerName = "Alex";
let playerScore = 85;

function tampilkanSkor(nama, skor) {
  console.log(nama + " mendapatkan skor: " + skor);
}

tampilkanSkor(playerName, playerScore);`,
            output: `Alex mendapatkan skor: 85`,
          },
          {
            type: 'subheading',
            text: 'Menggunakan Parameter di dalam Conditional',
          },
          {
            type: 'paragraph',
            text: 'Parameter juga bisa langsung dipakai untuk mengambil keputusan menggunakan `if / else` di dalam *function*.',
          },
          {
            type: 'code',
            language: 'javascript',
            code: `function cekKelulusan(nama, nilai) {
  if (nilai >= 75) {
    console.log(nama + " dinyatakan LULUS.");
  } else {
    console.log(nama + " perlu mengikuti remedial.");
  }
}

let nilaiSiswa = 60;
cekKelulusan("Rina", nilaiSiswa);`,
            output: `Rina perlu mengikuti remedial.`,
          },
        ],
        cases: [
          {
            id: 'js-l12-c1',
            folderName: 'make-your-own-program',
            title: 'Study Case 1: Make Your Own Program',
            duration: '30 mins',
            mode: 'Solo',
            scenario:
              'Bangun sebuah program dengan tema bebas sesuai minatmu. Kamu bisa membuat *Mini RPG Battle*, kalkulator tabungan, kuis interaktif, atau sistem antrean.',
            tasks: [
              'Pastikan programmu memiliki minimal satu `while` loop agar bisa berjalan berulang, serta dua `variable` untuk menyimpan data yang berubah.',
              'Selain itu, buat minimal satu `function` dengan dua `parameter` yang diproses menggunakan `if / else` di dalamnya.',
            ],
          },
          {
            id: 'js-l12-c2',
            folderName: 'kasir-toko-buku',
            title: 'Study Case 2: Kasir Toko Buku',
            duration: '25 mins',
            mode: 'Solo / Pair',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya pemilik toko buku dan butuh program kasir sederhana. Setiap pelanggan beli dengan harga dan jumlah berbeda. Kalau dia **member**, kasih diskon **10%**. Kalau total belanjanya di atas **Rp100.000**, tampilkan pesan bahwa dia dapat bonus pembatas buku."*',
            },
            scenario:
              'Karena harga, jumlah, dan status member selalu berubah, jadikan ketiganya sebagai parameter dalam *function* `hitungBelanja(harga, jumlah, isMember)`.',
            tasks: [
              'Buat *function* `hitungBelanja(harga, jumlah, isMember)` dengan harga, jumlah, dan status member sebagai parameter.',
              'Simpan data pelanggan ke dalam `variable`, lalu gunakan `if / else` di dalam *function* untuk mengatur diskon dan bonusnya.',
              'Panggil *function* tersebut minimal **3 kali** dengan skenario pelanggan yang berbeda.',
            ],
          },
          {
            id: 'js-l12-c3',
            folderName: 'sistem-pengiriman-paket',
            title: 'Study Case 3: Sistem Pengiriman Paket',
            duration: '25 mins',
            mode: 'Solo',
            quote: {
              label: 'Permintaan Klien',
              text: '*"Saya mengelola jasa ekspedisi. Kadang admin lupa memasukkan biaya asuransi saat menghitung ongkir, akhirnya hasil perhitungan jadi `NaN`. Saya mau kalau biaya asuransi tidak diisi, otomatis dianggap `0`. Selain itu, gimana caranya kalau saya mau memasukkan daftar isi paket yang jumlah barangnya bisa 1, 3, atau 10 sekaligus?"*',
            },
            scenario:
              'Cari tahu secara mandiri cara kerja **Default Parameter** melalui dokumentasi JavaScript seperti MDN atau W3Schools. Kamu juga bisa mengeksplorasi **Rest Parameter** sebagai tantangan tambahan.',
            tasks: [
              'Eksplorasi cara kerja **Default Parameter** (dan **Rest Parameter** sebagai tantangan tambahan) melalui dokumentasi JavaScript seperti MDN atau W3Schools.',
              'Buat sebuah *function* hitung ongkir menggunakan **Default Parameter** agar tidak error saat biaya asuransi dikosongkan.',
              'Di akhir kode, tulis penjelasan singkat maksimal 2 kalimat di dalam komentar tentang cara kerja **Default Parameter** dengan bahasamu sendiri.',
            ],
          },
        ],
      },
    ],
  },
];
