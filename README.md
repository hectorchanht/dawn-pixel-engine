# Dawn Pixel Engine Template v1

**[繁體中文](README.md) | [English](README.en.md)**

乾淨重寫（clean-room）之像素遊戲範本，依循 Lauren Tan 公開講述之 tibo.dog 架構：deterministic sim、
零 binary 素材、合成音效、容量預算關卡、以 lint 把守限制。未抄任何 code；全部 code 為 Dawn 所寫，採用 MIT 授權。
Canon：Dawn-Poteto-Standard.md。

## 開新遊戲
1. 複製此資料夾並改名，修改 `index.html` 之 title、meta 及 og。
2. 在 `src/sprites.js` 定義 sprite（共用調色盤，每個 8x8，逐行以文字寫成）。
3. 在 `src/sim.hot.js` 調校 sim 常數（出怪、傷害、經驗曲線）。
4. 在 `src/audio.js` 以文字 pattern 寫歌。
5. 執行關卡：`npm test`（即 node --test；測試本身已包括 lint-hot、容量預算、determinism 及 bot 平衡檢查）。
6. 將 `dist/` 當作靜態檔案部署（Cloudflare Pages）；其內容與 `index.html` + `src/` 逐 byte 相同
   （以 `diff -r src dist/src` 核對）。Seed 挑戰連結 `?seed=XXXX` 自動生效。

## 架構
```
input ─> fixed-timestep sim (src/sim.hot.js, deterministic, pooled entities)
              │  seeded RNG streams: map / spawn / loot / event (src/rng.js)
              ├─> canvas renderer (src/main.js) + code atlas (src/sprites.js,
              │   built at boot in memory, not at build time)
              └─> chip synth audio (src/audio.js, square/triangle/noise, text song)
tools/bot.mjs  headless bot: balance + sim ms/tick + replay hash (not fps;
               fps is measured in the browser HUD on boot)
```

上圖由上而下：輸入進入固定時步之 sim（deterministic，實體用 pool 重用），亂數分地圖、出怪、掉寶、事件四條 seed stream；
sim 之結果交 canvas renderer 及 chip 合成音效輸出。圖集在啟動時於記憶體生成，並非 build 時生成。
`tools/bot.mjs` 為無畫面 bot，量度平衡、每 tick 之 sim 毫秒及 replay hash；不量 fps，fps 由瀏覽器 HUD 在啟動時量度。

繪圖選用 Canvas 2D，不用 three.js。像素倖存者遊戲屬 2D，由單一圖集 drawImage 即為 renderer；
`evidence/measurements.json` 之 500 實體壓力數字，量度的是無畫面 sim 每 tick 毫秒，並非 canvas fps。
Canvas 不增加任何依賴容量，亦無授權負擔。若某款 Dawn 遊戲確需 2.5D／3D，可只在 renderer 層換用
three.js（MIT），sim 保持不變。

## 機制 → 把關工具
| 機制 | 把關工具 |
|---|---|
| 首次下載 ≤200KB gz（目標 124），總出貨 ≤300 | `tools/budget.mjs` 分別量度 index+src（首次）及 dist/（總計），任何一項超標即 fail |
| Hot path 不得有被禁之記憶體分配寫法、Math.random 或註解 | `tools/lint-hot.mjs` 檢查 `*.hot.js` 中 `create*` 以外部分（禁 new／push／spread／closure；object literal 不在檢查之列） |
| Seed 固定、可 replay | `tests/engine.test.mjs`：同一 seed 之 hash 必須相等 |
| 平衡／存活曲線 | `tools/bot.mjs` 無畫面 bot 統計 |
| 遊戲素材零 binary | Sprite 及音效皆為 code；dist/ 不含圖片或音效檔。`evidence/*.png` 截圖屬驗證紀錄，並非遊戲素材 |
| URL 帶 seed、挑戰連結 | `src/main.js` 載入頁面時寫入 `?seed=`，分享按鈕複製挑戰文字 |

## Demo
倖存者類玩法：WASD／方向鍵／拖曳移動，自動攻擊，拾寶石，升級選項，附 seed 挑戰連結。
執行 `npm run serve`，再開 localhost。

已知缺口：`index.html` 已有 og:title／description／type，尚欠 og:image 及 og:url；以此範本製作之遊戲，
宣傳前須先加 1200x630 連結卡。
