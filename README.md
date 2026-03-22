## Ce include proiectul

- scena 3D completa, cu teren procedural si platforme generate dinamic
- model extern `.obj` pentru personaj
- miscare cu tastatura
- manipulare a dronei cu mouse-ul si tastatura
- lumini, materiale, texturi si particule
- scor curent si best score salvat in `localStorage`

## Structura proiectului

- `index.html` - structura paginii si HUD-ul jocului
- `style.css` - stilurile interfetei
- `script.js` - logica jocului, scena Three.js, camera, player, platforme, scor
- `assets/models/jumper_bot.obj` - modelul 3D al personajului

## Pornire locala

1. Instalezi dependintele:

```bash
npm install
```

2. Pornesti proiectul in development:

```bash
npm run dev
```

3. Deschizi in browser adresa afisata in terminal, de obicei:

```text
http://localhost:5173
```

## Build productie

Pentru versiunea finala:

```bash
npm run build
```

Fisierul optimizat este generat in directorul `dist/`.

## Controale

- `W A S D` sau sagetile - miscare
- `Space` - saritura
- click pe drona + drag - mutare drona
- `Q / E` - rotire drona cand este selectata
- drag pe scena - rotire camera
- `R` - restart

## Observatii

- scorul maxim este salvat local in browser
- jocul continua la infinit si se termina doar cand jucatorul cade
