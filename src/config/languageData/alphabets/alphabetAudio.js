import { alphabet } from './alphabet.js'

/**
 * Recorded audio for each letter. Files in ./uyghur_alphabet are numbered in the same order as
 * `alphabet` (01.mp3 = first letter shown in the UI, 02.mp3 = second, ...), so letter N plays
 * file N. Vite bundles them and gives each a URL.
 *
 * To re-record a letter, replace its file keeping the same number. If you reorder `alphabet`,
 * renumber the files to match.
 */
const files = import.meta.glob('./uyghur_alphabet/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})

const byNumber = {}
for (const [ path, url ] of Object.entries(files)) {
  const number = Number.parseInt(path.match(/(\d+)\.mp3$/)?.[1], 10)
  if (number) {
    byNumber[number] = url
  }
}

if (import.meta.env.DEV && Object.keys(byNumber).length !== alphabet.length) {
  console.warn(
    `Alphabet audio mismatch: ${Object.keys(byNumber).length} files for ${alphabet.length} letters`
  )
}

/**
 * @param {number} index - zero-based position of the letter in `alphabet`
 * @returns {string|null} URL of the recording, or null if there isn't one
 */
export function getLetterAudio(index) {
  return byNumber[index + 1] ?? null
}
