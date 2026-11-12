# Ana Tilim (ئانا تىلىم)

A Uyghur (ئۇيغۇرچە) language learning app for beginners. Plain JavaScript and Web Components on
Vite, with no framework. The structure is modeled on `chg-hackathon-aardvarkiarchy-tool`.

## Features

- **Alphabet:** the 32 Uyghur letters, listed right to left. Tap a letter to hear your recording of
  it.
- **Picture Quiz:** a picture of an item, such as a mirror (ئەينەك). Pick the letter its Uyghur
  name starts with.
  - 10 questions per round, 4 letter choices each, and 2 tries per picture.
  - A wrong first pick greys that card out and gives one more chance without revealing the answer.
    A second wrong pick shows the answer.
  - Each correct answer earns a star, with a star animation and sound. Nothing advances on its own;
    the learner presses **Next**.
- **Daily goal:** 30 stars a day. The home page shows today's progress bar.
  - Quiz: 1 star per correct answer.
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
  components/                  Web Components, one screen or widget each
    AppRoot.js                 screen router (listens for the `navigate` event)
    AppMenu.js                 home page: today's progress and activity tiles
    AlphabetActivity.js        letter grid with audio and daily stars
    PictureQuizActivity.js     the picture quiz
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
  managers/                    EventManager, LocalizationManager, AudioManager, SfxManager,
                               SpeechSynthesizerManager, ScoreManager, ProgressManager
  public/                      background.jpg, favicon.svg, style.css
```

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

**Re-record a letter:** replace its file in `languageData/alphabets/uyghur_alphabet/` and keep the
same number. File `01.mp3` is the first letter on screen, `02.mp3` the second, and so on. If you
reorder `alphabet.js`, renumber the files to match. The files must be MP3 (or another format that
all browsers play). iPhone Voice Memos set to "Lossless" saves ALAC `.m4a`, which Chrome and Edge
can't play, so use "Compressed" or export to MP3.

**Add an activity:**

1. Create `src/components/MyActivity.js`, copying `AlphabetActivity.js` as a pattern, and import it
   in `main.js`.
2. Register its tag in `SCREENS` in `AppRoot.js` and its key in `ACTIVITIES` in `AppMenu.js`.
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

- The Uyghur interface strings, the alphabet's example words and the quiz words were written as
  sample content. **A native speaker should review them** before release.
- `alphabet.js` still lists ف with فىل (*fil*, elephant), but the quiz uses پىل (*pil*), so the
  alphabet example is probably wrong.

## Known issues and ideas

- `src/index.html` has an empty `<title>`. The `app.title` strings exist in the translation files
  but aren't used yet.
- On phone-width screens the picture card in the quiz is wider than the answer cards. The page's
  `box-sizing` rule doesn't reach inside the components, so their padding adds to their width.
- Next steps: recordings for the quiz words, a vocabulary or flashcard activity, a daily-goal
  setting, and a reset for progress and stars.
