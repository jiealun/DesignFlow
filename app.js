// ========== DesignFlow — Hour-level Gantt v4 ==========
const STORE = 'designflow_v4';
const PRI_ORD = {'紧急':0,'高':1,'中':2,'低':3};
const ST_CLS = {'待确认':'status-pending','已确认':'status-confirmed','设计中':'status-in-progress','待审核':'status-review','已完成':'status-done','已拒绝':'status-rejected'};
const PRI_CLS = {'紧急':'p-urgent','高':'p-high','中':'p-medium','低':'p-low'};
const PRI_DOT = {'紧急':'🔴','高':'🟠','中':'🔵','低':'🟢'};
const COLORS = ['#6366f1','#8b5cf6','#ec4899','#f43f5e','#f97316','#eab308','#10b981','#06b6d4','#3b82f6','#a855f7'];
const REQUESTERS = ['崔美玉','宋法河','蔡劭雯','李佳锐','刘琳','许诺（Sina）','刘斯洋','李梦晓'];
const TYPES = ['海报设计','活动物料','社交媒体图','产品包装','Banner设计','PPT美化','品牌物料','视频封面','邮件模板','展架设计'];

const DAY_START_H = 8, DAY_END_H = 20;
const HOURS_PER_DAY = DAY_END_H - DAY_START_H;
// Zoom levels: px per hour
const ZOOM_LEVELS = [24, 36, 48, 64, 96];
let zoomIdx = 2; // default 48px/hour
function HOUR_W() { return ZOOM_LEVELS[zoomIdx]; }
function DAY_W() { return HOURS_PER_DAY * HOUR_W(); }

function now() { return new Date(); }
function toTS(s) { return new Date(s).getTime(); }
function fromTS(ts) {
  const d=new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
function dayStr(o) { const d=new Date(); d.setDate(d.getDate()+o); const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),dd=String(d.getDate()).padStart(2,'0'); return `${y}-${m}-${dd}`; }
function fmtDT(s) { if(!s)return'-'; const d=new Date(s); return `${d.getMonth()+1}月${d.getDate()}日 ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
function fmtDate(s) { if(!s)return'-'; const d=new Date(s); return `${d.getMonth()+1}月${d.getDate()}日`; }
function fmtWD(s) { return ['日','一','二','三','四','五','六'][new Date(s+'T00:00').getDay()]; }
function isWE(s) { const w=new Date(s+'T00:00').getDay(); return w===0||w===6; }
function isToday(s) { return s===dayStr(0); }
function diffH(a,b) { return (toTS(b)-toTS(a))/3600000; }
// Calculate only working hours between two datetimes (exclude overnight 20:00-08:00)
function workHours(a,b) {
  var t1=new Date(a), t2=new Date(b);
  if(t2<=t1) return 0;
  var total=0;
  var cur=new Date(t1);
  while(cur<t2) {
    var h=cur.getHours()+cur.getMinutes()/60;
    // Clamp to working range
    if(h<DAY_START_H) { cur.setHours(DAY_START_H,0,0,0); continue; }
    if(h>=DAY_END_H) { cur.setDate(cur.getDate()+1); cur.setHours(DAY_START_H,0,0,0); continue; }
    // End of today's working window
    var eod=new Date(cur); eod.setHours(DAY_END_H,0,0,0);
    var end=t2<eod?t2:eod;
    total+=(end-cur)/3600000;
    cur=new Date(end);
  }
  return Math.round(total*10)/10;
}
function addH(s,h) { return fromTS(toTS(s)+h*3600000); }
function avColor(n) { let h=0; for(let i=0;i<n.length;i++) h=n.charCodeAt(i)+((h<<5)-h); return COLORS[Math.abs(h)%COLORS.length]; }
function makeDT(ds,h) { return `${ds}T${String(h).padStart(2,'0')}:00`; }
function $(s) { return document.querySelector(s); }
function $$(s) { return document.querySelectorAll(s); }

// ===== Data =====
function genSamples() {
  return [
    {id:'D1001',title:'618大促主视觉海报',desc:'需要一张1920x1080的主视觉海报，风格要年轻活力，突出折扣信息',requester:'张明',type:'海报设计',priority:'紧急',status:'设计中',start:makeDT(dayStr(-1),10),end:makeDT(dayStr(1),16),created:makeDT(dayStr(-2),9)},
    {id:'D1002',title:'新品发布会邀请函',desc:'线上发布会邀请函设计，需要电子版和打印版两个尺寸',requester:'李婷',type:'活动物料',priority:'高',status:'已确认',start:makeDT(dayStr(1),9),end:makeDT(dayStr(3),14),created:makeDT(dayStr(-3),14)},
    {id:'D1003',title:'微信公众号封面图 x5',desc:'本周5篇推文的封面图',requester:'王磊',type:'社交媒体图',priority:'中',status:'待确认',start:makeDT(dayStr(0),14),end:makeDT(dayStr(2),18),created:makeDT(dayStr(0),10)},
    {id:'D1004',title:'Q3品牌升级物料包',desc:'包含名片、信纸、信封、工牌等全套品牌物料更新',requester:'赵雪',type:'品牌物料',priority:'高',status:'设计中',start:makeDT(dayStr(-2),9),end:makeDT(dayStr(2),12),created:makeDT(dayStr(-6),11)},
    {id:'D1005',title:'抖音短视频封面模板',desc:'需要3套不同风格的短视频封面模板',requester:'陈浩',type:'视频封面',priority:'低',status:'待确认',start:makeDT(dayStr(2),10),end:makeDT(dayStr(4),17),created:makeDT(dayStr(0),9)},
    {id:'D1006',title:'线下展会展架设计',desc:'参加8月行业展会，需要2个易拉宝和1个背景板设计',requester:'刘洋',type:'展架设计',priority:'紧急',status:'已确认',start:makeDT(dayStr(0),9),end:makeDT(dayStr(2),11),created:makeDT(dayStr(-4),15)},
    {id:'D1007',title:'月度营销邮件模板',desc:'7月份EDM邮件模板设计',requester:'周芳',type:'邮件模板',priority:'中',status:'待审核',start:makeDT(dayStr(-3),9),end:makeDT(dayStr(0),12),created:makeDT(dayStr(-8),10)},
    {id:'D1008',title:'产品详情页Banner',desc:'新品上线需要3张轮播Banner',requester:'吴强',type:'Banner设计',priority:'高',status:'已完成',start:makeDT(dayStr(-5),10),end:makeDT(dayStr(-3),16),created:makeDT(dayStr(-12),9)},
    {id:'D1009',title:'团建活动海报',desc:'公司夏季团建活动宣传海报',requester:'张明',type:'海报设计',priority:'低',status:'已完成',start:makeDT(dayStr(-7),9),end:makeDT(dayStr(-5),18),created:makeDT(dayStr(-14),11)},
    {id:'D1010',title:'客户案例PPT模板',desc:'需要一套高端大气的客户案例展示PPT模板',requester:'李婷',type:'PPT美化',priority:'中',status:'设计中',start:makeDT(dayStr(0),13),end:makeDT(dayStr(3),18),created:makeDT(dayStr(-5),14)},
    {id:'D1011',title:'小红书种草图 x8',desc:'8张产品种草图，需要精修+排版',requester:'王磊',type:'社交媒体图',priority:'高',status:'待确认',start:makeDT(dayStr(1),10),end:makeDT(dayStr(3),17),created:makeDT(dayStr(0),8)},
    {id:'D1012',title:'年中总结汇报PPT',desc:'市场部年中总结PPT美化，约30页',requester:'赵雪',type:'PPT美化',priority:'紧急',status:'设计中',start:makeDT(dayStr(0),9),end:makeDT(dayStr(1),18),created:makeDT(dayStr(-1),16)},
  ];
}
function loadData() { const s=localStorage.getItem(STORE); if(s)return JSON.parse(s); const d=genSamples(); saveData(d); return d; }
function saveData(d) { localStorage.setItem(STORE,JSON.stringify(d)); }

// ===== Supabase Sync Layer =====
// Loads from localStorage instantly, then syncs with Supabase in background.
// All writes go to localStorage first (fast UI), then push to Supabase async.

async function syncFromSupabase() {
  if (typeof dbLoadAll !== 'function') return; // supabase.js not loaded
  try {
    const remote = await dbLoadAll();
    if (remote === null) return; // network error — keep local data
    if (remote.length === 0) {
      // DB is empty — seed it with current local data
      await dbBulkInsert(demands);
      console.log('[Supabase] Seeded DB with', demands.length, 'demands');
    } else {
      // DB has data — use it as source of truth
      demands = remote;
      saveData(demands);
      nav(currentPage);
      updateBadge();
      console.log('[Supabase] Synced', demands.length, 'demands from DB');
    }
  } catch (e) {
    console.warn('[Supabase] Sync failed, using local data:', e);
  }
}

async function dbSyncInsert(demand) {
  if (typeof dbInsert !== 'function') return;
  try { await dbInsert(demand); } catch (e) { console.warn('[Supabase] Insert failed:', e); }
}

async function dbSyncUpdate(id, changes) {
  if (typeof dbUpdate !== 'function') return;
  try { await dbUpdate(id, changes); } catch (e) { console.warn('[Supabase] Update failed:', e); }
}

async function dbSyncDelete(id) {
  if (typeof dbDelete !== 'function') return;
  try { await dbDelete(id); } catch (e) { console.warn('[Supabase] Delete failed:', e); }
}

let demands = loadData();
let currentRole = 'designer';
let currentPage = 'dashboard';
let ganttFilter = 'active';
let ganttStartDay = dayStr(-1);
let ganttDayCount = 7;
let drag = null; // global drag state

// ===== Utility =====
function pTag(p) { const c={'紧急':'tag-urgent','高':'tag-high','中':'tag-medium','低':'tag-low'}; return `<span class="tag ${c[p]||'tag-low'}">${p}</span>`; }
function sDot(s) { return `<span class="status-dot ${ST_CLS[s]||''}">${s}</span>`; }
function toast(msg,type='success') {
  const c=$('#toastContainer'),t=document.createElement('div');
  t.className=`toast ${type}`; t.innerHTML=`<span>${msg}</span>`;
  c.appendChild(t); setTimeout(()=>{t.classList.add('toast-exit');setTimeout(()=>t.remove(),300)},3000);
}
function stats() {
  return { total:demands.length, pending:demands.filter(d=>d.status==='待确认').length,
    prog:demands.filter(d=>['已确认','设计中','待审核'].includes(d.status)).length,
    done:demands.filter(d=>d.status==='已完成').length };
}
function sortD(list) {
  return [...list].sort((a,b)=>{ const pa=PRI_ORD[a.priority]??9,pb=PRI_ORD[b.priority]??9; if(pa!==pb)return pa-pb; return toTS(a.end)-toTS(b.end); });
}

// ===== Dashboard =====
function renderDash() {
  const s=stats();
  const urgent=demands.filter(d=>d.priority==='紧急'&&d.status!=='已完成'&&d.status!=='已拒绝');
  return `
    <div class="dashboard-stats">
      <div class="stat-card animate-in"><div class="stat-header"><span class="stat-label">总需求</span><div class="stat-icon purple"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></div></div><div class="stat-value">${s.total}</div><div class="stat-sub">累计需求</div></div>
      <div class="stat-card animate-in"><div class="stat-header"><span class="stat-label">待确认</span><div class="stat-icon yellow"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div></div><div class="stat-value">${s.pending}</div><div class="stat-sub">等待确认</div></div>
      <div class="stat-card animate-in"><div class="stat-header"><span class="stat-label">进行中</span><div class="stat-icon blue"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12H18L15 21L9 3L6 12H2"/></svg></div></div><div class="stat-value">${s.prog}</div><div class="stat-sub">设计中</div></div>
      <div class="stat-card animate-in"><div class="stat-header"><span class="stat-label">已完成</span><div class="stat-icon green"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div></div><div class="stat-value">${s.done}</div><div class="stat-sub">已交付</div></div>
    </div>
    <div class="dash-section animate-in">
      <div class="dash-section-header"><span class="dash-section-title">📅 排期总览</span><button class="btn btn-ghost btn-sm" onclick="nav('gantt')">查看完整排期 →</button></div>
      <div class="gantt-wrapper" id="dashGantt" style="height:400px"></div>
    </div>
    ${urgent.length?`<div class="dash-section animate-in"><div class="dash-section-header"><span class="dash-section-title">🔥 紧急需求 (${urgent.length})</span></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">${urgent.map(d=>`
        <div class="card" style="cursor:pointer;border-left:3px solid var(--danger)" onclick="openDetail('${d.id}')"><div class="card-body">
          <div style="font-weight:600;font-size:.88rem;color:var(--g800);margin-bottom:5px">${d.title}</div>
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div style="display:flex;align-items:center;gap:5px"><div class="mini-avatar" style="background:${avColor(d.requester)}">${d.requester[0]}</div><span style="font-size:.76rem;color:var(--g500)">${d.requester}</span></div>
            ${sDot(d.status)}
          </div></div></div>`).join('')}</div></div>`:''}`;
}

// ===== Gantt =====
function getDays(sd,cnt) {
  const days=[],base=new Date(sd+'T00:00:00');
  for(let i=0;i<cnt;i++){
    const d=new Date(base);d.setDate(d.getDate()+i);
    const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),dd=String(d.getDate()).padStart(2,'0');
    days.push(`${y}-${m}-${dd}`);
  }
  return days;
}
function dtToX(dt,origin) {
  const d=new Date(dt);
  const dy=d.getFullYear(), dm=d.getMonth(), dd=d.getDate();
  const localDateStr=`${dy}-${String(dm+1).padStart(2,'0')}-${String(dd).padStart(2,'0')}`;
  const originDate=new Date(origin+'T00:00:00');
  const localDate=new Date(localDateStr+'T00:00:00');
  const dayOff=Math.round((localDate-originDate)/86400000);
  const hr=d.getHours()+d.getMinutes()/60;
  // Map hours outside visible range to adjacent day boundaries
  if(hr>=DAY_END_H) {
    // After end of day → start of next day
    return (dayOff+1)*DAY_W();
  }
  if(hr<DAY_START_H) {
    // Before start of day → end of previous day (or start of this day = 0 offset)
    return dayOff*DAY_W();
  }
  return dayOff*DAY_W()+(hr-DAY_START_H)*HOUR_W();
}
function groups(filter) {
  let list=demands;
  if(filter==='active') list=demands.filter(d=>d.status!=='已完成'&&d.status!=='已拒绝');
  else if(filter==='done') list=demands.filter(d=>d.status==='已完成');
  const g={};
  list.forEach(d=>{if(!g[d.requester])g[d.requester]=[];g[d.requester].push(d);});
  Object.keys(g).forEach(k=>{g[k]=sortD(g[k]);});
  return g;
}

function renderGantt(cid,sd,dc,filter,compact) {
  const days=getDays(sd,dc),grps=groups(filter),names=Object.keys(grps).sort();
  const totalW=dc*DAY_W(),nowDT=fromTS(Date.now()),hw=HOUR_W(),dw=DAY_W();
  let leftH='',bodyH='',ri=0;

  names.forEach(name=>{
    const items=grps[name];
    leftH+=`<div class="gantt-left-row group-row"><div class="req-avatar" style="background:${avColor(name)};width:20px;height:20px;font-size:.55rem">${name[0]}</div><span>${name} (${items.length})</span></div>`;
    bodyH+=`<div class="gantt-row group-row"></div>`;
    ri++;
    items.forEach(d=>{
      const prog={'待确认':0,'已确认':15,'设计中':50,'待审核':85,'已完成':100,'已拒绝':0}[d.status]||0;
      leftH+=`<div class="gantt-left-row" ondblclick="openDetail('${d.id}')" title="${d.title}">
        <div style="width:3px;height:24px;border-radius:2px;background:${d.priority==='紧急'?'#ef4444':d.priority==='高'?'#f97316':d.priority==='中'?'#6366f1':'#10b981'};flex-shrink:0"></div>
        <div class="req-info"><span class="req-name">${d.title}</span><span class="req-sub">${d.type} · ${d.status}</span></div></div>`;
      const x1=dtToX(d.start,sd),x2=dtToX(d.end,sd),bw=Math.max(x2-x1,16);
      const sc=d.status==='已完成'?'s-done':d.status==='已拒绝'?'s-rejected':'';
      bodyH+=`<div class="gantt-row" data-row="${ri}">
        <div class="gantt-bar ${PRI_CLS[d.priority]} ${sc}" data-id="${d.id}" style="left:${x1}px;width:${bw}px"
             onmouseenter="showTip(event,'${d.id}')" onmouseleave="hideTip()">
          <div class="bar-progress" style="width:${prog}%"></div>
          <span class="bar-priority">${PRI_DOT[d.priority]||''}</span>
          <span class="bar-title">${d.title}</span>
          <div class="rh rh-l" data-handle="left" data-id="${d.id}"></div>
          <div class="rh rh-r" data-handle="right" data-id="${d.id}"></div>
        </div></div>`;
      ri++;
    });
  });

  let dateH='',hourH='';
  days.forEach(day=>{
    const td=isToday(day),we=isWE(day);
    dateH+=`<div class="gantt-header-date ${td?'today-date':''} ${we?'weekend-date':''}" style="width:${dw}px">${fmtDate(day)} 周${fmtWD(day)}</div>`;
    for(let h=DAY_START_H;h<DAY_END_H;h++){
      const isNow=td&&now().getHours()===h;
      hourH+=`<div class="gantt-header-hour ${isNow?'now-hour':''}" style="width:${hw}px">${String(h).padStart(2,'0')}:00</div>`;
    }
  });

  const nowX=dtToX(nowDT,sd),showNow=nowX>=0&&nowX<=totalW;
  const el=document.getElementById(cid);
  if(!el) return;

  el.innerHTML=`
    ${!compact?`<div class="gantt-toolbar">
      <div class="gantt-toolbar-left">
        <div style="display:flex;gap:6px">
          <button class="filter-chip ${ganttFilter==='active'?'active':''}" onclick="setGF('active')">进行中</button>
          <button class="filter-chip ${ganttFilter==='all'?'active':''}" onclick="setGF('all')">全部</button>
          <button class="filter-chip ${ganttFilter==='done'?'active':''}" onclick="setGF('done')">已完成</button>
        </div>
        <span class="zoom-hint">⌘/Ctrl + 滚轮缩放</span>
      </div>
      <div class="gantt-toolbar-right">
        <button class="btn btn-ghost btn-sm" onclick="shiftG(-3)">← 前3天</button>
        <button class="btn btn-secondary btn-sm" onclick="resetG()">今天</button>
        <button class="btn btn-ghost btn-sm" onclick="shiftG(3)">后3天 →</button>
        <button class="btn btn-primary btn-sm" onclick="openSubmit()" style="margin-left:6px">+ 提交需求</button>
      </div>
    </div>`:''}
    <div class="gantt-scroll" id="${cid}Scroll">
      <div class="gantt-container">
        <div class="gantt-left">
          <div class="gantt-left-header"><div class="gantt-left-header-top">需求方 / 需求</div><div class="gantt-left-header-bottom">时间 →</div></div>
          ${leftH}
        </div>
        <div class="gantt-right" style="width:${totalW}px">
          <div class="gantt-header"><div class="gantt-header-dates">${dateH}</div><div class="gantt-header-hours">${hourH}</div></div>
          <div class="gantt-body" id="${cid}Body">
            ${bodyH}
            ${showNow?`<div class="gantt-now-line" style="left:${nowX}px"></div>`:''}
          </div>
        </div>
      </div>
    </div>`;

  const scroll=document.getElementById(cid+'Scroll');
  if(scroll&&nowX>200) scroll.scrollLeft=nowX-300;
}

// ===== Drag — registered ONCE globally =====
function initGlobalDrag() {
  document.addEventListener('mousedown', e => {
    const handle = e.target.closest('.rh');
    const bar = e.target.closest('.gantt-bar');
    if (!bar) return;
    const id = handle ? handle.dataset.id : bar.dataset.id;
    if (!id) return;
    const d = demands.find(x => x.id === id);
    if (!d) return;

    // Non-draggable items: just open detail on click
    const canDrag = currentRole === 'designer' && d.status !== '已完成' && d.status !== '已拒绝' && handle;
    const canMove = currentRole === 'designer' && d.status !== '已完成' && d.status !== '已拒绝' && !handle;

    if (!canDrag && !canMove) {
      // Can't drag at all — detail opens on dblclick (handled separately)
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    hideTip();

    const type = handle ? (handle.dataset.handle === 'left' ? 'resize-l' : 'resize-r') : 'move';
    drag = { id, type, startX: e.clientX, origStart: d.start, origEnd: d.end, bar, moved: false };
    bar.classList.add('dragging');
    document.body.classList.add('is-dragging');
    document.body.style.cursor = type === 'move' ? 'grabbing' : 'col-resize';
    document.body.style.userSelect = 'none';
  });

  document.addEventListener('mousemove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    // Only count as "moved" if dragged more than 3px
    if (Math.abs(dx) > 3) drag.moved = true;
    if (!drag.moved) return;

    const d = demands.find(x => x.id === drag.id);
    if (!d) return;
    const hw = HOUR_W();
    // Convert pixel delta to working-hours delta (skipping overnight gaps)
    const workHourShift = Math.round(dx / hw * 2) / 2; // snap 30min in visual/working hours

    // Convert a working-hour shift into a real datetime shift
    // Working hours: each day has HOURS_PER_DAY visible hours (8-20)
    function applyWorkShift(baseDT, shift) {
      const base = new Date(baseDT);
      let h = base.getHours() + base.getMinutes() / 60;
      let dayAdd = 0;
      let newH = (h - DAY_START_H) + shift; // position in working hours from day start

      // Handle crossing day boundaries
      while (newH >= HOURS_PER_DAY) {
        newH -= HOURS_PER_DAY;
        dayAdd++;
      }
      while (newH < 0) {
        newH += HOURS_PER_DAY;
        dayAdd--;
      }

      const finalH = DAY_START_H + newH;
      const fh = Math.floor(finalH);
      const fm = (finalH - fh) >= 0.5 ? 30 : 0;

      const result = new Date(base);
      result.setDate(result.getDate() + dayAdd);
      result.setHours(fh, fm, 0, 0);
      return fromTS(result.getTime());
    }

    // Always compute new start/end from originals — never from mutated d.start/d.end
    if (drag.type === 'move') {
      d.start = applyWorkShift(drag.origStart, workHourShift);
      d.end = applyWorkShift(drag.origEnd, workHourShift);
    } else if (drag.type === 'resize-l') {
      const ns = applyWorkShift(drag.origStart, workHourShift);
      if (diffH(ns, drag.origEnd) >= 0.5) {
        d.start = ns;
        d.end = drag.origEnd;
      }
    } else {
      const ne = applyWorkShift(drag.origEnd, workHourShift);
      if (diffH(drag.origStart, ne) >= 0.5) {
        d.start = drag.origStart;
        d.end = ne;
      }
    }

    const origin = currentPage === 'gantt' ? ganttStartDay : dayStr(-1);
    const x1 = dtToX(d.start, origin);
    const x2 = dtToX(d.end, origin);
    drag.bar.style.left = x1 + 'px';
    drag.bar.style.width = Math.max(x2 - x1, 16) + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (!drag) return;
    const wasMoved = drag.moved;
    const clickedId = drag.id;
    drag.bar.classList.remove('dragging');
    document.body.classList.remove('is-dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';

    if (wasMoved) {
      // Actually dragged — save new positions
      saveData(demands);
      const dd = demands.find(x => x.id === clickedId);
      if (dd) dbSyncUpdate(clickedId, { start: dd.start, end: dd.end });
    } else {
      // Just clicked (no drag) — open detail panel
      // Restore original values since nothing moved
      const d = demands.find(x => x.id === clickedId);
      if (d) {
        d.start = drag.origStart;
        d.end = drag.origEnd;
      }
    }

    drag = null;

    if (wasMoved) {
      renderCurGantt();
    }
    // Detail panel now opens on dblclick, not single click
  });

  // ===== Double-click on gantt bar or left row opens detail =====
  document.addEventListener('dblclick', e => {
    const bar = e.target.closest('.gantt-bar');
    if (bar && bar.dataset.id) {
      openDetail(bar.dataset.id);
      return;
    }
  });
}

// ===== Zoom (Ctrl/Cmd + scroll) =====
function initZoom() {
  document.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const ganttEl = e.target.closest('.gantt-scroll');
    if (!ganttEl) return;
    e.preventDefault();

    // Get scroll position ratio before zoom
    const scrollRatio = ganttEl.scrollWidth > 0 ? (ganttEl.scrollLeft + ganttEl.clientWidth / 2) / ganttEl.scrollWidth : 0;

    if (e.deltaY < 0 && zoomIdx < ZOOM_LEVELS.length - 1) zoomIdx++;
    else if (e.deltaY > 0 && zoomIdx > 0) zoomIdx--;
    else return;

    renderCurGantt();

    // Restore scroll position ratio after re-render
    requestAnimationFrame(() => {
      const newScroll = document.getElementById(currentPage === 'gantt' ? 'mainGanttScroll' : 'dashGanttScroll');
      if (newScroll) {
        newScroll.scrollLeft = scrollRatio * newScroll.scrollWidth - newScroll.clientWidth / 2;
      }
    });
  }, { passive: false });
}

// ===== Tooltip =====
function showTip(e, id) {
  if (drag) return;
  const d = demands.find(x => x.id === id);
  if (!d) return;
  const hrs = workHours(d.start, d.end);
  const tip = $('#ganttTooltip');
  tip.innerHTML = `<div class="tt-title">${d.title}</div>
    <div class="tt-row"><span class="tt-label">需求方</span><span class="tt-value">${d.requester}</span></div>
    <div class="tt-row"><span class="tt-label">类型</span><span class="tt-value">${d.type}</span></div>
    <div class="tt-row"><span class="tt-label">优先级</span><span class="tt-value">${d.priority}</span></div>
    <div class="tt-row"><span class="tt-label">状态</span><span class="tt-value">${d.status}</span></div>
    <div class="tt-row"><span class="tt-label">开始</span><span class="tt-value">${fmtDT(d.start)}</span></div>
    <div class="tt-row"><span class="tt-label">结束</span><span class="tt-value">${fmtDT(d.end)}</span></div>
    <div class="tt-row"><span class="tt-label">时长</span><span class="tt-value">${hrs>=HOURS_PER_DAY?Math.round(hrs/HOURS_PER_DAY*10)/10+'天':hrs+'小时'}</span></div>`;
  tip.classList.add('visible');
  posTip(e);
}
function posTip(e) {
  const tip=$('#ganttTooltip');
  let x=e.clientX+14,y=e.clientY+14;
  if(x+300>window.innerWidth) x=e.clientX-310;
  if(y+200>window.innerHeight) y=e.clientY-200;
  tip.style.left=x+'px'; tip.style.top=y+'px';
}
function hideTip() { $('#ganttTooltip').classList.remove('visible'); }

// ===== Gantt Controls =====
function setGF(f) { ganttFilter=f; renderCurGantt(); }
function shiftG(d) { const b=new Date(ganttStartDay+'T00:00:00'); b.setDate(b.getDate()+d); ganttStartDay=b.toISOString().split('T')[0]; renderCurGantt(); }
function resetG() { ganttStartDay=dayStr(-1); renderCurGantt(); }
function renderCurGantt() {
  if(currentPage==='gantt') renderGantt('mainGantt',ganttStartDay,ganttDayCount,ganttFilter,false);
  else if(currentPage==='dashboard') renderGantt('dashGantt',dayStr(-1),5,'active',true);
}

// ===== Side Panel (detail + edit + delete) =====
let uploadedImages = []; // for submit form

function openDetail(id) {
  const d = demands.find(x => x.id === id);
  if (!d) return;
  $('#sidePanelTitle').textContent = d.title;
  const hrs = workHours(d.start, d.end);
  const imgs = d.images && d.images.length ? `<div style="margin-top:14px"><span class="detail-label" style="display:block;margin-bottom:6px">参考图片</span><div id="detailThumbs" style="display:flex;flex-wrap:wrap;gap:6px">${d.images.map((src,i)=>`<img src="${src}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;border:1px solid var(--g200);cursor:zoom-in">`).join('')}</div></div>` : '';

  $('#sidePanelBody').innerHTML = `
    <div class="detail-grid">
      <div class="detail-item"><span class="detail-label">编号</span><span class="detail-value" style="font-family:monospace">${d.id}</span></div>
      <div class="detail-item"><span class="detail-label">需求方</span><span class="detail-value" style="display:flex;align-items:center;gap:5px"><div class="mini-avatar" style="background:${avColor(d.requester)}">${d.requester[0]}</div>${d.requester}</span></div>
      <div class="detail-item"><span class="detail-label">类型</span><span class="detail-value">${d.type}</span></div>
      <div class="detail-item"><span class="detail-label">优先级</span><span class="detail-value">${pTag(d.priority)}</span></div>
      <div class="detail-item"><span class="detail-label">状态</span><span class="detail-value">${sDot(d.status)}</span></div>
      <div class="detail-item"><span class="detail-label">时长</span><span class="detail-value">${hrs>=HOURS_PER_DAY?Math.round(hrs/HOURS_PER_DAY*10)/10+'天':hrs+'小时'}</span></div>
      <div class="detail-item"><span class="detail-label">开始</span><span class="detail-value">${fmtDT(d.start)}</span></div>
      <div class="detail-item"><span class="detail-label">结束</span><span class="detail-value">${fmtDT(d.end)}</span></div>
    </div>
    <div class="detail-desc">${d.desc}</div>
    ${imgs}
    <div class="detail-actions" style="flex-wrap:wrap">
      ${currentRole==='designer'?`
        ${d.status==='待确认'?`<button class="btn btn-success" onclick="updSt('${d.id}','已确认')">✓ 确认</button><button class="btn btn-danger" onclick="updSt('${d.id}','已拒绝')">✗ 拒绝</button>`:''}
        ${d.status==='已确认'?`<button class="btn btn-primary" onclick="updSt('${d.id}','设计中')">🎨 开始设计</button>`:''}
        ${d.status==='设计中'?`<button class="btn btn-secondary" onclick="updSt('${d.id}','待审核')">📤 提交审核</button>`:''}
        ${d.status==='待审核'?`<button class="btn btn-success" onclick="updSt('${d.id}','已完成')">✅ 完成</button><button class="btn btn-secondary" onclick="updSt('${d.id}','设计中')">↩ 退回</button>`:''}
      `:`
        ${d.status==='待审核'?`<button class="btn btn-success" onclick="updSt('${d.id}','已完成')">✅ 通过</button><button class="btn btn-secondary" onclick="updSt('${d.id}','设计中')">↩ 需修改</button>`:''}
      `}
      <div style="margin-left:auto;display:flex;gap:6px">
        <button class="btn btn-ghost btn-sm" onclick="openEdit('${d.id}')" style="color:var(--primary)">✏️ 编辑</button>
        <button class="btn btn-ghost btn-sm" onclick="deleteDemand('${d.id}')" style="color:var(--danger)">🗑 删除</button>
      </div>
    </div>`;
  $('#sidePanelOverlay').classList.add('active');
  // Bind lightbox click on thumbnails
  const thumbContainer = document.getElementById('detailThumbs');
  if (thumbContainer) {
    const thumbImgs = thumbContainer.querySelectorAll('img');
    const demandId = d.id;
    thumbImgs.forEach((img, idx) => {
      img.onclick = function(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        openLightbox(demandId, idx);
        return false;
      };
    });
  }
}

function openEdit(id) {
  const d = demands.find(x => x.id === id);
  if (!d) return;
  $('#sidePanelTitle').textContent = '编辑需求';
  uploadedImages = d.images ? [...d.images] : [];
  $('#sidePanelBody').innerHTML = `
    <form onsubmit="handleEdit(event,'${d.id}')" style="display:flex;flex-direction:column;gap:14px">
      <div class="form-group"><label class="form-label">需求名称 <span class="required">*</span></label><input class="form-input" name="title" required value="${d.title}"></div>
      <div class="form-group"><label class="form-label">需求方 <span class="required">*</span></label>${buildRequesterInput(d.requester)}</div>
      <div class="form-group"><label class="form-label">设计类型 <span class="required">*</span></label><select class="form-select" name="type" required>${TYPES.map(t=>`<option value="${t}" ${t===d.type?'selected':''}>${t}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">优先级 <span class="required">*</span></label><select class="form-select" name="priority" required>${['紧急','高','中','低'].map(p=>`<option value="${p}" ${p===d.priority?'selected':''}>${PRI_DOT[p]} ${p}</option>`).join('')}</select></div>
      <div class="form-group"><label class="form-label">开始时间 <span class="required">*</span></label><input class="form-input" type="datetime-local" name="start" required value="${d.start}"></div>
      <div class="form-group"><label class="form-label">结束时间 <span class="required">*</span></label><input class="form-input" type="datetime-local" name="end" required value="${d.end}"></div>
      <div class="form-group"><label class="form-label">详细描述 <span class="required">*</span></label><textarea class="form-textarea" name="desc" required>${d.desc}</textarea></div>
      <div class="form-group"><label class="form-label">参考图片</label>${buildImageUploader('editImages')}</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px">
        <button type="button" class="btn btn-secondary" onclick="openDetail('${d.id}')">取消</button>
        <button type="submit" class="btn btn-primary">保存修改</button>
      </div>
    </form>`;
  initImageUploader('editImages');
}

function handleEdit(e, id) {
  e.preventDefault();
  const d = demands.find(x => x.id === id);
  if (!d) return;
  const fd = new FormData(e.target);
  const reqInput = e.target.querySelector('[name="requester"]');
  const reqVal = reqInput ? reqInput.value.trim() : fd.get('requester');
  d.title = fd.get('title');
  d.requester = reqVal;
  d.type = fd.get('type');
  d.priority = fd.get('priority');
  d.start = fd.get('start');
  d.end = fd.get('end');
  d.desc = fd.get('desc');
  d.images = [...uploadedImages];
  // Add new requester to list if not exists
  if (reqVal && !REQUESTERS.includes(reqVal)) REQUESTERS.push(reqVal);
  saveData(demands);
  dbSyncUpdate(id, d);
  toast('需求已更新');
  openDetail(id);
  renderCurGantt();
}

function deleteDemand(id) {
  const d = demands.find(x => x.id === id);
  if (!d) return;
  if (!confirm(`确定删除「${d.title}」？此操作不可撤销。`)) return;
  demands = demands.filter(x => x.id !== id);
  saveData(demands);
  dbSyncDelete(id);
  toast('需求已删除', 'warning');
  closePanel();
  renderCurGantt();
  updateBadge();
}

function closePanel() { $('#sidePanelOverlay').classList.remove('active'); }

// ===== Image Lightbox =====
let _lbId = null, _lbIdx = 0;

function openLightbox(demandId, idx) {
  _lbId = demandId;
  _lbIdx = idx;
  const d = demands.find(x => x.id === demandId);
  console.log('[Lightbox] open', demandId, idx, 'images:', d ? d.images : 'demand not found');
  if (!d || !d.images || !d.images.length) return;

  let overlay = document.getElementById('imgLightbox');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'imgLightbox';
    overlay.innerHTML = `
      <div class="lb-backdrop" onclick="closeLightbox()"></div>
      <button class="lb-arrow lb-prev" onclick="lbPrev()" title="上一张">‹</button>
      <img class="lb-img" id="lbImg" />
      <button class="lb-arrow lb-next" onclick="lbNext()" title="下一张">›</button>
      <span class="lb-counter" id="lbCounter"></span>
      <button class="lb-close" onclick="closeLightbox()" title="关闭">×</button>`;
    document.body.appendChild(overlay);
  }
  overlay.classList.add('active');
  _lbRender(d);
  document.addEventListener('keydown', _lbKey);
}

function closeLightbox() {
  const el = document.getElementById('imgLightbox');
  if (el) el.classList.remove('active');
  document.removeEventListener('keydown', _lbKey);
}

function lbPrev() {
  const d = demands.find(x => x.id === _lbId);
  if (!d || !d.images) return;
  _lbIdx = (_lbIdx - 1 + d.images.length) % d.images.length;
  _lbRender(d);
}

function lbNext() {
  const d = demands.find(x => x.id === _lbId);
  if (!d || !d.images) return;
  _lbIdx = (_lbIdx + 1) % d.images.length;
  _lbRender(d);
}

function _lbRender(d) {
  document.getElementById('lbImg').src = d.images[_lbIdx];
  document.getElementById('lbCounter').textContent = (d.images.length > 1) ? `${_lbIdx + 1} / ${d.images.length}` : '';
  // Hide arrows if only 1 image
  const prev = document.querySelector('.lb-prev');
  const next = document.querySelector('.lb-next');
  if (prev) prev.style.display = d.images.length > 1 ? '' : 'none';
  if (next) next.style.display = d.images.length > 1 ? '' : 'none';
}

function _lbKey(e) {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') lbPrev();
  else if (e.key === 'ArrowRight') lbNext();
}
function updSt(id,st) {
  const d=demands.find(x=>x.id===id); if(!d)return;
  d.status=st; saveData(demands);
  dbSyncUpdate(id, { status: st });
  toast(`「${d.title}」→ ${st}`);
  closePanel();
  renderCurGantt();
  nav(currentPage);
}

// ===== Requester Input (select + add new) =====
function buildRequesterInput(selected) {
  return `<div style="display:flex;gap:6px;align-items:center">
    <select class="form-select" name="requester" id="reqSelect" style="flex:1" onchange="if(this.value==='__add__'){this.style.display='none';this.nextElementSibling.style.display='flex';}">
      <option value="">选择</option>
      ${REQUESTERS.map(r=>`<option value="${r}" ${r===selected?'selected':''}>${r}</option>`).join('')}
      <option value="__add__">+ 添加新成员...</option>
    </select>
    <div style="display:none;flex:1;gap:6px;align-items:center" id="newReqWrap">
      <input class="form-input" name="requester_new" placeholder="输入姓名" style="flex:1">
      <button type="button" class="btn btn-ghost btn-sm" onclick="cancelNewReq(this)" style="flex-shrink:0">取消</button>
    </div>
  </div>`;
}
function cancelNewReq(btn) {
  const wrap = btn.parentElement;
  const sel = wrap.previousElementSibling;
  wrap.style.display = 'none';
  sel.style.display = '';
  sel.value = '';
  wrap.querySelector('input').value = '';
}
function getRequesterValue(form) {
  const sel = form.querySelector('[name="requester"]');
  const newInput = form.querySelector('[name="requester_new"]');
  if (sel && sel.style.display !== 'none' && sel.value && sel.value !== '__add__') return sel.value;
  if (newInput && newInput.value.trim()) {
    const name = newInput.value.trim();
    if (!REQUESTERS.includes(name)) REQUESTERS.push(name);
    return name;
  }
  return '';
}

// ===== Image Uploader =====
function buildImageUploader(containerId) {
  return `<div id="${containerId}" class="img-upload-zone" style="border:2px dashed var(--g200);border-radius:var(--r-sm);padding:16px;text-align:center;cursor:pointer;transition:var(--tr);min-height:80px;position:relative">
    <div class="img-upload-preview" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div>
    <div class="img-upload-hint" style="font-size:.78rem;color:var(--g400)">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="vertical-align:middle;margin-right:4px"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15L16 10L5 21"/></svg>
      点击上传 / 拖拽 / Ctrl+V 粘贴图片
    </div>
    <input type="file" multiple accept="image/*" style="position:absolute;inset:0;opacity:0;cursor:pointer" onchange="handleFileSelect(event,'${containerId}')">
  </div>`;
}

function initImageUploader(containerId) {
  const zone = document.getElementById(containerId);
  if (!zone) return;
  // Render existing images
  renderUploadedImages(containerId);
  // Drag & drop
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.style.borderColor = 'var(--primary)'; zone.style.background = 'var(--primary-bg)'; });
  zone.addEventListener('dragleave', () => { zone.style.borderColor = 'var(--g200)'; zone.style.background = ''; });
  zone.addEventListener('drop', e => { e.preventDefault(); zone.style.borderColor = 'var(--g200)'; zone.style.background = ''; handleFiles(e.dataTransfer.files, containerId); });
  // Paste
  zone.addEventListener('paste', e => { const items = e.clipboardData.items; for (const item of items) { if (item.type.startsWith('image/')) { handleFiles([item.getAsFile()], containerId); break; } } });
  // Make zone focusable for paste
  zone.setAttribute('tabindex', '0');
}

function handleFileSelect(e, containerId) {
  handleFiles(e.target.files, containerId);
  e.target.value = '';
}

function handleFiles(files, containerId) {
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const reader = new FileReader();
    reader.onload = ev => {
      uploadedImages.push(ev.target.result);
      renderUploadedImages(containerId);
    };
    reader.readAsDataURL(file);
  }
}

function renderUploadedImages(containerId) {
  const zone = document.getElementById(containerId);
  if (!zone) return;
  const preview = zone.querySelector('.img-upload-preview');
  if (!preview) return;
  preview.innerHTML = uploadedImages.map((src, i) => `
    <div style="position:relative;width:64px;height:64px;flex-shrink:0">
      <img src="${src}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;border:1px solid var(--g200)">
      <button type="button" onclick="removeImage(${i},'${containerId}')" style="position:absolute;top:-4px;right:-4px;width:18px;height:18px;border-radius:50%;background:var(--danger);color:#fff;border:none;font-size:.65rem;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1">×</button>
    </div>
  `).join('');
}

function removeImage(idx, containerId) {
  uploadedImages.splice(idx, 1);
  renderUploadedImages(containerId);
}

// ===== Submit Modal =====
function openSubmit() {
  uploadedImages = [];
  $('#submitBody').innerHTML = `<form onsubmit="handleSubmit(event)" style="display:flex;flex-direction:column;gap:14px">
    <div class="form-group"><label class="form-label">需求名称 <span class="required">*</span></label><input class="form-input" name="title" required placeholder="简明扼要描述需求"></div>
    <div class="form-group"><label class="form-label">需求方 <span class="required">*</span></label>${buildRequesterInput('')}</div>
    <div class="form-group"><label class="form-label">设计类型 <span class="required">*</span></label><select class="form-select" name="type" required><option value="">选择</option>${TYPES.map(t=>`<option value="${t}">${t}</option>`).join('')}</select></div>
    <div class="form-group"><label class="form-label">优先级 <span class="required">*</span></label><select class="form-select" name="priority" required><option value="中">中</option><option value="紧急">🔴 紧急</option><option value="高">🟠 高</option><option value="低">🟢 低</option></select></div>
    <div class="form-group"><label class="form-label">开始时间 <span class="required">*</span></label><input class="form-input" type="datetime-local" name="start" required></div>
    <div class="form-group"><label class="form-label">结束时间 <span class="required">*</span></label><input class="form-input" type="datetime-local" name="end" required></div>
    <div class="form-group"><label class="form-label">详细描述 <span class="required">*</span></label><textarea class="form-textarea" name="desc" required placeholder="请详细描述需求内容、风格偏好、参考案例等"></textarea><span class="form-hint">💡 描述越清晰，设计越准确</span></div>
    <div class="form-group"><label class="form-label">参考图片</label>${buildImageUploader('submitImages')}</div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:4px"><button type="button" class="btn btn-secondary" onclick="closeSubmit()">取消</button><button type="submit" class="btn btn-primary btn-lg">提交需求</button></div>
  </form>`;
  $('#submitOverlay').classList.add('active');
  requestAnimationFrame(() => initImageUploader('submitImages'));
}
function closeSubmit() { $('#submitOverlay').classList.remove('active'); }
function handleSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const reqVal = getRequesterValue(e.target);
  if (!reqVal) { toast('请选择或输入需求方', 'error'); return; }
  const newDemand = {
    id:'D'+(1000+demands.length+1), title:fd.get('title'), desc:fd.get('desc'),
    requester:reqVal, type:fd.get('type'), priority:fd.get('priority'),
    status:'待确认', start:fd.get('start'), end:fd.get('end'),
    created:fromTS(Date.now()), images:[...uploadedImages]
  };
  demands.unshift(newDemand);
  saveData(demands);
  dbSyncInsert(newDemand);
  toast('需求提交成功！');
  closeSubmit();
  renderCurGantt();
  updateBadge();
}

// ===== Flow =====
function renderFlow() {
  const steps=[
    {t:'① 提交需求',d:'市场部同事点击<strong>「+ 提交需求」</strong>按钮，在弹窗中填写需求名称、类型、优先级、开始/结束时间（精确到小时）、详细描述。提交后自动进入排期表。'},
    {t:'② 需求确认',d:'设计师在<strong>「排期表」</strong>中点击需求条，右侧面板查看详情并确认/拒绝。'},
    {t:'③ 拖拽排期',d:'在排期表中<strong>拖拽调整时间</strong>（精确到30分钟）：<ul><li>拖拽整个条 → 平移开始/结束时间</li><li>拖拽左边缘 → 调整开始时间</li><li>拖拽右边缘 → 调整结束时间</li><li>⌘/Ctrl + 滚轮 → 缩放时间颗粒度</li></ul>'},
    {t:'④ 设计执行',d:'设计师开始工作，状态更新为「设计中」。需求方可在排期表实时查看进度条。完成后提交审核。'},
    {t:'⑤ 审核交付',d:'需求方审核设计稿：通过→「已完成」，需修改→退回「设计中」。全流程透明可追溯。'}
  ];
  return `<div style="max-width:660px;margin:0 auto">
    <div style="text-align:center;margin-bottom:28px" class="animate-in"><h2 style="font-size:1.3rem;font-weight:700;color:var(--g900);margin-bottom:5px">📐 设计需求协作流程</h2><p style="font-size:.86rem;color:var(--g500)">从提交到交付，全流程透明高效</p></div>
    <div class="flow-steps">${steps.map((s,i)=>`<div class="flow-step animate-in"><div class="flow-step-indicator"><div class="flow-step-number">${i+1}</div><div class="flow-step-line"></div></div><div class="flow-step-content"><div class="flow-step-title">${s.t}</div><div class="flow-step-desc">${s.d}</div></div></div>`).join('')}</div></div>`;
}

// ===== Nav & Init =====
function nav(page) {
  currentPage=page;
  const titles={dashboard:'总览',gantt:'排期表',flow:'流程说明'};
  $$('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));
  $('#pageTitle').textContent=titles[page]||page;
  const c=$('#pageContainer');
  const r={dashboard:renderDash,gantt:()=>`<div class="gantt-wrapper" id="mainGantt" style="height:calc(100vh - 130px)"></div>`,flow:renderFlow};
  c.innerHTML=r[page]?r[page]():'';
  c.scrollTop=0;
  requestAnimationFrame(()=>{
    if(page==='gantt') renderGantt('mainGantt',ganttStartDay,ganttDayCount,ganttFilter,false);
    if(page==='dashboard') renderGantt('dashGantt',dayStr(-1),5,'active',true);
  });
  updateBadge();
  $('#sidebar').classList.remove('open');
}
// Alias for inline onclick
function navigateTo(p) { nav(p); }

function updateBadge() {
  const p=demands.filter(d=>d.status==='待确认').length;
  const b=$('#poolBadge'); b.textContent=p; b.style.display=p>0?'inline':'none';
}

document.addEventListener('DOMContentLoaded',()=>{
  $$('.nav-item').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();nav(el.dataset.page)}));
  $$('.role-btn').forEach(btn=>btn.addEventListener('click',()=>{
    $$('.role-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    currentRole=btn.dataset.role;
    $('#currentUser').innerHTML=`<span>${currentRole==='designer'?'设':'需'}</span>`;
    toast(`已切换为${currentRole==='designer'?'设计师':'需求方'}视角`);
    nav(currentPage);
  }));
  // Side panel
  $('#sidePanelClose').addEventListener('click',closePanel);
  $('#sidePanelOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closePanel()});
  // Prevent clicks inside panel from closing
  $('#sidePanel').addEventListener('click',e=>e.stopPropagation());
  // Submit modal
  $('#submitClose').addEventListener('click',closeSubmit);
  $('#submitOverlay').addEventListener('click',e=>{if(e.target===e.currentTarget)closeSubmit()});
  // Mobile menu
  $('#menuToggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
  // Tooltip follow (only when not dragging)
  document.addEventListener('mousemove',e=>{
    if(drag) return;
    if($('#ganttTooltip').classList.contains('visible')) posTip(e);
  });
  // Global drag
  initGlobalDrag();
  // Zoom
  initZoom();
  // Go
  nav('dashboard');
  // Sync with Supabase (background — UI already rendered from localStorage)
  syncFromSupabase();
});
