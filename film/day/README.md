# 午光　廣東道

[播放器](../../video/index.html) · [分鏡表](分鏡.md) · [全屋漫遊](../../index.html) · [原屋](../../index.html#original)

60 秒，720 × 1280。每秒 12 個 Cycles 姿態，每格放兩幀，24 fps 輸出，H.264 BT.709，48 kHz 雙聲道 AAC。字卡和無字版共用畫面與混音。沒有輸出 1080p。

## 場景和限制

客廳取自 `output/salon/Salon.blend`，另四間取自 `output/home` 的 Bedroom-A、Bedroom-B、Kitchen 和 Bath。各房間沿用靜幀的近側剖切機位，施工按組件分批拍攝。養護及檢測時間用光線與剪接省略。局部有短距離落位，並未模擬工人搬運、流體或全程剛體碰撞。管線和遮蔽尺寸仍屬推算，不能用作施工依據。

漫遊把五個場景的陳設對齊既有平面。`assets/day/home.bin` 含 143 組共 2,093,208 個三角面，網頁另設即時材質、互動設備、門窗和管線。主臥門改向客廳開，兒童房採薄毯。碰撞測試檢查六個進房位置，以及每扇門 31 個開合角度對完工陳設，範圍不包含所有組件間的任意姿勢。

## 在專案根目錄重建

物件組別依照原版工程排序，若編輯過來源檔，先核對 `audit.py` 產生的 0–4.json 與 `web.py`、`day.py` 內相應索引。渲染會略過已存在的幀。重做時請保留原結果，另選新目錄名並同步改 `finish.py` 的 pose 函數。

```powershell
$blender = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 -P film/day/audit.py
& $blender -b --factory-startup --python-exit-code 1 -P film/day/web.py
npm run build
node film/day/checkSpace.mjs
node verify.mjs
node renovation-test.mjs
& $blender -b --factory-startup --python-exit-code 1 -P film/day/day.py -- v2 720 32 '1,2,3,5,6,7,13,14,15'
& $blender -b --factory-startup --python-exit-code 1 -P film/day/day.py -- v3 720 32 '4,8,9,10,11,12'
python film/day/score.py
python film/day/finish.py
node film/day/player-test.mjs
```

使用 RTX 4090 OptiX。試片限制細分層級並略去微纖維。合成用 FFmpeg、libass、Noto Serif SC 和 Noto Sans SC。音樂使用 NumPy、SciPy、SoundFile 和 `output/day/vendor` 內的 tinysoundfont。

## 音樂與聲音

原創編曲 120 BPM，30 小節。調整逐音速度、起音時間、音高、聲像和空間殘響。`output/day/Afternoon.wav` 為含擬音的 24 位元混音，`music.wav` 為乾聲音樂。

- Alexander Holm 的 [Salamander Grand Piano](https://github.com/Tonejs/audio/tree/master/salamander)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。取用 Tone.js 音庫的 C、Ds、Fs、A 各第 2 至 6 組樣本，剪裁、濾波及移調。
- S. Christian Collins 的 [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS)，本機檔案 `output/day/band.sf2`。包含結他、低音、弦樂、鼓與鼓刷音色。
- 木扣及開關取自[既有 CC0 錄音](../../assets/sfx/CREDITS.md)，經剪短、變速及重新定位。

