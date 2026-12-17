# Termo Personalizado

A Wordle-style game where you pick the secret word. Choose one of 2 to 12 letters, add a hint if you like, and send the link to a friend, who gets six tries. Accents don't count.

**https://specialtermo.netlify.app**

The pages are in `public/` (HTML, CSS and JavaScript, no build step). `netlify/functions/games.mjs` saves each word in Netlify Blobs and checks the guesses, so the word never reaches the page before the game ends.

## Run it

```
npm install
npx netlify-cli dev
```

`npm test` checks the colouring rules.
