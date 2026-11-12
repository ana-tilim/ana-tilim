/**
 * The reading library. Each book is a list of pages; a page has a picture and one short sentence.
 *
 * interface IBook {
 *   id: string          unique and stable (reading progress is saved under it)
 *   cover: string       emoji for the cover (or `coverSrc` for an image in src/public/images/)
 *   title: string       Uyghur title
 *   latinTitle: string  Uyghur Latin (ULY) spelling
 *   titleEn: string     English title
 *   level: number       1 = easiest
 *   pages: IPage[]
 * }
 * interface IPage {
 *   image: string       emoji (or `imageSrc: '/images/page.png'`)
 *   text: string        the Uyghur sentence
 *   latin: string       Uyghur Latin spelling of the sentence
 *   en: string          English meaning
 * }
 *
 * To add a book: add an object to `books`. Keep `id` the same forever once learners have read it.
 *
 * SAMPLE DATA: these starter books use only words already in the app and very simple sentences.
 * Please have a native speaker verify all text, spellings and translations before release.
 */
export const books = [
  {
    id: 'what-is-this',
    cover: '🐴',
    title: 'بۇ نېمە؟',
    latinTitle: 'Bu néme?',
    titleEn: 'What is this?',
    level: 1,
    pages: [
      { image: '🐴', text: 'بۇ ئات.', latin: 'Bu at.', en: 'This is a horse.' },
      { image: '🐱', text: 'بۇ مۈشۈك.', latin: 'Bu müshük.', en: 'This is a cat.' },
      { image: '🐕', text: 'بۇ ئىت.', latin: 'Bu it.', en: 'This is a dog.' },
      { image: '🐑', text: 'بۇ قوي.', latin: 'Bu qoy.', en: 'This is a sheep.' },
      { image: '🐘', text: 'بۇ پىل.', latin: 'Bu pil.', en: 'This is an elephant.' },
    ],
  },
  {
    id: 'nature',
    cover: '🌳',
    title: 'تەبىئەت',
    latinTitle: 'Tebiet',
    titleEn: 'Nature',
    level: 1,
    pages: [
      { image: '🌙', text: 'بۇ ئاي.', latin: 'Bu ay.', en: 'This is the moon.' },
      { image: '☀️', text: 'بۇ كۈن.', latin: 'Bu kün.', en: 'This is the sun.' },
      { image: '⭐', text: 'بۇ يۇلتۇز.', latin: 'Bu yultuz.', en: 'This is a star.' },
      { image: '⛰️', text: 'بۇ تاغ.', latin: 'Bu tagh.', en: 'This is a mountain.' },
      { image: '🌳', text: 'بۇ دەرەخ.', latin: 'Bu derex.', en: 'This is a tree.' },
      { image: '🌸', text: 'بۇ گۈل.', latin: 'Bu gül.', en: 'This is a flower.' },
    ],
  },
  {
    id: 'food',
    cover: '🫓',
    title: 'تائام',
    latinTitle: "Ta'am",
    titleEn: 'Food',
    level: 1,
    pages: [
      { image: '🫓', text: 'بۇ نان.', latin: 'Bu nan.', en: 'This is bread.' },
      { image: '🍵', text: 'بۇ چاي.', latin: 'Bu chay.', en: 'This is tea.' },
      { image: '🍯', text: 'بۇ ھەسەل.', latin: 'Bu hesel.', en: 'This is honey.' },
      { image: '🍇', text: 'بۇ ئۈزۈم.', latin: 'Bu üzüm.', en: 'These are grapes.' },
    ],
  },
  {
    id: 'i-like',
    cover: '❤️',
    title: 'مەن ياخشى كۆرىمەن',
    latinTitle: 'Men yaxshi körimen',
    titleEn: 'I like',
    level: 2,
    pages: [
      { image: '🐕', text: 'مەن ئىتنى ياخشى كۆرىمەن.', latin: 'Men itni yaxshi körimen.', en: 'I like the dog.' },
      { image: '🐱', text: 'مەن مۈشۈكنى ياخشى كۆرىمەن.', latin: 'Men müshükni yaxshi körimen.', en: 'I like the cat.' },
      { image: '🌸', text: 'مەن گۈلنى ياخشى كۆرىمەن.', latin: 'Men gülni yaxshi körimen.', en: 'I like the flower.' },
      { image: '🫓', text: 'مەن ناننى ياخشى كۆرىمەن.', latin: 'Men nanni yaxshi körimen.', en: 'I like the bread.' },
      { image: '📖', text: 'مەن كىتابنى ياخشى كۆرىمەن.', latin: 'Men kitabni yaxshi körimen.', en: 'I like the book.' },
    ],
  },
]

if (import.meta.env?.DEV) {
  const ids = new Set()
  for (const book of books) {
    if (ids.has(book.id)) { console.warn(`books: duplicate id "${book.id}"`) }
    ids.add(book.id)
    if (!book.pages?.length) { console.warn(`books: "${book.id}" has no pages`) }
  }
}
