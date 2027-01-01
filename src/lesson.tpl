<main id="lesson" aria-label="四维切片互动讲解" hidden>
 <div class="book">
  <div class="bookHeader">
   <div class="imprint"><svg aria-hidden="true"><use href="#sigil"/></svg><div>折光天文台<small>MERIDIAN  /  4D</small></div></div>
   <div class="chapters" role="group" aria-label="选择实验">
    <button data-page="0"><i>01</i> 切橙子</button>
    <button data-page="1"><i>02</i> 门和窗</button>
    <button data-page="2"><i>03</i> 湖与极光</button>
    <button data-page="3"><i>04</i> 斜着切</button>
   </div>
   <button id="enterWorld">进入游戏 <svg aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
  </div>
  <div class="study">
   <div class="explain">
    <div class="kicker"><span id="lessonNum">01</span><i></i><span id="lessonTag">一颗橙子，一把刀</span></div>
    <section data-article="0">
     <h2>同一颗橙子，<br>能切出多大的圆？</h2>
     <p>想象一只只能看见刀面的小蚂蚁。切到橙皮附近，它看见小圆。切到正中，它看见大圆。<b>橙子没变，切的位置变了。</b></p>
     <p>切三维的橙子，得到平面的圆。再多一个方向，切四维的天文台，会得到<b>能走进去的三维房间</b>。W 就是这把刀在第四个方向上的位置。</p>
    </section>
    <section data-article="1" hidden>
     <h2>窗户怎么变成了门？</h2>
     <p>把天文台想成一本立体书。每页都是能走进去的房间，<b>W 就像页码</b>。点“展开各层”，你会看到每一页开孔的位置和大小都可以不同。</p>
     <p>从“中门”拖到“双门”。<b>中孔抬高、缩成圆窗、合拢。</b>两侧小窗各自长大，下沿贴地，就成了门。相邻页的孔边连在一起，所以变化是连续的。</p>
    </section>
    <section data-article="2" hidden>
     <h2>极光从哪儿来？<br>湖去哪儿了？</h2>
     <p>湖一直围着天文台。点<b>“从屋里走到湖边”</b>，这一段只向前走，W 始终不变。门框移出视野，整片湖就露出来了。</p>
     <p>为了让你认出不同的区域，我给较大的 W 配了夜空和极光。<b>这是美术设定。</b>在同一位置只换天空，山峰仍在原地，湖水换了倒影。</p>
    </section>
    <section data-article="3" hidden>
     <h2>为什么一眼能看见<br>几个地方？</h2>
     <p>把刀斜过来切那本书。一端切到前几页，另一端切到后几页。于是<b>一张切面里，同时出现了不同 W 的内容。</b></p>
     <p>试试把角度从负调到正，看看秋林和星空怎样交换位置。你一直站在原地。</p>
    </section>
    <figure id="profilePanel">
     <canvas id="profileDiagram" aria-label="当前实验的辅助示意图"></canvas>
     <figcaption id="profileCaption"></figcaption>
    </figure>
   </div>
   <div class="lab">
    <div id="labStage">
     <canvas id="citrus" aria-label="左侧是橙子和切面，右侧是刀面上看到的圆"></canvas>
     <img id="labFallback" hidden alt="相应切片的游戏实景">
     <div id="labCaption"><i></i><span id="labViewLabel">切面示意</span></div>
     <button id="autoLab" aria-label="自动演示"><svg aria-hidden="true"><use href="#play"/></svg><span>自动演示</span></button>
    </div>
    <div class="labControls">
     <div class="labValue"><label for="labRange" id="labLabel">切到哪里</label><output id="labValue" for="labRange"></output></div>
     <input id="labRange" type="range" min="-100" max="100" step="1" value="-70">
     <div id="labSpots"><button data-stop="0"></button><button data-stop="1"></button><button data-stop="2"></button></div>
     <div class="optionrow"><div id="labOptions" role="group" aria-label="对照实验"></div><button id="spread" aria-pressed="false" hidden><svg aria-hidden="true"><path d="M3 7L12 2L21 7L12 12Z M3 12L12 17L21 12M3 17L12 22L21 17"/></svg><span>展开各层</span></button><button id="walkout" hidden><svg aria-hidden="true"><use href="#play"/></svg><span>从屋里走到湖边</span></button></div>
     <div class="observation"><svg aria-hidden="true"><use href="#spark"/></svg><span id="labNote" role="status" aria-live="polite"></span></div>
    </div>
   </div>
  </div>
  <div class="bookFooter">
    <button id="bookPrev"><svg aria-hidden="true"><path d="M21 12H4m7-7-7 7 7 7"/></svg>上一步</button>
    <div class="pages" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <button id="bookNext"><span>看门窗怎么变</span><svg aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
  </div>
  <details id="technical">
   <summary>想多看一步？打开技术说明</summary>
   <div>
    <h3>切橙子和切四维空间，差在哪儿？</h3>
    <p>切一颗球形橙子，固定高度，剩下左右和前后两个方向，所以刀面上是一个平面的圆。游戏中的建筑有左右 X、高低 Y、前后 Z 和额外的 W 四个空间方向。固定 W，仍然剩下 X、Y、Z，所以你能在切出来的房间里行走。W 表示位置，游戏暂停时也可以选取不同的 W。</p>
    <h3>这些门洞是怎么做的？</h3>
    <p>我沿 W 选了 22 个位置，分别设计墙、屋顶和三个孔的轮廓。中央孔在 W = 0 时宽约 4.62 米，窗台离地 39 厘米。移到 W = +1.64，中央孔宽度降为零，侧孔宽度各增至 2.46 米，底边落到地面。你也可以设计另一座四维建筑，让它在每一层都有一模一样的门。</p>
    <p>相邻轮廓之间的边界由四面体组成。切片穿过一个四面体，通常切出一个三角形或四边形。浏览器把这些小面拼成三维网格，再计算光照和阴影。地图和碰撞依据同一组轮廓参数，分别考虑脚下和头顶是否有足够的空间。</p>
    <h3>天空怎么知道该画什么？</h3>
    <p>只有“随 W 变化”会按游戏的默认规则改变日夜。在平切模式下，W 从 +1.13 增加到 +3.43，日光逐步过渡到极光夜景。湖面会反射当时的天空。斜切时，每条视线指向的 W 可以不同，程序据此在画面的不同位置混合这两套光照。天空和远山是程序生成的背景，家具、植被和小装饰有各自的可见范围。</p>
    <h3>四维里怎么绕过一面墙？</h3>
    <p>在纸上画一个封闭的圆。蚂蚁如果只能贴着纸走，想从圆里出去，就得穿过那条线。要是你把它提离纸面，再放到圆外，它一路都不会碰到圆。</p>
    <p>这个游戏也一样。墙只占据一部分 W 范围。你可以沿 W 找到开口，走到墙外的空地，再把 W 调回去。这样，原来堵在你面前的墙就留在了身后。</p>
    <h3>六种旋转是怎么来的？</h3>
    <p>四个坐标两两配对，可以选出六个平面。XY、XZ、YZ 改变切片内的朝向，XW、YW、ZW 改变切片经过的位置。以 XW 为例，转过 θ 后，x′ = x cos θ − w sin θ，w′ = x sin θ + w cos θ。转到 90°，原来的第四维就和切片的横向对齐了。</p>
    <p>这种做法也能用于密室、收纳和生物。比如一只四维生物伸出几根手指，可能只有指尖切到眼前的空间，你就会看到几个分离的小球。切到手掌时它们才连成一体。数学上可以再加第五、第六个方向，难点是怎样让玩家找得到路。</p>
    <p>进入游戏后，按 G 选择旋转平面，Z / C 调角度，X 放平。按 7、8、9 查看三处截面。按 L 去湖边，再按一次去看星空。按 R 可回到起点，保留收集进度。</p>
   </div>
  </details>
 </div>
</main>