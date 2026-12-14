# 午光 · 廣東道客廳近景

[瀏覽原尺寸](../../renders/linen.html) · [PNG](../../renders/Linen.png) · [線性 EXR](../../output/linen/Linen.exr) · [封裝場景](../../output/linen/Linen.blend) · [正式算圖紀錄](../../output/linen/Linen.log)

Blender 5.2 Cycles，RTX 4090 OptiX。直接渲染 1920 × 1080，16 位元 RGB，AgX Medium High Contrast。每像素自適應採樣 128 至 512 次。鏡頭 39.16 mm、f/5.2，焦距設定對應 36 mm 寬片門，物距 2.062 m。單機位設計靜幀，與[前一版](../macro/README.md)共用房間和胡桃木、亞麻等素材。保留原漫遊場景及上一版靜幀。

## 受力處理

- 定稿採用 output/linen/study3。綠色抱枕使用第一輪的 forest.npz，其他布件在第三輪重新解算。披毯 12,727 個頂點、146 幀，以圓角碰撞體模擬枕底預壓，再把米色抱枕落下。兩側分開求解。先落定的部件會用作其後布件的碰撞體，抱枕以內壓與內部彈簧近似填充物。詳見 [左側紀錄](../../output/linen/linen3.log) 及 [右側紀錄](../../output/linen/pair3.log)。
- loadmap.py 利用定格網格的接觸區和估算重量，在 5 mm 網格上求彈性支承面下陷，再同步移動相接處的布料和縫線。最大值為座墊 10.45 mm、靠背 5.76 mm。這是單向近似，沒有實測海綿參數或完整雙向耦合。布套收褶及腰枕右下角的垂度另以幾何微調。
- tailor.py 加入纖維、布紋及包邊。tabletop.py 包含木面粗糙度、木紋、桌面物件與新建的不鏽鋼匙。前一版使用的 Poly Haven CC0 材質詳見原素材表，場景內的本機字型請保留自用。

## 重製

定格工程已包含形狀與材質。從專案根目錄用現有定格網格重新算圖可執行以下指令。

```powershell
$exe='D:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $exe -b --factory-startup --python-exit-code 1 --log render -P stills/linen/portrait.py -- Reprint 1920 512 study3
node stills/linen/validate.mjs
```

由初始裁片重做時，先用 settle_v1.py -- pairTest pair 算出 forest.npz，複製該檔到新的 output/linen/trial 資料夾。依次執行 settle_v3.py -- trial single 和 settle_v3.py -- trial pair，最後將重製命令中的 study3 換成 trial。每個腳本都以 Blender 的背景模式 -P 執行。settle_v4.py 及 settle.py 保留其他試擺。
