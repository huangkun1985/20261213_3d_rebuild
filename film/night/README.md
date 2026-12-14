# 午光 · 太子廣東道

直式初版採用 720 × 1280，60 秒，24 fps。畫面按每秒 12 個姿勢拍攝，每個姿勢保留兩格，營造定格延時感。最後半秒保留亮燈畫面。

## 畫格來源

| 秒數 | 畫格 | 內容 | 目錄 |
|---|---|---|---|
| 0–4 | 0000–0047 | 拆踢腳線、起舊地板、鏟舊面層 | fitN |
| 4–12 | 0048–0143 | 裝設管道、回填、封板、防水、蓄水測試與鋪磚 | wetN |
| 12–16 | 0144–0191 | 廚房泥水、吊櫃、地櫃及石面 | fitN |
| 16–26 | 0192–0311 | 客廳批灰髹漆、木地板和收口 | select |
| 26–34 | 0312–0407 | 主臥地板、四幅預製板、燈具與浴室潔具 | wetN |
| 34–52 | 0408–0623 | 廚房電器、主臥、兒童房與客廳家具 | fitN |
| 52–54 | 0624–0647 | 茶几近景 | select |
| 54–60 | 0648–0719 | 日落、室內燈及對面樓宇窗燈分批亮起 | night，0714 起沿用 0713 |

所有畫格目錄位於 output/day。select 是上一版的 Cycles 原始畫格。燈光及對面住戶亮燈位置按場景設計，工程細節屬示意。

## 重建

在專案根目錄執行。沿用 film/day/day.py 的場景、鏡頭及材質設定。需要 Blender 5.2、OptiX、RTX 4090、專案原始 blend 及 JSON 索引，另需 Node、Playwright、Chrome、Python、NumPy 和 FFmpeg。渲染器會跳過目標目錄內已存在的畫格。若要改版可另取輸出目錄名並調整 finish.py 的 pose 函式。

```powershell
$blender = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 -P film/night/night.py -- night 720 48 '15' all
& $blender -b --factory-startup --python-exit-code 1 -P film/night/night.py -- wetN 720 32 '2,3,9,8' all
& $blender -b --factory-startup --python-exit-code 1 -P film/night/night.py -- fitN 720 32 '11,12,13,10,4,1' all
node film/night/audio.mjs
python film/night/finish.py
python film/night/verify.py
Copy-Item video/nightfall.html video/index.html
node film/night/player-test.mjs
```

混音採用預演第四版音軌，以 OfflineAudioContext 輸出。配樂 Good Times 由 Alex-Productions 創作，出版時附上 [署名文字](../../video/rehearsal/music.txt)。兩版 MP4 的 comment 均包含此文字。
