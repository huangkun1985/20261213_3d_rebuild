# 唐樓新生 · 施工篇 · Cycles

在 [播放器](../../video/index.html) 切換有字幕及無字兩版。兩版均為直式 1080 × 1920、30 fps、60 秒，使用同一首 120 BPM 配樂及施工擬音。上一剪輯版保留在 [site.html](../../video/site.html)。

## 影像製作

- 沿用單位模型及 28 段運鏡。匯出器在建立場景前將施工手臂組件替換成沒有幾何的變換節點。鏡頭內的工具、動作及材料保留，沒有手、手套、袖口或相關投影。網頁互動模型及舊剪輯的程式保持原狀。
- Chrome 只取出場景幾何、貼圖、相機及運動資料。Blender Cycles 用 RTX 4090 的 OptiX 裝置獨立追蹤每格光線，AgX 色調映射，32 至 96 次自適應採樣，最多 9 次反彈。固定取樣種子，使用反照率和法線輔助 OptiX 降噪，動作鏡頭設定短快門。
- 使用外牆窗光、太陽、吊燈及局部補光。外景為推算的鄰廈。木紋採用漫反射、粗糙度及法線貼圖。防水層、白底及綠漆的著色器跟隨滾筒，分開計算新漆邊沿和之前的刷痕。
- 全片保留原有分鏡，以工序局部特寫及剪接表達不同施工日。房屋佈局及工序採用現有模型及推算，鏡頭是 CG 模擬。

## 重製

由專案根目錄以 PowerShell 執行。需要現有 npm 依賴、Chrome、Blender 5.2、支援 libass 及 libx264 的 FFmpeg、ffprobe、Python 與 Pillow、NumPy、SciPy、SoundFile。Blender 路徑在 master.ps1。

```powershell
node film/cycles/export.mjs
.\film\cycles\master.ps1
.\film\cycles\deliver.ps1
```

渲染時勿同時匯出到相同目錄。中斷後只需再執行 master.ps1，已完成的四位數 PNG 會跳過。更動模型或鏡頭時，先為新畫格設定獨立目錄，以免混入舊畫格。單獨試算可用以下指令。

```powershell
& 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b --factory-startup --python-exit-code 1 -P film/cycles/render.py -- --width 540 --spp 32 --frames 389,631,712,1126,1722 --out preview
```

deliver.ps1 讀取 output/cycles/master 的 0000.png 至 1799.png，從 output/site/score.wav 混入音軌，輸出 Rec.709 H.264 CRF 14 及 AAC 48 kHz 立體聲。驗證包含整片解碼、音畫長度、黑格及停格檢查、Chrome 跳轉與版本切換。
