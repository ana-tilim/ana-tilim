/**
 * Words for "Build a Word". The learner sees the picture and taps letter tiles into the right
 * order.
 *
 * - `tiles`: the word split into letters, in reading order. Joining them must equal `word`
 *   exactly (checked by a dev-time warning below). A vowel at the START of a word uses its
 *   initial form from alphabet.js (ئا ئە ئو ئۇ ئۆ ئۈ ئې ئى); vowels later in the word use the plain
 *   form (ا ە و ۇ ۆ ۈ ې ى). Use 3 or more tiles so there is something to arrange.
 * - `image`: emoji for now. For a real picture add `imageSrc: '/images/mirror.png'` (file in
 *   src/public/images/); the activity prefers `imageSrc` when present.
 *
 * SAMPLE DATA: please have a native speaker verify spellings and letter splits.
 */
export const buildWords = [
  { image: '🪞', word: 'ئەينەك', latin: 'eynek', en: 'mirror', tiles: [ 'ئە', 'ي', 'ن', 'ە', 'ك' ] },
  { image: '🍇', word: 'ئۈزۈم', latin: 'üzüm', en: 'grapes', tiles: [ 'ئۈ', 'ز', 'ۈ', 'م' ] },
  { image: '🐻', word: 'ئېيىق', latin: 'éyiq', en: 'bear', tiles: [ 'ئې', 'ي', 'ى', 'ق' ] },
  { image: '👶', word: 'بالا', latin: 'bala', en: 'child', tiles: [ 'ب', 'ا', 'ل', 'ا' ] },
  { image: '🐸', word: 'پاقا', latin: 'paqa', en: 'frog', tiles: [ 'پ', 'ا', 'ق', 'ا' ] },
  { image: '⛰️', word: 'تاغ', latin: 'tagh', en: 'mountain', tiles: [ 'ت', 'ا', 'غ' ] },
  { image: '🍵', word: 'چاي', latin: 'chay', en: 'tea', tiles: [ 'چ', 'ا', 'ي' ] },
  { image: '✉️', word: 'خەت', latin: 'xet', en: 'letter', tiles: [ 'خ', 'ە', 'ت' ] },
  { image: '🌳', word: 'دەرەخ', latin: 'derex', en: 'tree', tiles: [ 'د', 'ە', 'ر', 'ە', 'خ' ] },
  { image: '🎨', word: 'رەڭ', latin: 'reng', en: 'color', tiles: [ 'ر', 'ە', 'ڭ' ] },
  { image: '📰', word: 'ژۇرنال', latin: 'zhurnal', en: 'magazine', tiles: [ 'ژ', 'ۇ', 'ر', 'ن', 'ا', 'ل' ] },
  { image: '🏙️', word: 'شەھەر', latin: 'sheher', en: 'city', tiles: [ 'ش', 'ە', 'ھ', 'ە', 'ر' ] },
  { image: '🐘', word: 'پىل', latin: 'pil', en: 'elephant', tiles: [ 'پ', 'ى', 'ل' ] },
  { image: '🐑', word: 'قوي', latin: 'qoy', en: 'sheep', tiles: [ 'ق', 'و', 'ي' ] },
  { image: '📖', word: 'كىتاب', latin: 'kitab', en: 'book', tiles: [ 'ك', 'ى', 'ت', 'ا', 'ب' ] },
  { image: '🌸', word: 'گۈل', latin: 'gül', en: 'flower', tiles: [ 'گ', 'ۈ', 'ل' ] },
  { image: '🐱', word: 'مۈشۈك', latin: 'müshük', en: 'cat', tiles: [ 'م', 'ۈ', 'ش', 'ۈ', 'ك' ] },
  { image: '🫓', word: 'نان', latin: 'nan', en: 'bread', tiles: [ 'ن', 'ا', 'ن' ] },
  { image: '🍯', word: 'ھەسەل', latin: 'hesel', en: 'honey', tiles: [ 'ھ', 'ە', 'س', 'ە', 'ل' ] },
  { image: '⏰', word: 'ۋاقىت', latin: 'waqit', en: 'time', tiles: [ 'ۋ', 'ا', 'ق', 'ى', 'ت' ] },
  { image: '⭐', word: 'يۇلتۇز', latin: 'yultuz', en: 'star', tiles: [ 'ي', 'ۇ', 'ل', 'ت', 'ۇ', 'ز' ] },
  { image: '🦆', word: 'ئۆردەك', latin: 'ördek', en: 'duck', tiles: [ 'ئۆ', 'ر', 'د', 'ە', 'ك' ] },
]

if (import.meta.env?.DEV) {
  for (const w of buildWords) {
    if (w.tiles.join('') !== w.word) {
      console.warn(`buildWords: tiles for "${w.en}" don't join to the word`, w.tiles.join(''), w.word)
    }
    if (w.tiles.length < 3) {
      console.warn(`buildWords: "${w.en}" has fewer than 3 tiles`)
    }
  }
}
