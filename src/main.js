import { singletons } from './classes/Singletons.js'

import './components/AppButton.js'
import './components/WelcomePage.js'
import './components/AppMenu.js'
import './components/AlphabetActivity.js'
import './components/PictureQuizActivity.js'
import './components/BuildWordActivity.js'
import './components/BookReadingActivity.js'
import './components/SettingsDialog.js'
import './components/AppRoot.js'

async function initializeApp() {
  await singletons.initialize()
  document.querySelector('app-root').start()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp)
} else {
  initializeApp()
}
