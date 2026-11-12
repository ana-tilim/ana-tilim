/**
 * Words for the Picture Quiz. Each word is shown as a picture; the learner picks the letter it
 * starts with.
 *
 * - `image`: emoji for now. To use a real picture, add `imageSrc: '/images/mirror.png'` (file in
 *   src/public/images/); the quiz prefers `imageSrc` when present.
 * - `startsWith`: must match a `letter` in alphabet.js (digraph letters like ئە count as ONE letter).
 *
 * SAMPLE DATA: please have a native speaker verify spellings and meanings.
 */
export const pictureWords = [
  { image: '🪞', word: 'ئەينەك', latin: 'eynek', en: 'mirror', startsWith: 'ئە' },
  { image: '🐴', word: 'ئات', latin: 'at', en: 'horse', startsWith: 'ئا' },
  { image: '🌙', word: 'ئاي', latin: 'ay', en: 'moon', startsWith: 'ئا' },
  { image: '🏠', word: 'ئۆي', latin: 'öy', en: 'house', startsWith: 'ئۆ' },
  { image: '🍇', word: 'ئۈزۈم', latin: 'üzüm', en: 'grapes', startsWith: 'ئۈ' },
  { image: '🔥', word: 'ئوت', latin: 'ot', en: 'fire', startsWith: 'ئو' },
  { image: '🐕', word: 'ئىت', latin: 'it', en: 'dog', startsWith: 'ئى' },
  { image: '🐻', word: 'ئېيىق', latin: 'éyiq', en: 'bear', startsWith: 'ئې' },
  { image: '👶', word: 'بالا', latin: 'bala', en: 'child', startsWith: 'ب' },
  { image: '🐸', word: 'پاقا', latin: 'paqa', en: 'frog', startsWith: 'پ' },
  { image: '⛰️', word: 'تاغ', latin: 'tagh', en: 'mountain', startsWith: 'ت' },
  { image: '🍵', word: 'چاي', latin: 'chay', en: 'tea', startsWith: 'چ' },
  { image: '✉️', word: 'خەت', latin: 'xet', en: 'letter', startsWith: 'خ' },
  { image: '🌳', word: 'دەرەخ', latin: 'derex', en: 'tree', startsWith: 'د' },
  { image: '🎨', word: 'رەڭ', latin: 'reng', en: 'color', startsWith: 'ر' },
  { image: '📰', word: 'ژۇرنال', latin: 'zhurnal', en: 'magazine', startsWith: 'ژ' },
  { image: '💧', word: 'سۇ', latin: 'su', en: 'water', startsWith: 'س' },
  { image: '🏙️', word: 'شەھەر', latin: 'sheher', en: 'city', startsWith: 'ش' },
  { image: '🐘', word: 'پىل', latin: 'pil', en: 'elephant', startsWith: 'پ' },
  { image: '🐑', word: 'قوي', latin: 'qoy', en: 'sheep', startsWith: 'ق' },
  { image: '📖', word: 'كىتاب', latin: 'kitab', en: 'book', startsWith: 'ك' },
  { image: '🌸', word: 'گۈل', latin: 'gül', en: 'flower', startsWith: 'گ' },
  { image: '🐱', word: 'مۈشۈك', latin: 'müshük', en: 'cat', startsWith: 'م' },
  { image: '🫓', word: 'نان', latin: 'nan', en: 'bread', startsWith: 'ن' },
  { image: '🍯', word: 'ھەسەل', latin: 'hesel', en: 'honey', startsWith: 'ھ' },
  { image: '⏰', word: 'ۋاقىت', latin: 'waqit', en: 'time', startsWith: 'ۋ' },
  { image: '⭐', word: 'يۇلتۇز', latin: 'yultuz', en: 'star', startsWith: 'ي' },
  { image: '🦆', word: 'ئۆردەك', latin: 'ördek', en: 'duck', startsWith: 'ئۆ' },
]

/** Letters that never begin a word; leave them out of the answer choices. */
export const NON_INITIAL_LETTERS = [ 'ڭ' ]
