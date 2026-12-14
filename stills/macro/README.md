# 廣東道 · 客廳近景《織光》

[打開看圖網頁](../../renders/sunday.html) 可按 01–04 聚焦個別物件，點按圖片在全圖和原尺寸之間切換，拖動移位，滾輪縮放，Esc 復原。頁面只需要旁邊的 [4K PNG](../../renders/Sunday-4K.png)，毋須啟動伺服器。

沿用[午後客廳](../studio/README.md)的房間比例、自然光和配色。這次把鏡頭移近沙發，機高約 1.13 m，36 mm 畫幅寬度、40.92 mm 焦距、f/6.2、對焦 2.135 m。這是為單一近景製作的裝修設計靜幀，擺設、材質及光線為設計推算。原有的漫遊模型、客廳廣角圖及動畫均保留原狀。

## 檔案

- [Blender 5.2 場景](../../output/macro/Sunday.blend) 已封裝貼圖及定格布面，載入時不需重跑模擬。請保留本機字型自用。纖維密度針對這個機位分配，若大幅轉動鏡頭，可在 tailor.py 的 pile 調整朝向權重後重建。
- [8K 母圖](../../output/macro/Sunday.png) 為 8192 × 6144，16 位元 RGB，使用 AgX Medium High Contrast。4K 圖以 Lanczos 每邊縮為一半，保留 16 位元 RGB。
- [線性 EXR](../../output/macro/Sunday.exr) 供後期調色，半精度浮點 RGB，PIZ 無損壓縮。
- [Cycles 紀錄](../../output/macro/Sunday.log) 記錄 OptiX 裝置和分區進度。只選用 RTX 4090 算圖。每像素採樣最少 512，最多 2048，自適應閾值 0.004。最多 15 次反彈，使用反照率與法線輔助 Open Image Denoise。

## 布面與模型

Blender 的 Cloth 求解器按重力、布片張力、彎曲、摩擦、自碰撞及家具接觸計算。按實際尺寸放大三倍求解，重力等比調整，最後還原為米。初始裁片有預留弧度和摺位。抱枕用有內壓的閉合布袋，米色款另加內部彈簧模擬填充物。沙發海綿有建模的局部下陷，計算布料時為固定碰撞體。先落下的布件在下一件落下時固定，沒有雙向耦合或逐根纖維動力學。

定稿使用 [cal7](../../output/macro/cal7) 的四份網格快照。兩側分開選取試擺，右側的陶橙抱枕沿用與綠色抱枕碰撞後的結果，左側的條紋抱枕則落在選定的披毯上。末步位移是相鄰兩幀頂點位移的平均值。

| 布件 | 模擬頂點 | 幀數 | 末步位移 | 求解紀錄 |
|---|---:|---:|---:|---|
| 披毯 | 9,730 | 122 | 1.093 mm | [第 3 輪](../../output/macro/cal3.log) |
| 條紋抱枕 | 2,312 | 84 | 0.220 mm | [第 7 輪](../../output/macro/cal7.log) |
| 深綠抱枕 | 2,738 | 72 | 0.274 mm | [第 2 輪](../../output/macro/cal2.log) |
| 陶橙抱枕 | 2,738 | 78 | 0.409 mm | [第 2 輪](../../output/macro/cal2.log) |

upholstery.py 建立弧形扶手、座面、靠背和滾邊。tailor.py 在布面定格後增加兩級細分、披毯厚度、織紋、沿邊流蘇與抱枕包邊。實際場景包含 744,000 條沙發布圈、465,000 條絨毛、5,475 針縫線和 737 條流蘇曲線。tabletop.py 製作 89 × 48 cm、高 37.5 cm 的胡桃木茶几，包括弧邊、76 道凸紋、黃銅腳線、咖啡、陶杯、書本和果碗。

## 重製

以下 PowerShell 命令在專案根目錄執行。先用既有模擬網格試構圖，再算出新檔。正式算圖會用到 stills/studio 下的共用模型和貼圖。

```powershell
$exe = 'D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $exe -b --factory-startup --python-exit-code 1 -P stills/macro/portrait.py -- check 1440 64 cal7
& $exe -b --factory-startup --python-exit-code 1 --log render -P stills/macro/portrait.py -- print2 8192 2048 cal7
& ./stills/macro/finish.ps1 -Name print2
```

若要由裁片開始重跑物理模擬，執行 `& ./stills/macro/bake.ps1 -Run trial8`，再把上方命令的 cal7 改為 trial8。每次請用新名字以保留舊的快照。各批次解算器保留了當時的裁片與物理設定。對已交付網頁執行 `node stills/macro/validate.mjs` 可測試電腦及手機尺寸。

## 素材

茶几使用 Jenelle van Heerden 的 [Walnut Veneer](https://polyhaven.com/a/walnut_veneer)，取自 Poly Haven 的 [CC0](https://polyhaven.com/license) 4K 材質。已核對顏色、法線及粗糙度三份檔案的 MD5。其他木材及亞麻來源見[原客廳素材表](../studio/README.md)。
