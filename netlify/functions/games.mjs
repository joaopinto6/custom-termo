import { nanoid } from 'nanoid';
import { getStore } from '@netlify/blobs';
import { check, clean, plain } from '../lib/words.mjs';

const MAX_GUESSES = 6;
const games = () => getStore('customWordleGames');
const fail = (error, status) => Response.json({ error }, { status });

async function create(request) {
  const body = await request.json().catch(() => null);
  const word = clean(body?.word);
  if (!word) return fail('Escreva uma só palavra, com 2 a 12 letras.', 400);
  const hint = typeof body.hint === 'string' ? body.hint.trim().slice(0, 100) : '';
  const id = nanoid();
  await games().set(id, word, { metadata: { hint } });
  return Response.json({ id });
}

export default async (request, context) => {
  const { id } = context.params;
  if (!id) return request.method === 'POST' ? create(request) : fail('Jogo não encontrado.', 404);

  const game = await games().getWithMetadata(id);
  if (!game) return fail('Este jogo não existe. Confirme o link.', 404);
  const word = game.data.trim(), length = [...plain(word)].length;
  if (request.method === 'GET') return Response.json({ length, hint: game.metadata?.hint ?? '' });

  // The word stays on the server until the game ends, so it can't be found in the page
  const body = await request.json().catch(() => null);
  const guesses = body?.guesses;
  const valid = Array.isArray(guesses) && guesses.length >= 1 && guesses.length <= MAX_GUESSES
    && guesses.every((guess) => typeof guess === 'string' && /^[A-Z]+$/.test(guess) && guess.length === length);
  if (!valid) return fail('Tentativa inválida.', 400);
  const won = guesses.at(-1) === plain(word);
  const over = won || guesses.length === MAX_GUESSES;
  return Response.json({ results: guesses.map((guess) => check(guess, word)), won, over, ...(over && { word: word.toUpperCase() }) });
};

export const config = { path: ['/api/games', '/api/games/:id'], method: ['GET', 'POST'] };
