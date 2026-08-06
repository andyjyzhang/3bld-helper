# Memo Lab

A focused 3×3 blindfold memorization trainer for the Old Pochmann method and
the standard Speffz letter scheme.

## What it does

- generates 3×3 practice scrambles
- renders the scrambled cube as a 2D net with white on top and green in front
- times the memorization phase
- validates edge and corner targets by replaying the entered Old Pochmann memo
- accepts valid alternative cycle breaks and memo orders
- tracks valid-attempt average and personal best on the current device

The current buffer convention is UR for edges and UBL for corners.

## Run locally

```bash
npm install
npm run dev
```

Create a deployment build with `npm run build`.
