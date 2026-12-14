# 午光 · 太子廣東道

56 秒直式成片使用 `video/cut/timeline.js` 的 15 段剪接時間和字卡。片頭每組 39 格，共 156 格。主片每秒 12 個姿態，每個姿態曝光兩格。全片 24 fps，共 1,344 格。夜景尾段延長最後一個姿態至半秒，沒有淡黑。片頭四張樓盤照片保留原始比例及浮水印。聲音使用純音效母帶，變速時保持音高。

`room.py` 按相片推算將浴室淨闊調為約 1.16 米，保留 2.48 米進深。這是動畫用的重建尺寸，尚未現場量度。座廁、窗框和洗手盆尺寸不隨牆身縮放。`assembly.py` 管理封管、安裝工序、床頭飾板與廚房物品組別。

## 在專案根目錄重建

沿用現有 `output/day` 的物件清單、原始 Blender 場景、`output/compare/reel.wav`、思源黑體香港版和四張原相。使用 Blender 5.2、FFmpeg、Python 的 numpy、soundfile、fonttools 及專案的 Playwright。執行前先備份現有成片和播放頁。已存在的 PNG 會跳過，修改分鏡時需先另存舊畫格。

```powershell
$blender = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 -P film/hk1080/match.py -- ../hk1080/match 1080 96 '4,1,2,3' saveRoom
& $blender -b --factory-startup --python-exit-code 1 -P film/hk1080/film.py -- ../hk1080/frames 1080 40 '1,2,3,5,6,7,8,9,10,11,12,13,14,15' all
& $blender -b --factory-startup --python-exit-code 1 -P film/hk1080/film.py -- ../hk1080/patch 1080 40 '4' all
python film/hk1080/finish.py
node film/hk1080/verify.mjs
```

第 4 鏡以 `patch` 內的廚房木工畫格為準，已移除提早出現的砧板把手及花盆底部。`finish.py` 會由 PNG 直接編碼、完整解碼檢查，再更新 `video/Noon-ASMR-1080p.mp4` 及 `video/index.html`。原剪接預覽保留於 `video/preview.html`。
