# 唐樓新生 · 施工篇

影片在 `video/Prince-Edward-Site-60s.mp4` 及 `video/Prince-Edward-Site-clean.mp4`。用 `video/site.html` 切換兩個版本，上一版的入口在 `video/original.html`。新版 [Cycles 剪輯](../cycles/README.md) 使用 `video/index.html`。

## 鏡頭設計

- `shots.js` 定義 28 個鏡頭。從舊屋及清拆開始，4 至 44 秒以固定機位、工序特寫為主，最後 16 秒返回新居巡覽。每段以該工序開始時的模型作背景，現場動作用獨立的三維物件和局部時間驅動。
- `rig.js` 建立手套、衣袖、工具與材質。`action.js` 負責換場、量度、裝燈與爐具。
- `finishes.js` 以同一滾筒座標控制刷痕和漆層，另設梳齒砂漿和獨立牆磚。`floor.js` 用原有橡木紋理圖逐塊控制板材角度、位置與敲合。
- `join.js` 控制吊櫃鉸位、床板、電批、枕頭、捲毯半徑和茶几面板。
- `camera.js` 在動作段每格取三個時間樣本，按 1620 × 2880 渲染。`lens.js` 使用深度緩衝調節散焦、亮部和鏡頭邊緣。工作燈、窗外日光與燈具隨鏡頭調整。
- `music.py` 延用 120 BPM 原創配樂，按工具接觸時間合成施工聲，門、開關與水聲使用 [CC0 素材](../../assets/sfx/CREDITS.md)。

這是情境動畫，沒有拍攝施工人員，重複工序以代表性局部鏡頭及剪接壓縮時間。工程細節依照推算的單位和設計方案製作。

## 重製

使用上一版的 [本機依賴](../README.md)。在專案根目錄執行以下命令。

```powershell
node film/site/run.mjs proof 360
.\film\site\render.ps1
python film/site/music.py
python film/site/finish.py
python film/site/check.py
node film/site/player-test.mjs
```

`output/site/master-1620` 內的完整 JPEG 會在續算時略過。需要重算某段時，用不同的輸出名稱，例如 `node film/site/run.mjs pickup2 1620 840 960`。檢查新畫格後，將對應檔案複製到 master 目錄，再執行合成及驗證。畫格區間包含起點、不包含終點。
