# ZAI Password Generator

Part of the **ZAI** personal project series (alongside ZAI Calculator, ZAI Notes, ZAI Weather, and ZAI Expense Tracker).

A fully client-side password generator that creates strong, random passwords directly in your browser — no backend, no accounts, no data leaving your device.

🔗 **Live demo:** _add your GitHub Pages link here after Step 14_

---

## Description

ZAI Password Generator lets you create customizable, cryptographically random passwords with a live strength meter, a 0–100 security score, and contextual security tips. It's built with plain HTML, CSS, and JavaScript — no frameworks, no build step, no dependencies.

## Features

- 🔐 Cryptographically strong password generation (Web Crypto API)
- 🎚️ Adjustable length from 8 to 64 characters
- ✅ Toggle uppercase, lowercase, numbers, and symbols (at least one must stay enabled)
- 👁️ Show/hide password
- 📋 One-click copy to clipboard with confirmation feedback
- 📊 Live strength indicator (Very Weak → Very Strong) with a numeric security score
- 🧠 Contextual security tips based on the generated password
- 🌗 Dark/light theme toggle (defaults to dark, preference remembered)
- ♿ Accessible: labeled controls, keyboard support, `aria-live` status updates, no color-only indicators
- 📱 Fully responsive — mobile, tablet, desktop

## Technologies

- HTML5 (semantic markup)
- CSS3 (custom properties, responsive layout, animations)
- Vanilla JavaScript (ES6+)
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues) — `crypto.getRandomValues()`
- [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API) — `navigator.clipboard.writeText()`

No frameworks, no build tools, no backend, no database, and no external API calls of any kind.

## Security Considerations

This project takes a few deliberate precautions:

- **No weak randomness.** Password characters are never generated with `Math.random()`, since it is not cryptographically secure and can be predictable. All character selection uses `crypto.getRandomValues()`.
- **Nothing is stored.** Generated passwords are kept only in a JavaScript variable in memory. They are never written to `localStorage`, `sessionStorage`, cookies, or the browser console.
- **Nothing is transmitted.** The app makes zero network requests. Everything happens locally in your browser.
- **Only the theme preference is saved.** The single value stored in `localStorage` is `"dark"` or `"light"` — never a password.
- **No false guarantees.** The strength meter and score are estimates based on length, character variety, and repetition — not a claim that a password is "unbreakable" or immune to compromise. Use these as guidance, not certainty.
- **At least one character type is always required**, preventing accidentally generating a password from an empty character pool.

### How the Web Crypto API is used

Instead of `Math.random()`, the generator creates a `Uint32Array` and fills it with random values using `crypto.getRandomValues()`, which draws from the operating system's cryptographically secure random number generator:

```javascript
const randomValues = new Uint32Array(length);
crypto.getRandomValues(randomValues);
```

Each random 32-bit number is then mapped to an index in the allowed character set using the modulo operator, and that character is added to the password. The same approach is used again — separately — to guarantee that every selected character type (uppercase, lowercase, numbers, symbols) appears at least once, without weakening the randomness of the rest of the password.

## Project Structure

```
ZAI-Password-Generator/
│
├── index.html      # Page structure and markup
├── style.css        # Dark/light theme, layout, animations
├── script.js         # Password generation, strength scoring, UI logic
├── README.md
└── .gitignore
```

## How to Run Locally

No installation or build step required.

1. Download or clone this repository.
2. Open `index.html` directly in any modern browser (double-click it, or right-click → Open With → your browser).

Optional — run it through a tiny local server (useful for testing the Clipboard API in some browsers):

```bash
# Using Python 3
python3 -m http.server 8000

# then visit:
# http://localhost:8000
```

## GitHub Pages Deployment

1. Push this project to a GitHub repository named, for example, `ZAI-Password-Generator`.
2. On GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Choose the `main` branch and the `/ (root)` folder, then click **Save**.
5. After a minute, GitHub will publish your site at:
   ```
   https://<your-username>.github.io/ZAI-Password-Generator/
   ```
6. Paste that link into the "Live demo" section at the top of this README.

## Future Improvements

- Passphrase mode (word-based passwords, e.g. `correct-horse-battery-staple` style)
- Option to exclude ambiguous characters (`l`, `1`, `I`, `O`, `0`)
- Password history for the current session only (still never persisted)
- Export options button styling refinements and additional animation polish
- Localization / multi-language support

---

Built as part of the ZAI project series — a set of small, focused frontend projects with no backend, built to practice clean HTML, CSS, and JavaScript.
