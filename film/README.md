# 唐樓新生

成片和離線播放器在 `video/`。主版與無字版使用同一組 26 個運鏡和同一條立體聲音軌。這是使用現有 Three.js 單位模型製作的裝修預演。鏡頭以工序和房間分段，34 秒先俯瞰兩房布局，36 秒起分房展示家具進場，44 秒起巡覽，56 秒轉入夜景。

## 重製

從專案根目錄執行。使用專案的 Node 依賴、Chrome、支援 WebGL 2 的顯示卡、Python 的 NumPy、SciPy、SoundFile、Pillow，以及含 libass 和 libx264 的 FFmpeg。字幕使用 Noto Serif SC、Microsoft JhengHei 和 Arial。

```powershell
node film/run.mjs proof 360
for ($start=0; $start -lt 1800; $start+=300) {
    node film/run.mjs master 1620 $start ($start+300)
    if ($LASTEXITCODE -ne 0) { throw "Render failed at batch $start" }
}
python film/music.py
python film/finish.py
python film/check.py
node film/player-test.mjs
```

`shots.js` 定義以秒和米為單位的運鏡、工序及節拍。每拍 15 格，每小節 60 格。`camera.js` 使用 4096 陰影圖、全解像度環境遮蔽及 ACES 色調映射。中間檔在 `output/movie/master-1620/`，輸出會跳過已有的畫格。改鏡後可用另一個目錄名重算指定範圍，例如 `node film/run.mjs retake 1620 1680 1800`，核對後再更新對應的 master 畫格。區間不包括終點。合成時用 Lanczos 縮至 1080 × 1920，H.264 / AAC 48 kHz，30 fps。

音樂由 `music.py` 原創合成，120 BPM。雙摺門、燈掣及用水的聲音用現有 CC0 素材混音，來源見 [音效清單](../assets/sfx/CREDITS.md)。
