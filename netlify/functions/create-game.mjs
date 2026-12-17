import { nanoid } from 'nanoid';
import { getStore } from '@netlify/blobs';

export default async (request) => {
  const body = await request.json().catch(() => null);
  const word = typeof body?.word === 'string' ? body.word.trim().normalize('NFC').toUpperCase() : '';
  if (!/^\p{L}{2,15}$/u.test(word)) return Response.json({ error: 'Escreva uma só palavra, com 2 a 15 letras.' }, { status: 400 });

  const gameId = nanoid();
  await getStore('customWordleGames').set(gameId, word);
  return Response.json({ gameId });
};

export const config = { path: '/create-game', method: 'POST' };
