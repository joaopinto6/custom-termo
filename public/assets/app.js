const $ = (id) => document.getElementById(id);

// Accents don't count, so "pao" matches "PÃO", and "c" matches "Ç"
const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

// Each letter of the word can only be matched once: first the right places, then the wrong ones
function colour(guess, word) {
    const left = [...plain(word)], letters = [...plain(guess)];
    const result = letters.map(() => 'absent');
    letters.forEach((letter, i) => { if (left[i] === letter) { result[i] = 'correct'; left[i] = null; } });
    letters.forEach((letter, i) => {
        const at = left.indexOf(letter);
        if (result[i] === 'absent' && at >= 0) { result[i] = 'present'; left[at] = null; }
    });
    return result;
}

if ($('createForm')) {
    $('createForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        $('createGameBtn').disabled = true;
        $('message').textContent = '';
        try {
            const response = await fetch('/create-game', { method: 'POST', body: JSON.stringify({ word: $('customWord').value }) });
            const data = await response.json();
            if (response.ok) {
                const url = `${location.origin}/game.html?gameId=${data.gameId}`;
                $('gameLink').href = $('gameLink').textContent = url;
                $('linkArea').classList.remove('hidden');
            } else {
                $('message').textContent = data.error;
            }
        } catch {
            $('message').textContent = 'Não foi possível criar o jogo. Tente outra vez.';
        }
        $('createGameBtn').disabled = false;
    });
    $('copyBtn').addEventListener('click', async () => {
        await navigator.clipboard.writeText($('gameLink').href);
        $('copyBtn').textContent = 'Copiado';
        setTimeout(() => { $('copyBtn').textContent = 'Copiar link'; }, 2000);
    });
}

if ($('gameBoard')) {
    const MAX_GUESSES = 6;
    const board = $('gameBoard'), input = $('guessInput'), button = $('submitGuessBtn'), message = $('message');
    let word = '', guesses = 0;

    const finish = (text) => {
        message.textContent = text;
        input.disabled = button.disabled = true;
    };

    $('guessForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const guess = input.value.trim().normalize('NFC').toUpperCase();
        if ([...guess].length !== [...word].length) {
            message.textContent = `A palavra tem ${[...word].length} letras.`;
            return;
        }
        colour(guess, word).forEach((result, i) => {
            const tile = board.children[guesses * [...word].length + i];
            tile.textContent = [...guess][i];
            tile.classList.add(result);
        });
        guesses += 1;
        input.value = '';
        message.textContent = '';
        if (plain(guess) === plain(word)) finish('Parabéns! Adivinhou a palavra!');
        else if (guesses === MAX_GUESSES) finish(`Perdeu! A palavra era ${word}.`);
    });

    (async () => {
        try {
            const response = await fetch(`/get-word?gameId=${encodeURIComponent(new URLSearchParams(location.search).get('gameId') ?? '')}`);
            if (response.status === 404) { finish('Este jogo não existe. Confirme o link.'); return; }
            if (!response.ok) throw new Error(response.status);
            word = (await response.json()).word.normalize('NFC').toUpperCase();
            const length = [...word].length;
            board.style.setProperty('--letters', length);
            board.append(...Array.from({ length: MAX_GUESSES * length }, () => Object.assign(document.createElement('div'), { className: 'tile' })));
            input.disabled = button.disabled = false;
            input.focus();
        } catch {
            finish('Não foi possível carregar o jogo. Recarregue a página.');
        }
    })();
}
