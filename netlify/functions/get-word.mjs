import { getStore } from '@netlify/blobs';

export default async (request) => {
  const gameId = new URL(request.url).searchParams.get('gameId');
  const word = gameId && await getStore('customWordleGames').get(gameId);
  return word ? Response.json({ word }) : Response.json({ error: 'Jogo não encontrado.' }, { status: 404 });
};

export const config = { path: '/get-word', method: 'GET' };
