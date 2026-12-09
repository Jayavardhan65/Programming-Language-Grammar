# Fieldnotes — Programming Language Grammar Lab

A responsive educational website for learning Context-Free Grammars and experimenting with a simplified programming language.

## Features
- Home, Learn CFG, Grammar Editor, Simulator, Examples and About pages
- Editable CFG production rules
- Tokenization and grammar-based acceptance testing
- Leftmost derivation trace for accepted strings
- Valid and invalid sample programs
- Responsive cream / forest-green editorial design

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```
Vite outputs the production site to `dist/`.

## Deploy to Render
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Branch: `main`

The app is client-side and requires no environment variables or backend service.
