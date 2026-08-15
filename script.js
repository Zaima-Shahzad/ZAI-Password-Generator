/* =========================================================
   ZAI Password Generator — script.js
   Vanilla JS. No frameworks, no backend, no storage of
   generated passwords. Uses Web Crypto API for randomness.
   ========================================================= */

// ---------- Character sets ----------
// Kept simple and beginner-readable. Ambiguous-looking
// characters (like l/1/I/O/0) are NOT removed automatically,
// because that would reduce randomness — a beginner choice
// that's worth understanding, not hiding.
const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

// ---------- Grab all the elements we need once ----------
const passwordOutput = document.getElementById("passwordOutput");
const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const copyIcon = document.getElementById("copyIcon");
const toggleVisibilityBtn = document.getElementById("toggleVisibility");
const eyeIcon = document.getElementById("eyeIcon");
const statusMessage = document.getElementById("statusMessage");

const lengthSlider = document.getElementById("lengthSlider");
const lengthValue = document.getElementById("lengthValue");

const useUppercase = document.getElementById("useUppercase");
const useLowercase = document.getElementById("useLowercase");
const useNumbers = document.getElementById("useNumbers");
const useSymbols = document.getElementById("useSymbols");
const checkboxes = [useUppercase, useLowercase, useNumbers, useSymbols];

const strengthLabel = document.getElementById("strengthLabel");
const scoreLabel = document.getElementById("scoreLabel");
const strengthBarFill = document.getElementById("strengthBarFill");
const strengthBarTrack = document.getElementById("strengthBarTrack");
const securityTip = document.getElementById("securityTip");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.querySelector(".theme-icon");

// This variable holds the current password ONLY in memory,
// for as long as the page is open. It is never written to
// localStorage, sessionStorage, cookies, or the console.
let currentPassword = "";
let isPasswordVisible = false;

// ---------------------------------------------------------
// STEP: generatePassword()
// This is the main function that runs when the user clicks
// "Generate Password".
// ---------------------------------------------------------
function generatePassword() {
  const length = parseInt(lengthSlider.value, 10);

  // 1. Figure out which character sets are enabled
  const enabledSets = getEnabledCharacterSets();

  // 2. Validation: at least one character type must be selected
  if (enabledSets.length === 0) {
    showStatus("Please select at least one character type.", true);
    return;
  }

  // 3. Validation: length must be a sane number
  if (isNaN(length) || length < 8 || length > 64) {
    showStatus("Password length must be between 8 and 64.", true);
    return;
  }

  try {
    // 4. Build the full pool of allowed characters
    const allowedChars = enabledSets.map((set) => CHAR_SETS[set]).join("");

    // 5. Generate random characters using the Web Crypto API
    let passwordChars = generateRandomChars(allowedChars, length);

    // 6. Make sure at least one character from EACH selected
    //    type is present (a purely random pick could miss a type
    //    on short passwords, e.g. length 8 with 4 types enabled)
    passwordChars = ensureAllTypesPresent(passwordChars, enabledSets, allowedChars);

    currentPassword = passwordChars.join("");

    // 7. Display the password
    passwordOutput.value = currentPassword;

    // 8. Calculate strength + 9. update score + 10. update tip
    const strengthResult = calculateStrength(currentPassword, enabledSets);
    updateStrengthUI(strengthResult);
    updateSecurityTip(strengthResult);

    // Small visual confirmation
    generateBtn.classList.remove("pulse");
    void generateBtn.offsetWidth; // restart animation
    generateBtn.classList.add("pulse");

    showStatus("");
  } catch (error) {
    // If anything unexpected happens, fail politely instead
    // of breaking the whole page.
    showStatus("Something went wrong generating your password. Please try again.", true);
  }
}

// ---------------------------------------------------------
// Returns an array of the enabled character set names,
// e.g. ["uppercase", "numbers"]
// ---------------------------------------------------------
function getEnabledCharacterSets() {
  const enabled = [];
  if (useUppercase.checked) enabled.push("uppercase");
  if (useLowercase.checked) enabled.push("lowercase");
  if (useNumbers.checked) enabled.push("numbers");
  if (useSymbols.checked) enabled.push("symbols");
  return enabled;
}

// ---------------------------------------------------------
// Uses crypto.getRandomValues() (Web Crypto API) instead of
// Math.random(). Math.random() is NOT cryptographically
// secure and can be predictable — not safe for passwords.
// ---------------------------------------------------------
function generateRandomChars(allowedChars, length) {
  const randomValues = new Uint32Array(length);
  crypto.getRandomValues(randomValues);

  const chars = [];
  for (let i = 0; i < length; i++) {
    // Use modulo to map the random number to a valid index.
    // (A tiny modulo bias exists in theory, but with a small
    // character pool and Uint32 range it's negligible for
    // this use case.)
    const randomIndex = randomValues[i] % allowedChars.length;
    chars.push(allowedChars[randomIndex]);
  }
  return chars;
}

// ---------------------------------------------------------
// Guarantees the password contains at least one character
// from every enabled type, without lowering randomness for
// the rest of the password.
// ---------------------------------------------------------
function ensureAllTypesPresent(passwordChars, enabledSets, allowedChars) {
  enabledSets.forEach((setName, index) => {
    const setChars = CHAR_SETS[setName];
    const alreadyPresent = passwordChars.some((char) => setChars.includes(char));

    if (!alreadyPresent) {
      // Replace a random position with a random char from the
      // missing set, using Web Crypto again (not Math.random).
      const randomSetIndex = getSecureRandomInt(setChars.length);
      const randomPosition = getSecureRandomInt(passwordChars.length);
      passwordChars[randomPosition] = setChars[randomSetIndex];
    }
  });
  return passwordChars;
}

// Small helper: cryptographically secure random integer in [0, max)
function getSecureRandomInt(max) {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % max;
}

// ---------------------------------------------------------
// STEP: calculateStrength()
// Looks at length, variety of character types, and repeated
// characters to produce a strength level + numeric score.
// ---------------------------------------------------------
function calculateStrength(password, enabledSets) {
  let score = 0;

  // --- Length contributes the most ---
  // Longer passwords are harder to brute-force.
  if (password.length >= 8) score += 10;
  if (password.length >= 12) score += 15;
  if (password.length >= 16) score += 15;
  if (password.length >= 24) score += 15;
  if (password.length >= 32) score += 10;
  // max from length: 65

  // --- Character variety contributes too ---
  const typeCount = enabledSets.length;
  score += typeCount * 8; // up to 32 for all 4 types

  // --- Penalize repeated characters ---
  // A password like "aaaaaaaa" is weak even if it's long.
  const uniqueChars = new Set(password.split("")).size;
  const uniqueRatio = uniqueChars / password.length;
  if (uniqueRatio < 0.5) {
    score -= 15;
  } else if (uniqueRatio < 0.7) {
    score -= 5;
  }

  // --- Penalize simple sequences (abc, 123) lightly ---
  if (hasSequentialRun(password)) {
    score -= 10;
  }

  // Clamp score to 0–100
  score = Math.max(0, Math.min(100, score));

  // Map score to a strength label
  let level;
  if (score < 25) level = "Very Weak";
  else if (score < 45) level = "Weak";
  else if (score < 65) level = "Medium";
  else if (score < 85) level = "Strong";
  else level = "Very Strong";

  return { score, level };
}

// Detects simple runs like "abcd", "1234", "4321" of length 4+
function hasSequentialRun(password) {
  const lower = password.toLowerCase();
  for (let i = 0; i < lower.length - 3; i++) {
    const a = lower.charCodeAt(i);
    const b = lower.charCodeAt(i + 1);
    const c = lower.charCodeAt(i + 2);
    const d = lower.charCodeAt(i + 3);
    const ascending = b === a + 1 && c === a + 2 && d === a + 3;
    const descending = b === a - 1 && c === a - 2 && d === a - 3;
    if (ascending || descending) return true;
  }
  return false;
}

// ---------------------------------------------------------
// STEP: updateStrengthUI()
// Updates the label, score text, and the progress bar.
// Uses both color AND text so it's not color-only.
// ---------------------------------------------------------
function updateStrengthUI({ score, level }) {
  strengthLabel.textContent = `Strength: ${level}`;
  scoreLabel.textContent = `Security Score: ${score}/100`;

  strengthBarFill.style.width = `${score}%`;
  strengthBarTrack.setAttribute("aria-valuenow", String(score));
  strengthBarTrack.setAttribute("aria-valuetext", `${level}, ${score} out of 100`);

  const colorByLevel = {
    "Very Weak": "var(--danger)",
    "Weak": "var(--danger)",
    "Medium": "var(--warn)",
    "Strong": "var(--ok)",
    "Very Strong": "var(--ok-strong)",
  };
  strengthBarFill.style.background = colorByLevel[level];
}

// ---------------------------------------------------------
// STEP: updateSecurityTip()
// Chooses a tip based on the strength result. Tips are
// educational, not guarantees.
// ---------------------------------------------------------
function updateSecurityTip({ score, level }) {
  let tip;

  if (level === "Very Weak" || level === "Weak") {
    tip = "Try increasing the length and adding more character types.";
  } else if (level === "Medium") {
    tip = "Decent start — adding a few more characters or another character type will make this noticeably stronger.";
  } else if (level === "Strong") {
    tip = "Nice! This password is solid. A bit more length would push it even higher.";
  } else {
    tip = "Great! Longer passwords with multiple character types are generally harder to guess.";
  }

  securityTip.textContent = tip;
}

// ---------------------------------------------------------
// STEP: copyPassword()
// ---------------------------------------------------------
async function copyPassword() {
  if (!currentPassword) {
    showStatus("Generate a password first.", true);
    return;
  }

  if (!navigator.clipboard) {
    showStatus("Clipboard access isn't available in this browser.", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(currentPassword);

    const originalIcon = copyIcon.textContent;
    copyIcon.textContent = "✅";
    copyBtn.setAttribute("aria-label", "Copied to clipboard");
    showStatus("Copied!");

    setTimeout(() => {
      copyIcon.textContent = originalIcon;
      copyBtn.setAttribute("aria-label", "Copy password to clipboard");
    }, 1500);
  } catch (error) {
    showStatus("Couldn't copy automatically. Please copy manually.", true);
  }
}

// ---------------------------------------------------------
// STEP: togglePasswordVisibility()
// ---------------------------------------------------------
function togglePasswordVisibility() {
  isPasswordVisible = !isPasswordVisible;

  passwordOutput.classList.toggle("visible", isPasswordVisible);
  eyeIcon.textContent = isPasswordVisible ? "🙈" : "👁️";
  toggleVisibilityBtn.setAttribute(
    "aria-label",
    isPasswordVisible ? "Hide password" : "Show password"
  );
  toggleVisibilityBtn.setAttribute("aria-pressed", String(isPasswordVisible));
}

// ---------------------------------------------------------
// Small helper to show status/error messages under the box
// ---------------------------------------------------------
function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

// ---------------------------------------------------------
// Prevents disabling every checkbox — at least one character
// type must always stay selected.
// ---------------------------------------------------------
function enforceAtLeastOneCheckbox(changedCheckbox) {
  const anyChecked = checkboxes.some((box) => box.checked);
  if (!anyChecked) {
    changedCheckbox.checked = true;
    showStatus("At least one character type must stay selected.", true);
  }
}

// ---------------------------------------------------------
// Theme handling (dark/light). Only the theme preference is
// saved to localStorage — never the password.
// ---------------------------------------------------------
function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  themeIcon.textContent = theme === "dark" ? "🌙" : "☀️";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

function initTheme() {
  const savedTheme = localStorage.getItem("zai-theme");
  const theme = savedTheme === "light" ? "light" : "dark"; // dark is default
  applyTheme(theme);
}

function toggleTheme() {
  const current = document.body.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  localStorage.setItem("zai-theme", next);
}

// ---------------------------------------------------------
// Event listeners
// ---------------------------------------------------------
generateBtn.addEventListener("click", generatePassword);
copyBtn.addEventListener("click", copyPassword);
toggleVisibilityBtn.addEventListener("click", togglePasswordVisibility);
themeToggle.addEventListener("click", toggleTheme);

lengthSlider.addEventListener("input", () => {
  lengthValue.textContent = lengthSlider.value;
});

checkboxes.forEach((box) => {
  box.addEventListener("change", () => enforceAtLeastOneCheckbox(box));
});

// ---------------------------------------------------------
// Initial setup on page load
// ---------------------------------------------------------
initTheme();
lengthValue.textContent = lengthSlider.value;
generatePassword(); // generate an initial password so the UI isn't empty
