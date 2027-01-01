<button id="openScan" type="button" aria-label="打开切片扫描" title="切片扫描 (Y)">
 <svg viewBox="0 0 24 24"><path d="M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/></svg><span>切片扫描</span>
</button>
<main id="scan" hidden>
 <header class="scanBar">
  <div class="seal"><svg><use href="#sigil"/></svg><div><strong>折光天文台</strong><small>MERIDIAN &nbsp; / &nbsp; 4D</small></div></div>
  <div class="directions" role="group" aria-label="选择播放轴">
   <button data-dir="X">X<span>左右</span></button>
   <button data-dir="Y">Y<span>高度</span></button>
   <button data-dir="Z">Z<span>前后</span></button>
   <button data-dir="W">W<span>第四维</span></button>
   <button data-dir="R">YW<span>旋转</span></button>
  </div>
  <div class="scanActions">
   <button id="film" title="播放完整导览"><svg><use href="#play"/></svg><span>导览</span></button>
   <button id="scanExit" aria-label="退出扫描，返回游戏" title="返回游戏 (Esc)"><svg><use href="#close"/></svg></button>
  </div>
 </header>
 <div id="scanMain">
  <aside class="scanSide">
   <div class="indicia"><span id="scanKicker">高度扫描</span><i></i><span id="projection">X · W · Z</span></div>
   <div id="axisRead"><span id="axisName">Y</span><output id="axisValue" for="scanRange">1.62</output><small id="units">m</small></div>
   <h2 id="stageName">门洞与树干</h2>
   <canvas id="sourcePanel" aria-label="对应原始截面的参考图"></canvas>
   <div id="sideText"></div>
  </aside>
  <section id="port" aria-label="拖动旋转切片，滚轮缩放">
    <canvas id="scanLines"></canvas>
    <div class="portBar" id="views" role="group" aria-label="观察对象">
     <button data-spot="wall">前墙</button>
     <button data-spot="all">建筑</button>
     <button data-spot="tree">枫树</button>
     <button data-spot="inside">第一人称</button>
    </div>
    <div class="portTools">
     <button id="showMore" aria-pressed="false">显示陈设</button>
     <button id="markToggle" aria-pressed="true">参考线</button>
     <button id="orbitHome" aria-label="重置观察方向" title="重置视角"><svg><use href="#home"/></svg></button>
    </div>
    <div id="emptyNote" hidden>已越过主体的边缘</div>
  </section>
 </div>
 <div id="scanBottom">
   <div id="scanTitle"><strong id="filmChapter"></strong><span id="insight"></span></div>
   <div class="transport">
     <button id="runScan" aria-label="播放或暂停"><svg><use href="#play"/></svg></button>
     <button id="reverseScan" title="反向播放" aria-label="切换播放方向"><svg viewBox="0 0 24 24"><path d="M3 12H21M14 5L21 12L14 19"/></svg></button>
     <div class="track">
       <div class="grad"></div>
       <input id="scanRange" type="range" min=".07" max="6.04" step=".001" value="1.62" aria-label="切片坐标">
       <div id="ruler"></div>
     </div>
     <button id="rate" title="播放速度">1×</button>
   </div>
   <div class="footKey"><span>拖动旋转　·　滚轮缩放</span><span>空格 播放或暂停　　← → 微调</span></div>
 </div>
</main>