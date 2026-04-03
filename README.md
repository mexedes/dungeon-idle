# Dungeon Idle

Idle/incremental game — you are the dungeon boss.

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Engine | Phaser 3 | Mature HTML5 framework, idle-game friendly, large community |
| Language | TypeScript | Type safety, faster refactoring, better DX |
| Bundler | Vite | Fast HMR, small output, first-class TS support |
| Hosting | Cloudflare Pages (planned) | Free static hosting, global edge CDN |
| Backend (MVP) | localStorage only | Zero infra cost; cloud save via Supabase post-MVP |

## Getting Started

```bash
npm install
npm run dev        # start dev server at http://localhost:5173
npm run build      # production build → dist/
npm run type-check # type-check without emitting
```

## Project Structure

```
src/
├── main.ts          # Phaser game config + scene list
├── scenes/
│   ├── BootScene.ts    # initializes save system
│   ├── PreloadScene.ts # asset loading
│   ├── MainScene.ts    # core game loop (idle tick, tap, offline earnings)
│   └── UIScene.ts      # HUD overlay (gold, upgrades, prestige)
├── systems/
│   └── SaveSystem.ts   # localStorage persistence + migration
├── types/
│   └── index.ts        # shared types + default state
└── utils/
    └── format.ts       # number formatting helpers
```

## MVP Checklist

- [x] 5 dungeon floors
- [x] 8 monster types with upgrade paths
- [x] 4 trap types
- [x] Tap combat (bonus gold per click)
- [x] Offline earnings (up to 8h)
- [x] Prestige system (Dungeon Gems)
- [x] Basic upgrade panel UI
- [x] Save/load (localStorage)
- [x] 1 rewarded ad placement (2× income boost for 5 min; stub SDK — swap `AdService.watchRewardedAd()` for real SDK)
