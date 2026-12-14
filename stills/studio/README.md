# 廣東道 · 午後客廳

本次製作一幅完成裝修的 3:4 直幅靜幀。原專案的客廳淨寬 2.38 m、長 5.04 m、層高 2.79 m。由飯廳望向前窗，取景集中在沙發和茶几。攝影機高 1.217 m，等高取景並作垂直移軸，36 mm 片門高度，33.36 mm 鏡頭，f/3.85，對焦 2.875 m。尺寸沿用重建模型，窗外對樓、自然光與軟裝屬設計推算。這個攝影棚只為該機位製作，沒有製作其他房間的完整裝修或更新網站互動模型。

## 成品

- [原尺寸 PNG](../../output/studio/Canton-Road.png) 經 AgX Medium High Contrast 顯示轉換，16 位元 RGB。
- [EXR](../../output/studio/Canton-Road.exr) 為場景線性、半精度浮點 RGB，使用 PIZ 無損壓縮，供後期調色。
- [Blender 場景](../../output/studio/Canton-Road.blend) 儲存於正式渲染之前。使用 Blender 5.2，確認偏好設定已選 OptiX 裝置即可重新算圖。場景含使用者本機的字型，請保留自用。
- [渲染日誌](../../output/studio/Canton-Road.log) 記錄 GPU、採樣上限及各區塊的完成時間。

## 重製

在專案根目錄開啟 PowerShell。表面材質已在 surfaces 目錄。只有需要重新取得材質時才需要 Python requests 與 materials.py。

```powershell
$exe = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $exe -b --factory-startup --python-exit-code 1 -P stills/studio/room.py -- proof 900 64
& $exe -b --factory-startup --python-exit-code 1 --log render -P stills/studio/room.py -- new-print 3072 1536
```

引數依次為檔名、寬度、每像素採樣上限。輸出在 output/studio，使用不同檔名即可保留舊圖。Blender Python 直接建立幾何、燈光、攝影機和著色器。room.py 管理房間、鋁窗、板件與光照。sofa.py、table.py、drapes.py、loom.py 建立家具及織物。details.py 和 view.py 建立掛畫、植栽、電視牆及窗外立面。

## 素材

Poly Haven [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01)、[White Oak Veneer](https://polyhaven.com/a/white_oak_veneer) 及 [Rough Linen](https://polyhaven.com/a/rough_linen) 採用 [CC0](https://polyhaven.com/license)。使用 4K JPG 來源，下載時核對資產清單的 MD5。沙發、流蘇、地毯織圈、植栽、茶几和印刷品均由建模程式生成。
