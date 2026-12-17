# Termo Personalizado

A Wordle-style game where you pick the secret word, of 2 to 15 letters, and send friends a link to guess it. Accents don't count.

**https://specialtermo.netlify.app**

The pages are in `public/` (HTML, CSS and JavaScript, no build step). Two Netlify functions save each word in Netlify Blobs under a random id and read it back.

## Run it

```
npm install
npx netlify-cli dev
```
