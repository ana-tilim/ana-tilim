# Ana Tilim (ئانا تىلىم)

A Uyghur (ئۇيغۇرچە) language learning app for beginners. Plain JavaScript and Web Components on
Vite, with no framework. The structure is modeled on `chg-hackathon-aardvarkiarchy-tool`.

## Features

- **Welcome page:** the first screen when the app opens. A greeting (خۇش كەلدىڭىز!), the app
  title, a big **Start** button that opens the home page, and English / ئۇيغۇرچە buttons to choose
  the interface language. The home page
  is reached from here, and the Back buttons inside activities return to the home page, not here.
- **Alphabet:** the 32 Uyghur letters, listed right to left. Tap a letter to hear your recording of
  it.
- **Picture Quiz:** a picture of an item, such as a mirror (ئەينەك). Pick the letter its Uyghur
  name starts with.
  - 10 questions per round, 4 letter choices each, and 2 tries per picture.
  - A wrong first pick greys that card out and gives one more chance without revealing the answer.
    A second wrong pick shows the answer.
  - Each correct answer earns a star, with a star animation and sound. Nothing advances on its own;
    the learner presses **Next**.
- **Build a Word:** a picture of an item, with its letters scrambled into tiles. The learner taps
  the tiles into the slots in the right order (slots fill from the right, like Uyghur is read) and
  taps a placed letter to take it back.
  - 8 words per round, 2 tries per word.
  - A wrong try keeps the letters that are in the right place (locked, green) and sends the others
    back, without revealing the answer. A second wrong try shows the word.
  - A correct word earns a star, with the same star animation and sound as the quiz.
- **Books:** a library of short illustrated books (4 starter books). Pick one and read it page by
  page: a picture and one Uyghur sentence per page.
  - Each page can show the Latin spelling and the English meaning (toggles, remembered), and has a
    "Read to me" button.
  - Pages turn right to left: Previous is on the right, Next on the left.
  - The app remembers where you stopped in each book and which books you've finished.
  - Each page earns one star the first time you read it that day; re-reading earns nothing more.
- **Daily goal:** 30 stars a day. The home page shows today's progress bar.
  - Quiz and Build a Word: 1 star per correct answer.
  - Books: 1 star per page, the first time that day.
  - Alphabet: 1 star the first time each letter is heard to the end that day (repeats earn nothing).
- **Interface language:** English or Uyghur (Settings). Uyghur switches the whole page to
  right-to-left.
- **Sound effects:** can be switched off in Settings.

## Run

```
npm install
npm run dev       # http://localhost:8000
npm run build     # production build into dist/
npm run preview
npm run lint
```

## Project structure

```
src/
  index.html, main.js          entry point: sets up the singletons, starts <app-root>
  classes/Singletons.js        app-wide services (see "Services" below)
  classes/StarEffect.js        the star pop-and-fly animation shared by the quiz and Build a Word
  components/                  Web Components, one screen or widget each
    AppRoot.js                 screen router (listens for the `navigate` event); opens on `welcome`
    WelcomePage.js             the welcome screen
    AppMenu.js                 home page: today's progress and activity tiles
    AlphabetActivity.js        letter grid with audio and daily stars
    PictureQuizActivity.js     the picture quiz
    BuildWordActivity.js       the build-a-word game
    BookReadingActivity.js     the book library, reader and finished card
    SettingsDialog.js          interface language and sound on/off
    AppButton.js               round floating button (back, settings)
  config/
    EventType.js               event name constants
    languages.js               language config (right-to-left flag, voice fallbacks)
    i18n/en.json, ug.json      UI strings, with dot-notation keys and {placeholders}
    languageData/
      alphabets/
        alphabet.js            the 32 letters, in on-screen order
        alphabetAudio.js       maps letter N to uyghur_alphabet/NN.mp3
        uyghur_alphabet/       01.mp3 to 32.mp3, your letter recordings
      pictureQuiz/
        pictureWords.js        the quiz words
      buildWord/
        buildWords.js          the Build a Word words, each split into letter tiles
      books/
        books.js               the reading library: books and their pages
  managers/                    EventManager, LocalizationManager, AudioManager, SfxManager,
                               SpeechSynthesizerManager, ScoreManager, ProgressManager
  public/                      background.jpg, favicon.svg, style.css
```

## Navigation and the browser's Back button

Screens are tied to the browser history (`AppRoot.js`), so the browser's Back and Forward buttons,
and a mouse's back and forward buttons, move between screens like pages. Back from an activity
returns to the home page, and Back from the home page returns to the welcome page. In Books, Back
from a book returns to the library.

The on-screen ← arrows use the same history, so they don't add extra entries. To go somewhere,
dispatch `EventType.NAVIGATE` with `{ screen, ...params }`; the screen receives the params as
`this.params` (the library uses `{ screen: 'books', book: 'nature' }`). Reloading the page always
starts again on the welcome page, and an activity's progress within a screen (like a half-finished
quiz round) isn't kept when you leave it with Back.

## Deploying (Cloudflare Pages)

The site is a static build hosted on Cloudflare Pages at `https://ana-tilim.pages.dev`. To update it,
run `npm run build`, then upload `dist/` from a folder outside this project (Wrangler rewrites
`package.json` and `vite.config.js` if run inside it):

```
npx wrangler pages deploy "<path-to>/ana-tilim/dist" --project-name ana-tilim --branch main
```

The first time, log in with `npx wrangler login`. The site is served from the root (`/`), so the
default `base` in `vite.config.js` is right; `VITE_BASE` is only needed for a subpath. In code, build
file URLs from `import.meta.env.BASE_URL` (for example `${import.meta.env.BASE_URL}background.jpg`)
instead of a leading `/`. The site is public, and progress is saved per browser.

## Services

Everything is created once in `Singletons.js` and used as `singletons.<name>`:

| Service | Does |
|---|---|
| `localizationManager` | Translated strings (`t('menu.title')`), current UI language, sets `<html lang dir>` |
| `audioManager` | Plays recorded clips, one at a time |
| `sfxManager` | Generated star chime and ding (Web Audio, no files), mute setting |
| `speechSynthesizerManager` | Browser text-to-speech fallback for words with no recording |
| `scoreManager` | Lifetime star total (browser storage) |
| `progressManager` | Per-day stars and answers, the daily goal and streak (browser storage) |
| `readingManager` | Where the learner is in each book, finished books, reader display settings |

Progress, stars and settings are saved in the browser's `localStorage`, so they stay on one device
and one browser.

## Common changes

**Change the daily goal:** `DAILY_GOAL_STARS` in `src/managers/ProgressManager.js`.

**Change the quiz:** `ROUND_LENGTH`, `CHOICES` and `MAX_ATTEMPTS` at the top of
`src/components/PictureQuizActivity.js`.

**Add a quiz word:** add a line to `languageData/pictureQuiz/pictureWords.js`:

```js
{ image: '🦆', word: 'ئۆردەك', latin: 'ördek', en: 'duck', startsWith: 'ئۆ' },
```

`startsWith` must be a `letter` from `alphabet.js`. Two-character letters like ئە count as one
letter. For a real picture instead of an emoji, put the file in `src/public/images/` and add
`imageSrc: '/images/duck.png'` to the entry.

**Add a Build a Word word:** add a line to `languageData/buildWord/buildWords.js` with the word
split into letter `tiles`:

```js
{ image: '🍞', word: 'نان', latin: 'nan', en: 'bread', tiles: [ 'ن', 'ا', 'ن' ] },
```

The tiles joined together must equal `word` exactly (the browser console warns in development if
not). A vowel at the start of a word uses its initial form from `alphabet.js` (ئا ئە ئو ئۇ ئۆ ئۈ ئې
ئى); later in the word use the plain vowel (ا ە و ۇ ۆ ۈ ې ى). Use at least 3 tiles. `ROUND_LENGTH` and
`MAX_ATTEMPTS` are at the top of `BuildWordActivity.js`.

**Add a book:** add an object to `languageData/books/books.js`:

```js
{
  id: 'my-book',            // unique and permanent: reading progress is saved under it
  cover: '🐴', title: 'بۇ نېمە؟', latinTitle: 'Bu néme?', titleEn: 'What is this?', level: 1,
  pages: [
    { image: '🐴', text: 'بۇ ئات.', latin: 'Bu at.', en: 'This is a horse.' },
  ],
},
```

Use `imageSrc: '/images/page1.png'` (a file in `src/public/images/`) instead of `image` for a real
picture, and `coverSrc` for a cover image. The library shows books in this order, right to left.

**Recording volume:** you don't need to get the recording level exactly right. `AudioManager`
measures each clip's loudest peak and amplifies it to a consistent loud level when it plays
(`TARGET_PEAK` and `MAX_GAIN` at the top of `src/managers/AudioManager.js`), so quiet and uneven
clips come out the same volume. Very noisy recordings will have their noise amplified too, so a
quiet room still matters.

**Re-record a letter:** replace its file in `languageData/alphabets/uyghur_alphabet/` and keep the
same number. File `01.mp3` is the first letter on screen, `02.mp3` the second, and so on. If you
reorder `alphabet.js`, renumber the files to match. The files must be MP3 (or another format that
all browsers play). iPhone Voice Memos set to "Lossless" saves ALAC `.m4a`, which Chrome and Edge
can't play, so use "Compressed" or export to MP3.

**Add an activity:**

1. Create `src/components/MyActivity.js`, copying `AlphabetActivity.js` as a pattern, and import it
   in `main.js`.
2. Register its tag in `SCREENS` in `AppRoot.js` and its key in `ACTIVITIES` in `AppMenu.js`. To
   give its home-page tile a colour theme, add a `.tile[data-screen='<key>']` rule (`--from`, `--to`,
   `--ink`) and a `DECOR` entry (the little floating letters or emoji) in `AppMenu.js`. Without
   them the tile is just plain.
3. Add its strings under `menu.activities.<key>` in `en.json` and `ug.json`.
4. Add its content under `config/languageData/`.

**Add a UI language:** add `i18n/<code>.json`, register it in `LocalizationManager.js` and
`languages.js`, and set `rtl: true` if the script is right-to-left.

## Uyghur notes

- **Right to left:** the interface switches `<html dir>` to `rtl` when the language is Uyghur. Use
  logical CSS properties (`inset-inline-start`, `text-align: start`) so layouts flip correctly.
  The letter grid and the quiz answer cards are always laid out right to left.
- **Fonts:** UKIJ Tuz, then Noto Naskh Arabic (Google Fonts), then system fonts.
- **Voices:** browsers rarely have a Uyghur speech voice. The quiz's Listen button and the spoken
  word after each answer still use the browser voice, falling back to Turkish or Arabic. Word
  recordings would replace this; letters already use your recordings.

## Content to review

- The Uyghur interface strings, the alphabet's example words, the quiz and Build a Word words, and
  the four starter books were written as sample content. **A native speaker should review them** before release.
- `alphabet.js` still lists ف with فىل (*fil*, elephant), but the quiz uses پىل (*pil*), so the
  alphabet example is probably wrong.

## Known issues and ideas

- The browser tab title is fixed in `src/index.html`. The `app.title` strings in the translation files
  aren't used yet.
- On phone-width screens the picture card in the quiz is wider than the answer cards. The page's
  `box-sizing` rule doesn't reach inside the components, so their padding adds to their width.
- Next steps: recordings for the quiz words, a vocabulary or flashcard activity, a daily-goal
  setting, and a reset for progress and stars.
