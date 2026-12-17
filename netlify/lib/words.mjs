// Accents don't count: "PIAO" is as good as "PIÃO", and "C" as good as "Ç"
export const plain = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

// Returns the word ready to save, or null if it can't be played with the on-screen keyboard
export function clean(word) {
  if (typeof word !== 'string') return null;
  const tidy = word.trim().normalize('NFC').toUpperCase();
  return /^\p{L}{2,12}$/u.test(tidy) && /^[A-Z]+$/.test(plain(tidy)) ? tidy : null;
}

// Each letter of the word can only be matched once: first the right places, then the wrong ones
export function check(guess, word) {
  const left = [...plain(word)], letters = [...plain(guess)];
  const result = letters.map(() => 'absent');
  letters.forEach((letter, i) => { if (left[i] === letter) { result[i] = 'correct'; left[i] = null; } });
  letters.forEach((letter, i) => {
    const at = left.indexOf(letter);
    if (result[i] === 'absent' && at >= 0) { result[i] = 'present'; left[at] = null; }
  });
  return result;
}
