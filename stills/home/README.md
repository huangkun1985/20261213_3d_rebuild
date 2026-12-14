# 廣東道 · 午光

在瀏覽器開啟 [全屋圖集](../../renders/home.html)。底部切換房間，左右方向鍵換圖，按一下相片切換原像素及全圖。放大後可拖動，按 Esc 復原。圖集直接讀取同一目錄的五張 PNG。客廳沿用 Salon.png。

## 四個獨立攝影場景

| 成圖 | 估算淨尺寸 | 取景及細節 |
| --- | --- | --- |
| [主臥](../../renders/Bedroom-A.png) | 2.48 × 2.55 m | 橡木格柵、窗花、窗機、雙人床和床頭燈 |
| [兒童房](../../renders/Bedroom-B.png) | 2.48 × 2.55 m | 窗前書桌、單人床、絨毛小熊、棉繩地毯 |
| [廚房](../../renders/Kitchen.png) | 1.38 × 1.67 m | 斜望工作枱和玄關，枱面高 855 mm |
| [浴室](../../renders/Bath.png) | 1.51 × 2.48 m | 從門口望向窄窗，左側雙摺門、抽氣扇、明喉及鏡櫃 |

尺寸依據原模型及照片推算，窗外樓景也是模擬。兩房採用近側牆對鏡頭不可見的拍法，廚房取景省去近側部分隔牆和門套。這些機位適合展示裝修，不能用來量度現場淨距。四個場景專供靜幀，未替換網頁漫遊模型。

## 製作與重現

已封裝的 Blender 工程及線性 EXR 位於 [output/home](../../output/home/)，各自與成圖同名。可以直接開啟 .blend 重拍。若用腳本重建，須保留本專案原有材質、stills/linen、stills/salon、stills/studio 及兩個 duvet*.npy 快取。兩床被面分別以 Blender Cloth 在床褥碰撞體上落布 106 幀，另建翻邊、流蘇和枕套。重算被面可分別執行 bake.py 的 A 及 B 模式。

本次用 Blender 5.2 Cycles、RTX 4090 OptiX、128 至 512 自適應採樣、閾值 0.006、最高 15 次反彈、OpenImageDenoise。成圖為原生 1920 × 1080，AgX 色調映射後輸出 16-bit RGB PNG。EXR 保留場景線性亮度。

從專案根目錄執行以下 PowerShell。相同檔名會覆寫 output/home 內的渲染及工程，圖集版本另存於 renders。

```powershell
$blender = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
# 如需重新計算被面才執行以下兩行
# & $blender -b --factory-startup --python-exit-code 1 -P stills/home/bake.py -- A
# & $blender -b --factory-startup --python-exit-code 1 -P stills/home/bake.py -- B
& $blender -b --factory-startup --python-exit-code 1 -P stills/home/run.py -- main Bedroom-A 1920 512
& $blender -b --factory-startup --python-exit-code 1 -P stills/home/run.py -- child Bedroom-B 1920 512
& $blender -b --factory-startup --python-exit-code 1 -P stills/home/run.py -- kitchen Kitchen 1920 512
& $blender -b --factory-startup --python-exit-code 1 -P stills/home/run.py -- bath Bath 1920 512
node stills/home/validate.mjs
```

