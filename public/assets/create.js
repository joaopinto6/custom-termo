import { copy, share } from './share.js';

const $ = (id) => document.getElementById(id);
const word = $('word'), message = $('message');
let url = '';

// One tile per letter, and a dashed one for the next, so it's clear the word can have any length
function preview() {
    const letters = [...word.value.trim().normalize('NFC').toUpperCase()];
    const tiles = Array.from({ length: Math.min(letters.length + 1, word.maxLength) }, (_, i) => {
        const tile = document.createElement('div');
        tile.className = letters[i] ? 'tile correct' : 'tile next';
        tile.textContent = letters[i] ?? '';
        return tile;
    });
    $('preview').style.setProperty('--letters', tiles.length);
    $('preview').replaceChildren(...tiles);
}
word.addEventListener('input', () => { message.textContent = ''; preview(); });
preview();

$('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter ?? $('form').querySelector('button');
    button.disabled = true;
    message.textContent = '';
    try {
        const response = await fetch('/api/games', { method: 'POST', body: JSON.stringify({ word: word.value, hint: $('hint').value }) });
        const data = await response.json();
        if (response.ok) {
            url = `${location.origin}/game.html?gameId=${data.id}`;
            $('link').textContent = url;
            $('open').href = url;
            $('form').hidden = true;
            $('ready').hidden = false;
            $('share').focus();
        } else {
            message.textContent = data.error;
            word.focus();
        }
    } catch {
        message.textContent = 'Não foi possível criar o jogo. Tente outra vez.';
    }
    button.disabled = false;
});

const told = { copied: 'Link copiado.', failed: 'Não foi possível copiar. Selecione o link e copie-o.' };
$('share').addEventListener('click', async () => { message.textContent = told[await share('Consegue adivinhar a minha palavra?', url)] ?? ''; });
$('copy').addEventListener('click', async () => { message.textContent = told[await copy(url)]; });
$('again').addEventListener('click', () => {
    $('form').reset();
    preview();
    $('form').hidden = false;
    $('ready').hidden = true;
    message.textContent = '';
    word.focus();
});
