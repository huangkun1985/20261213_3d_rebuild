# 午光 · 客廳全景

[網頁看圖](../../renders/salon.html) · [原生 1080p PNG](../../renders/Salon.png) · [Blender 5.2 工程](../../output/salon/Salon.blend) · [線性 EXR](../../output/salon/Salon.exr) · [渲染日誌](../../output/salon/Salon.log)

從飯廳向前窗取景。相機高 1.114 m，36 mm 寬片門，22.61 mm 鏡頭，水平機身作垂直移軸，f/4.6，對焦 2.787 m。以原生 1920 × 1080 算圖，採樣 128 至 512，Cycles OptiX，AgX Medium High Contrast，16 位元 RGB。網頁只需要同一目錄的 Salon.png，四個按鈕可分別查看沙發、茶几、窗景與電視牆。

沿用[原客廳尺寸及材質](../studio/README.md)與[近景布料模擬](../linen/README.md)，並對照專案的 01.webp。窗下收納坐凳、可轉向的電視支架、櫃底照明、燈具和房門五金是裝修構想。對樓、室外光線和暗藏構造為推算。本次製作單機位靜幀，沒有更改漫遊版本和動畫。桌面沿用 [Walnut Veneer](https://polyhaven.com/a/walnut_veneer) 等 CC0 貼圖，場景內的本機字型請保留自用。

## 重製

從專案根目錄執行下列 PowerShell 指令。工程檔有封裝資源，可直接重開。從程式生成時需要 stills/studio、stills/linen、stills/macro/surfaces 與 output/linen/study3。wide.py 負責攝影、建築和渲染，details.py 和 finish.py 建造家具與五金，drapes.py 生成窗簾，view.py 生成窗外街景。

```powershell
$exe='D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $exe -b --factory-startup --python-exit-code 1 --log render -P stills/salon/wide.py -- Reprint 1920 512
node stills/salon/validate.mjs
```

重製結果寫入 output/salon/Reprint。驗證程式測試交付版 renders/salon.html 和 Salon.png。
