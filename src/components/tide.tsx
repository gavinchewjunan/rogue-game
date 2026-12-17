import {drive,rig,lineMeter} from "./angler";
import {bank,paintRiver,type PierArt} from "./river";
import {useEffect,useRef,useState} from "react";
import {dockAction,type Game} from "../game/dungeon";
import {harborForecast} from "../game/home";
import {cast,colors,cost,hints,journal,land,species,tick,upgrade,type Cast} from "../game/fishing";

function Fish({id,known}:{id:number;known:boolean}){
  return <span aria-hidden="true" style={{display:"block",width:52,height:52,flexShrink:0,
    background:"url(/tidefish.webp) "+(id%4*100/3)+"% "+(Math.floor(id/4)*50)+"% / 400% 300% no-repeat",
    filter:known?"drop-shadow(0 2px 4px #0009)":"brightness(0) opacity(.68)",imageRendering:"pixelated"}}/>;
}
export function Tide({game,act,paused,full,cue}:{game:Game;full:boolean;cue:(freq:number)=>void;act:(fn:(g:Game)=>Game)=>void;paused:()=>boolean}){
  const zh=game.lang==="zh",tr=(cn:string,en:string)=>zh?cn:en;
  const p=game.actors.find(a=>a.id===game.playerId)!;
  const [book,refresh]=useState(journal),[weather,forecast]=useState(()=>harborForecast());
  const current=useRef<Cast|null>(null),held=useRef(false);
  const [view,draw]=useState<Cast|null>(null),[notice,say]=useState("");
  const a=view,active=a&&["cast","hook","bite","wait","fight"].includes(a.phase);
  const canvas=useRef<HTMLCanvasElement>(null),lastFrame=useRef<Cast|null>(null);
  const time=useRef(0),age=useRef(0);
  const [wide,setWide]=useState(true);
  const [zoom,setZoom]=useState(0);
  const [art,setArt]=useState<PierArt>({});
  useEffect(()=>{
    let live=true;
    for(const [key,src] of [["shore","tidebank"],["lure","tidelure"],["grips","fine-grips"],["parts","tackle/parts"],["spool","tackle/spool"],["gear","tackle/gear"],["fish","tidefish"]] as const){
      const image=new Image();
      image.onload=()=>{if(live&&image.naturalWidth)setArt(old=>({...old,[key]:image}))};
      image.src="/"+src+".webp";
    }
    return ()=>{live=false};
  },[]);
  useEffect(()=>{
    let live=true;
    setArt(old=>({...old,astral:undefined}));

    const img=new Image();
    img.onload=()=>{if(live)setArt(old=>({...old,astral:img}))};
    img.src=p.classId==="wizard"?"/astral-grip.webp":"/tackle/"+p.classId+".webp";
    return ()=>{live=false};
  },[p.classId]);
  const cycle=useRef(rig(p.classId,zh));
  const sky=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{
    const layer=document.createElement("canvas");
    layer.width=1600;layer.height=900;
    const ctx=layer.getContext("2d");
    if(ctx){ctx.scale(2,2);bank(ctx,weather.phase,weather.rain,art);sky.current=layer}
  },[weather.phase,weather.rain,art.shore]);
  const [first,setFirst]=useState(false),[failed,setFailed]=useState(false);
  function start(){
    if(!wide)setWide(true);
    if(current.current||paused()||(lastFrame.current?.phase==="land"&&age.current<.88))return;
    act(g=>{
      const next=dockAction(g,0,2);
      if(next===g)return g;
      held.current=false;say("");setFirst(false);setFailed(false);
      current.current=cast(book,p.classId==="fatfish");
      age.current=0;cue(192);draw({...current.current});return next;
    });
  }
  function leaveDock(){
    if(paused())return;
    held.current=false;
    current.current=null;
    act(g=>g.focus==="dock"?{...g,focus:null}:g);
  }
  function pull(){
    if(paused())return;
    const s=current.current;
    if(!s){start();return}
    if(s.phase==="bite"){
      s.phase="hook";s.timer=.46;age.current=0;cue(520);draw({...s});
    }
    held.current=s.phase==="fight"||s.phase==="hook";
  }
  useEffect(()=>{
    const release=()=>{held.current=false};
    function down(e:KeyboardEvent){
      if(paused())return;
      if(e.key==="Escape"){
        e.preventDefault();
        e.stopImmediatePropagation();
        if(!e.repeat)leaveDock();
        return;
      }
      if(e.code!=="Space")return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)pull();
    }
    const up=(e:KeyboardEvent)=>{if(e.code==="Space")release()};
    window.addEventListener("keydown",down,true);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",release);
    const clock=window.setInterval(()=>forecast(harborForecast()),1000);
    let last=performance.now(),raf=0;
    const c=canvas.current?.getContext("2d");
    const frame=(now:number)=>{
      raf=requestAnimationFrame(frame);
      const dt=Math.max(0,Math.min(.06,(now-last)/1000));last=now;
      if(document.hidden||paused()){release();return}
      const s=current.current;
      time.current+=dt;age.current+=dt;
      if(c&&sky.current){
        c.setTransform(2,0,0,2,0,0);
        if(cycle.current.hero!==p.classId)cycle.current=rig(p.classId,zh);
        cycle.current.zh=zh;
        drive(cycle.current,s,held.current,dt);
        const focus=wide&&s?.phase!=="cast"&&(s||!lastFrame.current)?zoom:0;
        paintRiver(c,sky.current,time.current,s??lastFrame.current,age.current,held.current,weather.rain,weather.phase===3,full,focus?{...art,zoom:true}:art,cycle.current);
        if(focus&&canvas.current){
          c.save();c.setTransform(1,0,0,1,0,0);
          if(focus===1)c.drawImage(canvas.current,390,0,720,405,0,0,1600,900);
          else c.drawImage(canvas.current,290,324,800,450,0,0,1600,900);
          c.restore();
          if(s?.phase==="fight")lineMeter(c,630,110,630,300,s,zh);
        }
      }
      if(!s)return;
      const old=s.phase;
      tick(s,dt,held.current);
      if(s.phase!==old){
        age.current=0;
        if(s.phase==="bite")cue(920);
        if(s.phase==="wait")cue(115);
      }
      if(!["cast","hook","bite","wait","fight"].includes(s.phase)){
        lastFrame.current=s;
        cue(s.phase==="land"?740:95);
        current.current=null;release();
        if(s.phase==="land"){
          setFirst(!book.records[s.id]?.count);
          act(g=>{
            const next=land(g,s);
            if(g===next){setFailed(true);say(tr("记录保存失败，鱼获未结算","Save failed. Catch not recorded."))}
            else if(g.pocket.every(Boolean))say(tr("背包已满，自动出售","Bag full · sold"));
            refresh(journal());return next;
          });
        }
      }
      if(s.phase!==old||(s.phase==="fight"&&Math.floor(time.current*30)!==Math.floor((time.current-dt)*30)))draw({...s});
    };
    raf=requestAnimationFrame(frame);
    return ()=>{
      cancelAnimationFrame(raf);clearInterval(clock);
      window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up);
      window.removeEventListener("blur",release);
    };
  },[book,zh,p.classId,weather.phase,weather.rain,full,art,wide,zoom]);
  const phase=a?.phase,rare=a&&a.rank>0&&phase!=="wait"&&phase!=="cast",color=rare?colors[a.rank]:"#8ce6de";
  const ranks=zh?["普通","稀有","史诗","传奇","神话","隐藏"]:["Common","Rare","Epic","Legend","Mythic","Secret"];
  const result=a&&phase==="land"&&!failed;
  const pct=(n:number)=>Math.round(Math.max(0,Math.min(n,100)))+"%";
  return <div className={"mt-3 space-y-3 text-xs text-amber-100 "+(wide?"tide-wide":"")}>
    <div className="flex justify-between"><span>◈ {tr("潮汐水域","Tidal waters")} · {(zh?["清晨","白昼","黄昏","深夜"]:["Dawn","Day","Dusk","Night"])[weather.phase]} · {weather.rain?tr("雨","Rain"):tr("晴","Clear")}</span><span>{game.gold} G · {Math.floor(p.stamina)}/{p.maxStamina} {tr("体力","STA")}</span></div>
    <style>{`
    .river-view{position:relative;isolation:isolate;border:2px solid #bd894b;outline:1px solid #593120;outline-offset:2px;border-radius:8px;overflow:hidden;touch-action:none;user-select:none;cursor:pointer;box-shadow:0 0 0 1px #bce2ff32}
    .river-view canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;max-height:55dvh;object-fit:contain;background:#06142a}
    .river-view:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 62%,#020818ba)}
    .river-instrument{position:absolute;z-index:1;bottom:12px;left:50%;transform:translateX(-50%);width:min(92%,450px);padding:10px 15px;border:1px solid #c5eaff33;border-radius:12px;background:linear-gradient(#241d2ef5,#100e1af7);outline:1px solid #d3a862;outline-offset:2px;box-shadow:0 5px 32px #0006}
    .river-control{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:50px}
    .river-control button{min-width:34%;padding:0 16px;box-shadow:inset 0 -3px #0c173833}
    .river-bite{animation:tugFlash .42s ease-out infinite alternate}
    @keyframes tugFlash{to{box-shadow:inset 0 0 25px #ffc05b,0 0 18px #ffc05b88}}
    @media(max-width:700px),(max-height:600px){.river-view canvas{height:auto;aspect-ratio:16/9;object-fit:fill}.river-control{flex-direction:column;gap:6px}.river-control button{width:100%}.river-instrument{padding:5px 9px;bottom:4px}}
    @media(prefers-reduced-motion:reduce){.river-bite{animation:none}}
    div:has(>div>div>.tide-wide){backdrop-filter:none!important}
    .tide-wide{position:fixed;inset:0;z-index:10;margin:0!important;background:#091424;isolation:isolate}
    .tide-wide>*{margin:0!important}
    .tide-wide>.river-view{position:absolute;inset:0;border:none;outline:none;border-radius:0}
    .tide-wide>.river-view canvas{width:100%;height:100%;max-height:none;object-fit:contain}
    .tide-wide>.river-view:after{display:none}
    .tide-wide>details,.tide-wide>div:first-child,.tide-wide .river-control button{display:none}
    .tide-wide>.river-control,.tide-tools{position:absolute;top:10px;z-index:3;display:flex;gap:6px}
    .tide-tools{right:10px}
    .tide-tools button,.tide-wide>.river-control{background:#10182ce8;border:1px solid #bda36c;border-radius:9px;padding:8px 12px}
    .tide-wide>.river-control{pointer-events:none;left:10px;min-height:0;max-width:43%}
    .tide-wide .river-view strong{top:56px}
    @media(max-width:650px){.tide-wide>.river-control{top:60px;max-width:90%}.tide-tools{font-size:11px}.tide-wide .river-view strong{top:102px}}
    `}</style>
    {wide?<section className="tide-tools">
      <button type="button" onClick={()=>setZoom(z=>(z+1)%3)}>{zoom===0?tr("竿梢特写","Tip"):zoom===1?tr("线杯特写","Spool"):tr("返回全景","Wide")}</button>
      <button type="button" onClick={()=>{held.current=false;setWide(false);setZoom(0)}}>{tr("码头面板","Pier menu")}</button>
      <button type="button" onClick={leaveDock}>{tr("回村 · Esc","Village · Esc")}</button>
    </section>:<button type="button" className="rounded-lg border px-3 py-2" onClick={()=>setWide(true)}>{tr("全景钓鱼","Panoramic fishing")}</button>}
    <div className={"river-view "+(phase==="bite"&&full?"river-bite":"")}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pull()}}
      onPointerUp={()=>held.current=false} onLostPointerCapture={()=>held.current=false} onPointerCancel={()=>held.current=false}
      onContextMenu={e=>e.preventDefault()}>
      <canvas ref={canvas} width={1600} height={900} aria-label={tr("第一人称垂钓，点击水面或按空格操作","Fishing · tap water or use Space")}/>
      {rare&&a&&<strong className="absolute right-3 top-3 rounded-full bg-black/60 px-3 py-1" style={{color}}>✦ {ranks[a.rank]}</strong>}
      {result&&a&&<div className="river-instrument text-center text-base" style={{color}}>{species[a.id]![zh?0:1]}　{a.weight} kg　·　{species[a.id]![3]} G</div>}
      {phase==="fight"&&a&&<span className="sr-only">{tr("张力","Tension")} {pct(a.tension)} · {tr("收线","Reeled")} {pct(a.progress)}</span>}
    </div>
    <div className="river-control">
      <div role="status" className="text-sm" style={{color:phase==="bite"?"#ffd585":color}}>
        {phase==="cast"?tr("抛竿中…","Casting…"):phase==="hook"?tr("上钩了！准备收线","Hooked! Get ready"):
        phase==="wait"?tr("留意浮漂，等它下沉…","Watch the float…"):phase==="bite"?tr("咬钩了！点击水面扬竿！","Bite! Tap the water!"):
        phase==="fight"&&a?(a.force>15?tr("鱼在冲刺，松开卸力","Surge! Release"):tr("控制张力，保持在绿区","Keep tension in the green")):
        phase==="miss"?tr("错过咬钩","Missed bite"):phase==="snap"?tr("张力过高，断线了","Line snapped"):phase==="lost"?tr("鱼挣脱了","Fish escaped"):
        failed?"":result?(first?tr("首次发现 +10 G","First catch +10 G"):tr("捕获成功","Landed")):tr("点击水面或按空格抛竿","Tap the water or press Space")} {notice}
      </div>
      <button className="h-12 touch-none select-none rounded-lg text-sm font-bold text-slate-950 disabled:opacity-60"
        style={{background:phase==="bite"?"#ffce73":"linear-gradient(#ffe5a4,#d69a52)",border:"1px solid #ffdf9b"}} disabled={!active&&p.stamina<2}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pull()}}
        onLostPointerCapture={()=>held.current=false} onPointerUp={()=>held.current=false} onPointerCancel={()=>held.current=false}
        onContextMenu={e=>e.preventDefault()} onClick={e=>{if(e.detail===0)pull()}}>
        {phase==="cast"||phase==="wait"?tr("等待鱼讯","Waiting"):phase==="bite"?tr("扬竿！","Hook!"):phase==="fight"||phase==="hook"?tr("按住收线 · 松开卸力","Hold to reel · Release to ease"):tr("抛竿 · 2 体力","Cast · 2 STA")}
      </button>
    </div>
    {!active&&<>
      <details><summary className="cursor-pointer rounded-md border border-amber-200/20 bg-black/20 px-3 py-2 text-amber-200">{tr("鱼类图鉴","Fish journal")} · {book.records.filter(r=>r.count).length}/{species.length}</summary>
        {species.map((fish,i)=>{
          const r=book.records[i]!,hint=hints[i<6?0:i-5]!;
          return <div key={i} className="flex items-center gap-2 border-b border-white/10 py-2">
            <Fish id={i} known={!!r.count}/><span style={{color:colors[fish[4]]}}>{r.count?fish[zh?0:1]:"???"} · {ranks[fish[4]]}</span>
            <span className="ml-auto text-right">{hint[zh?0:1]}{r.count>0&&<><br/>×{r.count} · {r.best} kg</>}</span>
          </div>
        })}
      </details>
      <details><summary className="cursor-pointer rounded-md border border-amber-200/20 bg-black/20 px-3 py-2 text-amber-200">{tr("渔具工坊","Tackle workshop")}</summary>
        {(["rod","line","bait"] as const).map((k,i)=><button key={k} disabled={book[k]>=3||game.gold<cost(book[k])}
          className="my-1 flex w-full justify-between rounded-lg border border-white/20 p-3 disabled:opacity-50"
          onClick={()=>act(g=>{const next=upgrade(g,k);refresh(journal());say(next===g?tr("强化失败","Upgrade failed"):tr("强化成功","Upgraded"));return next})}>
          <span>{(zh?["鱼竿 · 加快收线","鱼线 · 稳定张力","鱼饵 · 增加稀有鱼权重"]:["Rod · Faster reel","Line · Steadier tension","Bait · Rare weight"])[i]} Lv.{book[k]}</span>
          {book[k]===3?"MAX":cost(book[k])+" G"}
        </button>)}
      </details>
    </>}
  </div>
}
