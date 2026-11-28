# FormCoach

Real-time workout form correction from your phone camera, in English & Bangla.

- 112 exercises across 10 categories with live rep counting and form scoring
- MediaPipe pose tracking (CDN) with a graceful simulation fallback
- Animated articulated human figures on light-yellow stages
- Tap any exercise for full description: muscles worked, step-by-step how-to, coach tips

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

Camera tracking needs HTTPS (or localhost) and a device with a camera.
