import glob,os,base64,subprocess
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
L=[];M=[]
for i,f in enumerate(sorted(glob.glob('assets/out/*'))):
    n,e=os.path.splitext(os.path.basename(f))
    L.append(f"import a{i} from '../{f}';")
    (M if e=='.glb' else L).append(f"'{n}':a{i}" if e=='.glb' else f"A['{n}']=a{i};")
imports=[l for l in L if l.startswith('import')]; assigns=[l for l in L if not l.startswith('import')]
open('src/assets.js','w').write('\n'.join(imports)+'\nconst A={models:{'+','.join(M)+'}};\n'+'\n'.join(assigns)+'\nexport default A;')
subprocess.run('npx esbuild src/main.js --bundle --minify --format=iife --loader:.glb=binary --loader:.jpg=dataurl --outfile=build.js --log-level=warning',shell=True,check=True)
js=open('build.js').read().replace('</script','<\\/script')
html='''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SILENT NIGHT</title><style>
html,body{margin:0;height:100%;overflow:hidden;background:#05080f;color:#e9e4d8;font-family:"Hiragino Mincho ProN","Yu Mincho",serif}
canvas{display:block}#lens{position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 50%,rgba(2,4,10,.75))}
#menu{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;justify-content:center;padding:0 7vw;background:linear-gradient(90deg,rgba(3,6,14,.9) 0,rgba(3,6,14,.55) 38%,rgba(3,6,14,0) 66%)}
[hidden]{display:none!important}
.date{font-size:13px;letter-spacing:.5em;color:#c9a86a;margin:0}
h1{font-size:clamp(30px,min(7.4vw,12vh),104px);line-height:1.02;letter-spacing:.14em;margin:.1em 0 0;font-weight:600;background:linear-gradient(#fff 35%,#f0c878 70%,#b8863c);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(255,190,90,.35))}
.tag{font-size:clamp(14px,1.7vw,20px);letter-spacing:.3em;color:#e8e2d4;margin:.6em 0 4vh;padding-top:.7em;border-top:1px solid #c9a86a66;width:min(520px,90%)}
nav{display:flex;flex-direction:column;gap:6px;width:min(340px,90vw)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
nav button{font-size:clamp(17px,2vw,23px);letter-spacing:.14em;text-align:left;padding:9px 18px;border-left:3px solid transparent;transition:.15s}
nav button:hover,nav button:focus{outline:0;border-left-color:#e0483c;background:linear-gradient(90deg,#b3242466,transparent);padding-left:30px;text-shadow:0 0 10px #ffd9a0}
nav button:disabled{opacity:.35;cursor:default;background:none;padding-left:18px}
.pauseOnly,.pause .titleOnly,.over .titleOnly,.over #go{display:none}.pause .pauseOnly,.over .pauseOnly{display:block}.over{background:linear-gradient(90deg,rgba(3,6,14,.92) 0,rgba(3,6,14,.6) 45%,rgba(3,6,14,.1) 80%)!important}.over .tag,.over h1,.over .date,.over .foot,.over #howB,.over #setB{display:none}.over nav{margin-top:2vh}
#hud{position:fixed;left:0;top:0;width:100%;height:100%;transform-origin:0 0;pointer-events:none}
#board{position:fixed;right:4vw;top:50%;transform:translateY(-50%);width:min(380px,38vw);max-height:92vh;overflow:auto;box-sizing:border-box;background:#0a1020e0;border:1px solid #c9a86a55;border-radius:8px;padding:12px 18px}
#board h3{margin:0;color:#f0c878;letter-spacing:.15em;font-size:19px}#board p{margin:2px 0 8px;font-size:12px;color:#c9d2e8}#board table{width:100%;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums}#board th{text-align:left;font-weight:normal;font-size:12px;color:#8e98ad;border-bottom:1px solid #c9a86a44}#board td{padding:3px 8px 3px 0;color:#e9e4d8}#board tr.me td{color:#8dffb0}
#menu{justify-content:safe center;overflow:auto}#menu>*{flex-shrink:0}
@media (max-height:620px){.tag{margin-bottom:1vh}nav{gap:0}nav button{font-size:15px;padding:4px 14px}.foot{display:none}}
@media (max-width:900px){#result{width:min(520px,88vw)}#board{position:static;transform:none;width:min(460px,88vw);max-height:none;margin-top:14px}.over{padding-top:3vh!important;padding-bottom:3vh!important}}
@media (max-height:620px){#result h2{font-size:26px}#result p{margin:.2em 0 .4em;font-size:14px}#result .time{font-size:24px}#result td{font-size:13px}.rank{font-size:52px}#tags{top:1vh;font-size:16px}#tags span{padding:2px 10px}#tags b{font-size:17px}#net .box{bottom:1vh;font-size:13px;line-height:1.4;max-height:62vh;overflow:auto}#netCode{font-size:24px}}
#result{position:relative;width:min(520px,50vw)}#result h2{margin:0;font-size:clamp(24px,3.2vw,38px);color:#ffe2a0;letter-spacing:.1em}#result p{margin:.4em 0 1em;font-size:17px}#result td{padding:2px 22px 2px 0;font-size:16px}.rank{float:right;line-height:1;margin:-6px 0 0 14px;font-size:80px;color:#ffcf6a;text-shadow:0 0 30px #ff9a3a}
body.cine>:not(#c):not(#menu):not(#cineUI):not(#lens):not(script){display:none!important}
#menu.lobby{background:none;padding:0}.lobby>.date,.lobby>h1,.lobby>.tag,.lobby>nav,.lobby>.foot{display:none}.lobby #net{position:fixed;inset:0;width:auto;max-height:none;margin:0;padding:0;background:none;border:0}
#net .box{position:absolute;left:50%;bottom:3vh;transform:translateX(-50%);width:min(620px,92vw);box-sizing:border-box;text-align:center;background:#0a1020d8;border:1px solid #c9a86a55;border-radius:8px;padding:10px 18px;line-height:1.6}#net .box p{margin:2px 0}#netCode{font-size:32px;letter-spacing:.3em;color:#ffe2a0}#netIn{font-size:16px;width:7em;text-transform:uppercase}#readyB{font-size:20px;border-color:#f0c878!important}
#tags{position:absolute;left:0;right:0;top:3vh;display:flex;justify-content:center;gap:18vw;text-align:center;font-size:22px}#tags span{background:#0a1020c8;border:1px solid #c9a86a55;border-radius:8px;padding:4px 18px;min-width:5em}#tags br+small{font-size:14px}.pname{font-size:16px;width:11em}#bests{margin:-2vh 0 2vh;font-size:14px;color:#c9d2e8;letter-spacing:.08em}#bests:empty,.pause #bests,.over #bests,.sub #bests,.lobby>#bests{display:none}
#result .time{font-size:34px;letter-spacing:.06em;font-variant-numeric:tabular-nums}#result .time em{font-style:normal;font-size:15px;color:#8dffb0;margin-left:14px}#result .note{margin:0 0 .8em;font-size:13px;color:#c9d2e8}#tags b{font-size:24px;color:#fff}
#tags .ok{color:#8dffb0;border-color:#8dffb0}.pause{background:rgba(3,6,14,.78)!important}
.sub nav,.sub .tag,.sub .foot{display:none}.sub h1{font-size:34px}.sub h1 br{display:none}
.panel{box-sizing:border-box;max-width:100%;width:min(620px,88vw);background:#0a1020d8;border:1px solid #c9a86a55;border-radius:8px;padding:18px 24px;margin-top:2vh;max-height:62vh;overflow:auto;font-size:14px;line-height:2}
.panel h2{margin:0 0 6px;font-size:18px;letter-spacing:.2em;color:#f0c878}
.panel button{border:1px solid #6b7690;padding:4px 16px;margin:4px 2px;border-radius:4px}.panel button.on,.panel button:focus{border-color:#e0483c;background:#d8483c33;outline:0}
td{padding:0 14px 0 0;vertical-align:top}td:first-child{color:#f0c878;white-space:nowrap}
.foot{position:fixed;left:7vw;bottom:2.5vh;font-size:12px;color:#8e98ad;margin:0}#err{color:#ff8a80}</style></head><body><canvas id="c"></canvas><div id="lens"></div>
<div id="menu" class="title"><p class="date">DECEMBER 24 · 11:58 PM</p><h1>SILENT <br>NIGHT</h1><p class="tag">サンタは、静かに配れない。</p><p id="bests"></p><div id="result" hidden></div><div id="board" hidden></div>
<nav><button id="contB" hidden>つづきから</button><button id="go" disabled>読み込み中</button><button id="dadB" class="titleOnly">父親でプレイ</button><button id="restartB" class="pauseOnly">最初からやり直す</button><button id="rankB" class="titleOnly">ランキング</button><button id="howB">遊び方</button><button id="setB">設定</button><button id="netB" class="titleOnly">みんなで遊ぶ（ロビー）</button><button id="titleB" class="pauseOnly">タイトルへ戻る</button></nav>
<div id="how" class="panel" hidden><h2>遊び方</h2>子供部屋の手紙を読み、散らばったおもちゃを拾って、ソリでラッピングして届ける。4人に配ったら帰れる。父親の視界に入ると見つかる。
<table><tr><td>WASD／Shift</td><td>移動／走る</td></tr><tr><td>C／Z</td><td>しゃがむ（走り中はスライディング）／伏せる</td></tr><tr><td>Q／Space</td><td>ローリング／ジャンプ</td></tr><tr><td>E</td><td>拾う・読む・届ける・ドア・クローゼット・窓・外のはしご（西側から2階へ）・ソリ（ラッピングは長押し）</td></tr><tr><td>Z で伏せてベッドへ</td><td>ベッドの下に潜る</td></tr><tr><td>家具の前で Space</td><td>腰の高さまでの家具を飛び越える</td></tr><tr><td>1・2・3／T</td><td>アイテムを選ぶ／使う</td></tr><tr><td>G</td><td>銃ラックの施錠</td></tr><tr><td>クリック・F／R</td><td>撃つ／弾を込める</td></tr><tr><td>N（停電時）</td><td>暗視ゴーグル ON/OFF（サンタのみ）</td></tr><tr><td>V／マウス・矢印</td><td>視点切り替え／見回す・狙う（プレイ中はクリックでカーソルを固定し、FPSのように操作できます。Escで解除・一時停止。矢印キーだけでも操作可）</td></tr><tr><td>ガレージのブレーカーで E</td><td>停電させる（父は懐中電灯を持ち、戻しに来る。復旧後45秒は使えない）</td></tr><tr><td>Esc</td><td>一時停止</td></tr><tr><td>父親でプレイ</td><td>サンタを3回倒すか、朝まで守れば勝ち。E：銃・弾薬を取る・ドア・クローゼット／1・2・3・T：罠を仕掛ける（まきびし・偽手紙は子供の机の前ですり替え・足止め）／C：しゃがむ／Space：ジャンプ／クリック：撃つ・殴る（外は寒くて攻撃不可）／Shift：走る</td></tr></table>ハートは3つ。倒れても離れた場所で復活し、3秒は気づかれない。朝7時までに配り終えて帰ること。<br><button class="back">もどる</button></div>
<div id="rank" class="panel" hidden><h2>ランキング</h2><button id="rkS" class="on">サンタ</button> <button id="rkD">父親</button><div id="rkBox" style="margin:10px 0"></div><button class="back">もどる</button></div>
<div id="net" class="panel" hidden><div id="tags"></div><div class="box"><h2>ロビー</h2><label class="who">プレイヤー名 <input class="pname" maxlength="12" placeholder="ニックネーム" autocomplete="off"></label><p id="netMsg"></p><p id="netCode"></p><div id="roleRow" hidden>役職　<button id="roleS">サンタ</button> <button id="roleD">父親</button></div><button id="readyB" hidden>準備OK</button><br><button id="netMake">部屋を作る</button> <input id="netIn" maxlength="4" placeholder="部屋コード"> <button id="netJoin">入る</button> <button class="back">もどる</button></div></div>
<div id="set" class="panel" hidden><h2>設定</h2><label class="who">プレイヤー名 <input class="pname" maxlength="12" placeholder="ニックネーム" autocomplete="off"></label><br>画質　<button data-q="0">プレー最優先</button><button data-q="1">超軽量</button><button data-q="2">低</button><button data-q="3">中</button><button data-q="4">高</button><button data-q="5">最高</button><br>FPS上限　<button data-fps="0">無制限</button><button data-fps="60">60</button><button data-fps="30">30</button><br>明るさ　<input id="br" type="range" min=".6" max="2" step=".05" value="1.45"><br>視点の感度　<input id="sens" type="range" min=".3" max="3" step=".1" value="1"><br>「プレー最優先」は家具・装飾・柄・雪・重い光・キャラ細部を最小化し、MacやChromebookでもラグを抑えます（FPS上限を60や30にするとさらに安定します）。<br><button class="back">もどる</button></div>
<p class="foot">↑↓：選択　Enter：決定　（音はクリックすると鳴ります）<span id="err"></span></p></div>
<div id="hud"></div>
<script>'''+js+'</script></body></html>'
os.makedirs('public',exist_ok=True)
open('public/index.html','w').write(html)
print(len(html)//1024,'KB')
