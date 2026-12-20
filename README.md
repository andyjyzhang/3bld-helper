# Memo Lab

A focused 3×3 blindfold memorization trainer for the Old Pochmann method and
the standard Speffz letter scheme.

## What it does

- generates 3×3 practice scrambles
- renders the scrambled cube as a 2D net with white on top and green in front
- times the memorization phase
- validates edge and corner targets by replaying the entered Old Pochmann memo
- accepts valid alternative cycle breaks and memo orders
- tracks valid-attempt average, personal best and recent times on the current device
- toggles a Speffz letter overlay (with buffer stickers marked) on the cube net
- light and dark themes

### Method guide (`/guide`)

A learning roadmap from Old Pochmann → letter pairs → M2 → Orozco → 3-Style →
beyond, with what to learn at each stage, when to move on, key algorithms, and
curated videos/docs (J Perm, Jack Cai, eLimeback, speedsolving wiki, BLDDB…).
Stages can be marked as learned; progress is saved on the device. Content lives
in `lib/guide.ts`.

The current buffer convention is UR for edges and UBL for corners.

## Run locally

```bash
npm install
npm run dev
```

Create a deployment build with `npm run build`.