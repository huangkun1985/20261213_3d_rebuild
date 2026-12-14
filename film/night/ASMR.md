# 午光 · ASMR 純音效版

輸出檔為 video/Nightfall-ASMR-720p.mp4。從專案根目錄依次執行 `python film/night/foley.py` 和 `python film/night/asmr.py`。前者以 Python、NumPy、SciPy 及 SoundFile 建立聲軌，後者用 FFmpeg 複製 Nightfall-60s.mp4 的畫面，僅選取 close.wav 作為音訊，並檢查 H.264 雜湊、解碼及片長。保留 video/index.html 作為純音效版播放頁。舊版重建指令中的 Copy-Item 會將入口換回有音樂的播放器。

## 聲音來源

- [Owlish Media 的 Sound Effects Pack](https://opengameart.org/content/sound-effects-pack) 提供布料、水龍頭、陶器、木質敲擊及筆觸等錄音。存於 output/asmr/sound-effects-pack.zip。
- [Kenney 的 50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) 提供書本、皮革及配件聲。存於 output/asmr/50-rpg-sound-effects.zip。
- [Kenney 的 Impact Sounds](https://kenney.nl/assets/impact-sounds) 由 [Open Game SFX Index](https://github.com/Mcamento8/open-game-sfx-index/blob/main/SOURCES.md) 的 audio/impact-sounds 目錄取得。存於 output/asmr/impact.zip。
- [專案音效來源](../../assets/sfx/CREDITS.md) 包含門、開關、空調、抽氣扇和抽油煙機等。

以上素材均以 CC0 發布。施工聲為重新剪接、變速、疊加和空間處理的擬音，含程序生成的摩擦細節和短反射。沒有單位現場收音或配樂。
