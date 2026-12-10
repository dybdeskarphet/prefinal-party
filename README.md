# Party Playground

Lightweight real-time pixel-art 2D multiplayer party room built for phones and a shared projector screen.

**Stack:** Bun (HTTP + binary WebSocket pub/sub) · TypeScript · Vite · PixiJS v8

## Setup

```bash
cp .env.example .env   # set SCREEN_PASSWORD and PUBLIC_URL
bun install
bun run build
bun run start
```

Development mode (hot reload):

```bash
bun run assets
bun run dev:server     # terminal 1
bun run dev:client     # terminal 2
```

## Routes

- `/` — Player room (mobile joystick, character customization, emotes, props & seating)
- `/screen` — Password-protected full-room projector view with QR code & moderation
