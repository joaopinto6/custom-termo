import { share } from './share.js';

const $ = (id) => document.getElementById(id);
const MAX_GUESSES = 6;
const FLIP = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280; // time between one tile and the next
const NAMES = { correct: 'certa', present: 'noutro lugar', absent: 'não existe' };
const RANK = { absent: 1, present: 2, correct: 3 };
const PRAISE = ['À primeira! Impressionante.', 'Que pontaria!', 'Muito bem!', 'Boa!', 'Conseguiu!', 'Foi por pouco!'];

const id = new URLSearchParams(location.search).get('gameId') ?? '';
const api = `/api/games/${encodeURIComponent(id)}`;
const storage = `termo-${id}`;
const board = $('board'), message = $('message'), keyboard = $('keyboard');
let length = 0, guesses = [], typed = '', busy = true, over = false, results = [];

const rowOf = (index) => board.children[index];
const wait = (time) => new Promise((resolve) => setTimeout(resolve, time));

function buildKeyboard() {
    for (const row of ['QWERTYUIOP', 'ASDFGHJKL', '+ZXCVBNM-']) {
        const line = document.createElement('div');
        for (const key of row) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.key = { '+': 'Enter', '-': 'Backspace' }[key] ?? key;
            button.textContent = { '+': 'Tentar', '-': '⌫' }[key] ?? key;
            if (key === '-') button.setAttribute('aria-label', 'Apagar');
            if ('+-'.includes(key)) button.className = 'wide';
            line.append(button);
        }
        keyboard.append(line);
    }
    // Keeps the focus where it was, so the space bar or Enter doesn't press the last key again
    keyboard.addEventListener('pointerdown', (event) => event.preventDefault());
    keyboard.addEventListener('click', (event) => { const key = event.target.closest('button')?.dataset.key; if (key) press(key); });
}

function buildBoard() {
    board.style.setProperty('--letters', length);
    board.append(...Array.from({ length: MAX_GUESSES }, () => {
        const row = document.createElement('div');
        row.className = 'row';
        row.append(...Array.from({ length }, (_, i) => {
            const tile = Object.assign(document.createElement('div'), { className: 'tile' });
            tile.style.setProperty('--i', i);
            return tile;
        }));
        return row;
    }));
}

function showTyped() {
    [...rowOf(guesses.length).children].forEach((tile, i) => {
        tile.textContent = typed[i] ?? '';
        tile.classList.toggle('filled', i < typed.length);
    });
}

function paintKeys(guess, result) {
    [...guess].forEach((letter, i) => {
        const key = keyboard.querySelector(`[data-key="${letter}"]`);
        if ((RANK[result[i]] ?? 0) > (RANK[key.dataset.state] ?? 0)) {
            key.dataset.state = result[i];
            key.setAttribute('aria-label', `${letter}, ${NAMES[result[i]]}`);
        }
    });
}

async function reveal(index, animate) {
    const guess = guesses[index], result = results[index];
    const row = rowOf(index);
    [...row.children].forEach((tile, i) => {
        tile.textContent = guess[i];
        tile.style.setProperty('--delay', animate ? `${i * FLIP}ms` : '0ms');
        tile.classList.remove('filled');
        tile.classList.add(result[i]);
        if (animate && FLIP) tile.classList.add('flip');
    });
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', [...guess].map((letter, i) => `${letter} ${NAMES[result[i]]}`).join(', '));
    if (animate && FLIP) await wait(length * FLIP + 250);
    paintKeys(guess, result);
}

function finish({ won, word }, animate) {
    over = true;
    if (won && animate && FLIP) rowOf(guesses.length - 1).classList.add('won');
    message.textContent = won ? `${PRAISE[guesses.length - 1]} A palavra é ${word}.` : `A palavra era ${word}. Fica para a próxima.`;
    keyboard.hidden = true;
    $('end').hidden = false;
}

async function ask(list) {
    const response = await fetch(api, { method: 'POST', body: JSON.stringify({ guesses: list }) });
    if (!response.ok) throw new Error(response.status);
    return response.json();
}

function shake(text) {
    message.textContent = text;
    const row = rowOf(guesses.length);
    row.classList.remove('shake');
    void row.offsetWidth; // restarts the animation
    row.classList.add('shake');
}

async function submit() {
    if (typed.length < length) { shake(`A palavra tem ${length} letras.`); return; }
    if (guesses.includes(typed)) { shake('Já tentou essa palavra.'); return; }
    busy = true;
    message.textContent = '';
    try {
        const answer = await ask([...guesses, typed]);
        guesses.push(typed);
        results = answer.results;
        typed = '';
        localStorage.setItem(storage, JSON.stringify(guesses));
        await reveal(guesses.length - 1, true);
        if (answer.over) finish(answer, true);
    } catch {
        message.textContent = 'Sem ligação. Tente outra vez.';
    }
    busy = false;
}

function press(key) {
    if (busy || over) return;
    if (key === 'Enter') { submit(); return; }
    if (key === 'Backspace') typed = typed.slice(0, -1);
    else if (typed.length < length) typed += key;
    message.textContent = '';
    showTyped();
}

addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('a, button') && event.key === 'Enter') return;
    const letter = event.key.normalize('NFD')[0].toUpperCase(); // "ã" counts as "A"
    if (event.key === 'Enter' || event.key === 'Backspace') { event.preventDefault(); press(event.key); }
    else if ([...event.key].length === 1 && /^[A-Z]$/.test(letter)) press(letter);
});

$('share').addEventListener('click', async () => {
    const squares = { correct: '🟩', present: '🟨', absent: '⬛' };
    const won = results.at(-1).every((r) => r === 'correct');
    const text = `Termo Personalizado ${won ? guesses.length : 'X'}/${MAX_GUESSES}\n\n${results.map((r) => r.map((x) => squares[x]).join('')).join('\n')}\n`;
    const label = { copied: 'Copiado', failed: 'Não foi possível copiar' }[await share(text, location.href)];
    if (!label) return;
    $('share').textContent = label;
    setTimeout(() => { $('share').textContent = 'Partilhar resultado'; }, 2000);
});

function saved() {
    try {
        const list = JSON.parse(localStorage.getItem(storage));
        return Array.isArray(list) ? list : [];
    } catch { return []; }
}

async function start() {
    try {
        const response = await fetch(api);
        if (response.status === 404) { message.textContent = 'Este jogo não existe. Confirme o link.'; return; }
        if (!response.ok) throw new Error(response.status);
        const game = await response.json();
        length = game.length;
        const before = saved();
        const answer = before.length ? await ask(before) : null;
        if (game.hint) { $('hint').textContent = `Pista: ${game.hint}`; $('hint').hidden = false; }
        buildKeyboard();
        buildBoard();
        keyboard.hidden = false;
        message.textContent = before.length ? '' : `Adivinhe a palavra de ${length} letras.`;
        if (answer) {
            guesses = before;
            results = answer.results;
            for (let i = 0; i < guesses.length; i += 1) await reveal(i, false);
            if (answer.over) finish(answer, false);
        }
        busy = false;
    } catch {
        message.textContent = 'Não foi possível carregar o jogo. Recarregue a página.';
    }
}
start();
