# Slattz

A mobile-first friend-finding app for ages 13 and up. Sign in with email or Apple, finish profile setup, then browse people in your age group, send a chat request from the card, and review incoming requests in Chats before accepting. Swipe cards show name, age, and city at the top, with miles optional from Profile filters. Slime is the in-app currency for boosts, glow requests, and shoutouts.

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Local development uses PGlite. No API keys are required. Continue with Apple uses a labeled demo flow until Apple OAuth secrets are configured.

## Safety

- Ages under 13 are blocked.
- Age groups are locked: 13–15, 16–17, and 18+. People can only browse, request, and chat inside their own age group.
- Adults can narrow their filter within 18+. Teen filters stay locked to their age group.
- Teen sample profiles use illustrated avatars.
- Every card and chat includes mute, block, and report.

## Data

Published hosting uses Postgres when `DATABASE_URL` is set. Local runs store data in `.pglite/`.
