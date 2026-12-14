import fs from 'node:fs'
import vm from 'node:vm'
const {shots}=vm.runInNewContext(fs.readFileSync('video/rehearsal/cues.js','utf8')+'\nedit')
const stamp=t=>{const f=Math.round(t*24);return [Math.floor(f/1440),Math.floor(f/24)%60,f%24].map(x=>String(x).padStart(2,'0')).join(':')}
let notes=`# 午光　節奏預演 04

[打開預演](../../video/rehearsal.html)　·　[上一版試片](../../video/afternoon.html)

本版用既有畫格和局部遮罩在瀏覽器實時播放。時間以分、秒、格記錄，每秒 24 格。表中每一行為一個動作或一組物件。同一時間的動作一起進場。用空格暫停，左右鍵逐格，Shift 加方向鍵跳半秒，F 開全螢幕。

### 後續三維動畫的連戲要求

- 客廳拆踢腳、拆板及剷底各有獨立擬音。按拆除方向決定聲像，軟裝使用輕聲落位。
- 04–12 秒保持窗下包管牆、窗框、地面及側牆的輪廓與機位。預演用第 95 格作底圖。保壓段結束後保留全部四層管線，去水槽先以砂漿回填，右牆後段與前段封板依次遮住管路，再批平板縫。出水口保留至下一鏡安裝。下輪三維動畫須分開建管槽、支承、面板、接縫、預留口與防水層，讓管線始終在實體後方。
- 26–30 秒保持床頭底板定位。以四幅預製格柵板為單位，每幅所有木條與襯板共享剛體變換，先對縫、再壓合。全部固定後才安裝收邊、床頭櫃和壁燈。四幅為畫面比例估算，參考 [WoodUpp 成品板安裝圖](https://woodupp.com/pages/installation-guide/akupanel-installation-on-wall-with-screws)。
- 30–34 秒使用鎖定機位，停用推軌和變焦。面盆櫃連盆及龍頭使用共同父物件，30.75 秒起動，31 秒固定世界座標，後續物件不再修改它。預演使用第 360 格和第 407 格的局部圖層。
- 亮燈結尾停在第 719 格，最後半秒保持亮度，停播後不自動跳回開頭。配樂收在最後一個和弦。
- 舊版 Blender 工程及合成腳本保留原樣。此表是預演剪輯點，尚待節奏確認，不能直接重跑舊版生成新版。

### 時間表

| 起點 | 鏡頭 | 動作 | 動作格數 | 聲音 |
|---|---|---|---:|---|
`
const names={panel:'整板就位',pull:'撬動',strip:'拆板',scrape:'刮擦',pipe:'管件',check:'按掣',brush:'掃擦',water:'注水',drain:'排水',tile:'瓷磚',wood:'木扣',stone:'重物落位',board:'地板扣合',click:'輕扣',switch:'開關',soft:'輕放',glass:'玻璃',cloth:'布料'}
for(const [i,s] of shots.entries()) for(const e of s.events){
 notes+='| '+stamp(e.at)+' | '+(i+1)+'　'+s.label+' | '+e.label+' | '+(e.frame===null&&e.mode!=='cover'?'—':Math.round(e.d*24))+' | '+(names[e.sound]||'—')+' |\n'
}
notes+=`| 00:59:12 | 15　日落與亮燈 | 定格 | 12 | — |

### 音樂及素材

配樂採用 Alex-Productions 的 [Good Times](https://www.free-stock-music.com/alex-productions-good-times.html)，原聲木結他，120 BPM。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授權，發佈時請將[完整署名](../../video/rehearsal/music.txt)放入影片描述。原始檔案保存在 output/day/alex-productions-good-times.mp3。

預演從原曲 01:12 連續播放至 02:12，原速不循環。最後一個和弦在影片約 00:56 奏出，餘音延續至亮燈定格。播放器的音樂增益為 0.49，施工聲增益為 0.21，切換靜音和跳段後沿用相同設定。畫面分鏡與時間點沿用第三版。

開關、門扣和水聲引用[既有 CC0 錄音](../../assets/sfx/CREDITS.md)。預演依賴本機 output/day/select 原有畫格及 video/rehearsal 資料夾。執行 node film/rehearsal/check.mjs 可在 Chrome 測試管線遮擋、四幅分組、面盆定位、畫格讀取及 60 秒聲畫播放。
`
fs.writeFileSync('film/rehearsal/節奏表.md',notes)
