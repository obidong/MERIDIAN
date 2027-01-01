<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>折光天文台 · MERIDIAN 4D</title>
<STYLE/>
</head>
<body>
<svg style="position:absolute;width:0;height:0" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<symbol id="sigil" viewBox="0 0 48 48">
 <circle cx="24" cy="24" r="18.7"/><ellipse transform="rotate(-42 24 24)" cx="24" cy="24" rx="24" ry="9"/>
 <path d="M24 1Q26 22 41 24Q26 26 24 47Q22 26 7 24Q22 22 24 1Z" fill="currentColor" stroke="none"/>
 <circle cx="41" cy="12" r="2.45" fill="currentColor" stroke="none"/>
</symbol>
<symbol id="spark" viewBox="0 0 24 24"><path d="M12 1Q12 11 22 12Q12 13 12 23Q12 13 2 12Q12 11 12 1Z" fill="currentColor" /></symbol>
<symbol id="expand" viewBox="0 0 24 24"><path d="M3 9V4H9M15 4H21V9M21 15V20H15M9 20H3V15"/></symbol>
<symbol id="play" viewBox="0 0 24 24"><path d="M6 4L20 12L6 20Z" fill="currentColor"/></symbol>
<symbol id="stop" viewBox="0 0 24 24"><path d="M5 5H19V19H5Z" fill="currentColor"/></symbol>
<symbol id="scanPause" viewBox="0 0 24 24"><path fill="currentColor" d="M6 4H10V20H6Z M14 4H18V20H14Z"/></symbol>
<symbol id="close" viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></symbol>
<symbol id="home" viewBox="0 0 24 24"><path d="M4 10a8.5 8.5 0 1 1 1 7M4 4V10H10"/><circle cx="12" cy="12" r="1.8"/></symbol>
<symbol id="pointer" viewBox="0 0 24 24"><path d="M12 2L19 20L12 17L5 20Z" fill="currentColor"/></symbol>
</svg>
<canvas id="scene" aria-label="折光天文台的三维切片，可拖动视角"></canvas>
<div id="hud">
 <div class="shade"></div>
 <header>
  <section class="identity">
   <svg><use href="#sigil"/></svg>
   <div><h1>折光天文台</h1><span class="edition">MERIDIAN &nbsp; 4D</span></div>
  </section>
  <nav>
   <button id="learn" title="四维原理 (I)" aria-label="四维原理"><svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 4V19Q7 18 12 21Q17 18 22 19V4Q17 3 12 6V21"/></svg><span>原理</span></button>
   <button id="rotate" aria-label="四维旋转" aria-controls="anglebox" aria-expanded="false" title="六个旋转平面 (G)"><svg viewBox="0 0 24 24"><path d="M12 1L22 6V18L12 23L2 18V6Z M2 6L12 11L22 6 M12 11V23 M12 6L17 8.5V15L12 17.5L7 15V8.5Z M12 6V1 M7 15L2 18 M17 15L22 18"/></svg><span>旋转</span></button>
   <button id="tour" title="自动漫游 (T)" aria-label="自动漫游"><svg><use href="#play"/></svg><span>漫游</span></button>
   <button id="reset" class="icon" title="返回起点，保留进度 (R)" aria-label="返回起点"><svg><use href="#home"/></svg></button>
   <button id="full" class="icon" title="全屏 (F)" aria-label="全屏"><svg><use href="#expand"/></svg></button>
   <button id="help" class="icon" title="操作指南 (?)" aria-label="操作指南">?</button>
  </nav>
 </header>
 <div id="forms" role="group" aria-label="天文台正面截面">
   <button id="gateNeg" title="沿 W 移至 −1.64 并放平切面"><kbd>7</kbd>中门</button>
   <button id="gateMid" title="沿 W 移至 0 并放平切面"><kbd>8</kbd>圆窗</button>
   <button id="gatePos" title="沿 W 移至 +1.64 并放平切面"><kbd>9</kbd>双门</button>
 </div>
 <button id="groveView" title="琥珀林漫游 (B)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18Q1 8 21 3Q22 21 7 19M3 22L16 9M11 14L12 9M9 16L15 16"/></svg><span>琥珀林</span></button>
 <button id="lakeView" title="湖边、星空、回到原位 (L)"><svg viewBox="0 0 24 24"><path d="M2 14H22M6 11a6 6 0 1 1 12 0M3 18Q7 16 12 18T21 18M8 21H16"/></svg><span>去湖边</span></button>
 <button id="mini" aria-label="打开立体地图" title="打开立体地图 (M)">
   <canvas id="plot"></canvas>
   <span><kbd>M</kbd> 立体地图</span>
 </button>
 <div id="instrument">
   <div class="readout"><span id="place">天文台</span><span id="pos">W &nbsp;0.00</span><button id="tilt" title="展开四维旋转 (G)" aria-controls="anglebox">XW &nbsp;0°</button></div>
   <div class="slider">
    <button class="key" id="minus" title="向负 W 方向移动">Q</button>
    <div id="rule">
     <div class="ticks"></div><div id="dots"></div><i id="hand"></i>
     <input type="range" id="dimension" aria-label="第四维位置" min="-5" max="5" value="0" step=".01">
    </div>
    <button class="key" id="plus" title="向正 W 方向移动">E</button>
   </div>
   <div class="hints"><span>WASD 移动</span><span>拖动视角</span><span>滚轮切片</span><span>1–6 选面</span><span>Z / C 旋转</span></div>

 </div>
 <aside id="anglebox" aria-label="四维旋转控制" hidden>
   <div class="paneltop"><div><h2>四维旋转</h2><small id="planeType">改变切片</small></div>
    <canvas id="glyph" width="200" height="156" aria-label="超立方体的实时投影"></canvas>
    <button id="closeRot" aria-label="收起旋转面板"><svg><use href="#close"/></svg></button>
   </div>
   <div id="axes"></div>
   <div class="snap"><button id="quarterL">−90°</button><button id="single">当前归零</button><button id="quarterR">+90°</button></div>
   <div class="modes"><button id="pair" title="XW 与 YZ 同时旋转">双旋转</button><button id="blend" title="叠加六个平面的角度">六面叠加</button><button id="flat">全部归零</button></div>
   <div class="move4"><span>升降</span><button id="drop" aria-label="沿切片下降">−</button><button id="rise" aria-label="沿切片上升">+</button>
    <span>法向</span><button id="acrossL" aria-label="负法向移动">−</button><button id="acrossR" aria-label="正法向移动">+</button></div>
   <small id="height4"></small>
 </aside>
 <button id="objective" title="打开星核导航" aria-label="星核导航">
   <div><div id="goal"></div><div id="range"></div></div>
   <div id="compass"><svg><use href="#pointer"/></svg></div>
 </button>
 <div id="tourinfo" hidden>自动漫游  &nbsp; · &nbsp;  移动即可接管</div>
 <div id="stick"><i></i></div>
</div>
<div id="toast" role="status" aria-live="polite"></div>
<dialog id="instructions">
 <button class="close" aria-label="关闭指南"><svg><use href="#close"/></svg></button>
 <div class="eyebrow">MERIDIAN &nbsp; / &nbsp; FIELD NOTES</div>
 <h2>穿过第四维</h2>
 <p>靠近发光的星核，收集全部三枚。试试沿 W 轴移动，让挡在面前的墙从切面中消失。</p>
 <div class="keys">
  <div><b>行走</b><span>W A S D　·　按住 Shift 快走</span></div>
  <div><b>环顾</b><span>拖动画面　·　方向键左右转身</span></div>
  <div><b>沿 W 移动</b><span>滚轮　·　Q / E　·　拖动下方刻度</span></div>
  <div><b>建筑截面</b><span>7 中门　·　8 圆窗　·　9 双门</span></div>
  <div><b>四维旋转</b><span>G 展开面板　·　1–6 选择平面</span></div>
  <div><b>旋转角度</b><span>Z / C 或右键拖动　·　X 全部归零</span></div>
  <div><b>空间移动</b><span>空格 / V 升降　·　[ / ] 沿法向移动</span></div>
  <div><b>互动讲解</b><span>I 四维原理　·　L 湖边、星空与原位</span></div>
  <div><b>切片扫描</b><span>Y 扫描　·　D 导览　·　空格 暂停</span></div>
  <div><b>地图与漫游</b><span>M 地图　·　T 全景　·　B 琥珀林</span></div>
  <div><b>视图</b><span>R 回起点　·　H 隐藏界面　·　F 全屏</span></div>
 </div>
 <p class="tiny">XW、YW、ZW 改变切片，XY、XZ、YZ 改变片内朝向。法向移动始终垂直于切片。触屏可用左侧摇杆和旋转面板操作。</p>
 <div class="actions"><button id="replay">重新收集</button><button class="cta close">继续探索</button></div>
</dialog>
<dialog id="map">
 <button class="close" aria-label="关闭地图"><svg><use href="#close"/></svg></button>
 <div class="eyebrow">MERIDIAN &nbsp; / &nbsp; X · Z · W</div>
 <h2>立体地图</h2>
 <p class="tiny">金线表示当前切片中的墙体，缺口可以通行。青色表示切片范围，白色箭头指向视线。</p>
 <canvas id="bigplot"></canvas>
 <div id="destinations"></div>
 <div class="actions"><button id="follow">自动选择最近目标</button><button class="cta close">返回探索</button></div>
</dialog>
<dialog id="win">
 <div class="eyebrow">MERIDIAN &nbsp; / &nbsp; 03 OF 03</div>
 <svg class="victory"><use href="#sigil"/></svg>
 <h2>星轨已合拢</h2>
 <p>日心、落日、弦月，三枚星核已归位。你可以继续在不同切片间漫步。</p>
 <div class="actions"><button id="again">重新收集</button><button class="cta close">自由探索</button></div>
</dialog>
<SCAN/>
<LESSON/>
<div id="boot"><svg><use href="#sigil"/></svg><div>正在展开四维空间</div></div>
<SCRIPT/>
</body>
</html>