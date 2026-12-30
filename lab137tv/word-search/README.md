# LAB137TV · Crumb’s Word Search — 0.3.0

A word-search game module with the LAB137TV television layout, a frameless backlit frosted-glass surface, suspended letters with offset shadows, and Crumb walking around and climbing switchback stairs behind the panel. Crumb's soot palette, fur and facial geometry are adapted from the existing LAB-137 Crumb renderer.

## Play

- Browser preview: https://lab137-dev.github.io/lab137tv/word-search/
- Android playtest release: https://github.com/Lab137-dev/Lab137-dev.github.io/releases/tag/lab137tv-word-search-v0.3.0-preview
- Touch or use the D-pad / arrow keys; select the first and last letter of the word. Enter/OK selects, Back cancels the selection or exits the game.
- **Classic** shows the word list. **Mystery** shows total count and found words. **Blind** shows found words without the total.
- Easy: 10×10, horizontal and vertical forwards. Medium: 12×12, additional backwards and diagonal directions. Hard: 15×15, all eight directions. The number of words can vary with the theme's eligible words.
- 227 curated themes. Start a random puzzle or choose a theme from Options. The first run starts with a picnic.
- The clue button highlights the start of one remaining word and gives its length; no timer or score pressure. Crumb's antics can be turned off.
- Puzzle/progress/options are stored locally and restored when the app opens.

## Build and test

The Android wrapper bundles the web module as offline assets inside a WebView; no network permission or external services. The Android project supports a landscape tablet and Android TV launcher. The preview is debug-signed with a version-specific test package. The permanent release uses the shared LAB137 owner-controlled PKCS12 signing key and stable application ID com.lab137.tv.wordsearch.release. The older v0.1/v0.2 debug packages cannot be upgraded by this new signing key; they can be left installed. Permanent versions will upgrade in place.

GitHub Actions builds and verifies a preview until release signing is configured. Once the owner installs the signing secrets, the workflow builds and verifies the permanent release instead. To build locally, use Java 17, Gradle 8.9 and Android SDK 35, then run:

```
cd android
gradle :app:assembleDebug
# Permanent release only with the LAB137 signing environment configured:
gradle :app:assembleRelease
```

Run engine checks with `node tests/engine.test.cjs`. Run the UI test with Playwright installed and Chromium available (`node tests/ui.test.cjs`).

## Module integration and Roku roadmap

The existing LAB137TV shell was not available in this repository. Android v0.1.0 therefore has its own launcher for direct testing, and the game can be embedded in the eventual shell at this module URL. In an iframe, its Back action sends `{type:'lab137tv:return'}` to the containing page; the host must implement return navigation. In the Android wrapper, Back returns to the launcher.

The shared engine is separated from the UI, and theme data is platform neutral. The Roku implementation is deliberately deferred: port the generator and word bank to BrightScript/SceneGraph, recreate the glass/stair layers with texture assets and node animations, use native remote focus navigation, and verify performance on the target Roku. Do not rely on a WebView existing on Roku.

## 0.2.0 — Visual polish
- Diffused, finely etched glass with a polished edge and separated shadow/letter plane.
- Crumb is 15% larger than 0.1.0 in both front and behind-glass views.
- Shiny soft rubber menu buttons compress and rebound as Crumb lands on them; this animation never triggers any menu action.
- Viewing presets: frosted glass, high contrast, and warm low-glare. Independent grid letter sizing, control/word-list sizing, shadows, scenery, and Crumb motion controls.
- The original local save format and puzzle generator are preserved. Browser settings migrate automatically.

The default APK has the existing package ID; if Android rejects it due to a different CI debug signature, use the separate side-by-side APK (which leaves the original app and its data intact). The separate Android install has its own save storage. These are test APKs; use a securely managed signing key for production upgrades.

## 0.3.0 — Night sky and accessible controls

- Animated dark horizon and soft northern-lights curtains, sampled through the etched glass; independent light toggle and static scene for reduced-motion preferences.
- Explicit Apply/Cancel and live visual previews; every viewing preference is restored with the puzzle on restart. Cancel restores the previous appearance.
- Amber solid first-letter selection, bright cyan clue, strong keyboard focus, and higher-contrast word outlines.
- Distinct high-contrast neutral glass and warm matte low-glare preset.
- Offline asset cache disabled in Android to prevent mixed-version resources.
- Shared signing contract: see [LAB137 Android signing](../../tools/android-signing/README.md) from the repository root. The permanent Android application ID is never changed after setup.
