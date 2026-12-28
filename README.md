# Sheen Jung ❄

**Created by huzaifferooz**

An original browser-based 3D snowball arena inspired by Kashmir's winter villages. The game includes four pheran-wearing characters, solo bots, room-code multiplayer for up to eight players, voice chat, snowball combat, and original Kashmiri-style voice reactions.

## Run this project

Requirements: Node.js 22+, npm and a Cloudflare account for online hosting.

### Local development

1. Open this repository in a terminal.
2. Run `npm install`.
3. Run `npm run db:local` to create the local tables.
4. Run `npm run dev` and open the local URL that Wrangler prints.

### Publish online with multiplayer

1. Run `npx wrangler login`.
2. Create a D1 database using `npx wrangler d1 create sheen-jung`.
3. Copy the database ID printed by Wrangler into `wrangler.toml` in place of the all-zero placeholder.
4. Run `npm run db:remote`.
5. Run `npm run deploy`.
6. Open the HTTPS URL printed by Wrangler. Share it with friends; create or join a room using its code.

GitHub is the source repository. GitHub Pages is static hosting and cannot run the room database or WebRTC signaling API. Use a Worker deployment for the full multiplayer experience.

## Controls

- WASD / arrow keys: move.
- Shift: sprint.
- Mouse: aim, click to throw; space also throws.
- M: play a voice reaction.
- Phones: use the joystick and throw button.
- Multiplayer: opt in to the microphone with the mic button.

## Architecture

- Browser: original 3D geometry, Three.js WebGL rendering, CPU perspective fallback; responsive controls and locally stored preferences.
- Worker + D1: private room codes, player states, score and health, signaling.
- WebRTC: opt-in peer-to-peer audio with public STUN servers. No audio is recorded by the game. Some restrictive networks may need a TURN relay (not included).
- Original generated splash art and original generated voice clips, supplied as game assets.
- Third-party Three.js license: `public/vendor/THREE-LICENSE.txt`.

This is an initial playable prototype. It has no accounts, ranked matchmaking, dedicated low-latency game servers, TURN relay, or production anti-cheat. WebGL performance depends on device; software fallback is included.
