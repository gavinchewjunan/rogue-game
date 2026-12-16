import {useEffect,useRef,useState} from "react";
import {dockAction,type Game} from "../game/dungeon";
import {harborForecast} from "../game/home";
import {cast,colors,cost,hints,journal,land,species,tick,upgrade,type Cast} from "../game/fishing";

function Fish({id,known}:{id:number;known:boolean}){
  const color=known?colors[species[id]![4]]:"#43586b";
  return <svg width="44" height="30" viewBox="0 0 48 32" aria-hidden="true" fill={color}>
    <path d={id%2?"M2 4L14 15 2 28 6 16Z":"M1 8L14 16 1 24Z"}/>
    <path d="M16 11L21 2 32 10M21 21L23 29 33 21" opacity=".75"/>
    <ellipse cx="27" cy="16" rx="17" ry={7+id%5}/>
    {known&&<><path stroke="#13243c" opacity=".4" strokeWidth="3" d="M21 9l-3 11m10-11-3 14"/><circle cx="36" cy="14" r="2" fill="#0f1627"/></>}
  </svg>
}
export function Tide({game,act,paused}:{game:Game;act:(fn:(g:Game)=>Game)=>void;paused:()=>boolean}){
  const zh=game.lang==="zh",tr=(cn:string,en:string)=>zh?cn:en;
  const p=game.actors.find(a=>a.id===game.playerId)!;
  const [book,refresh]=useState(journal),[weather,forecast]=useState(()=>harborForecast());
  const current=useRef<Cast|null>(null),held=useRef(false);
  const [view,draw]=useState<Cast|null>(null),[notice,say]=useState("");
  const a=view,active=a&&["bite","wait","fight"].includes(a.phase);
  const [first,setFirst]=useState(false),[failed,setFailed]=useState(false);
  function start(){
    if(current.current||paused())return;
    act(g=>{
      const next=dockAction(g,0,2);
      if(next===g)return g;
      held.current=false;say("");setFirst(false);setFailed(false);
      current.current=cast(book,p.classId==="fatfish");
      draw({...current.current});return next;
    });
  }
  function pull(){
    if(paused())return;
    const s=current.current;
    if(!s){start();return}
    if(s.phase==="bite")s.phase="fight";
    held.current=s.phase==="fight";
  }
  useEffect(()=>{
    const release=()=>{held.current=false};
    function down(e:KeyboardEvent){
      if(e.code!=="Space"||paused())return;
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)pull();
    }
    const up=(e:KeyboardEvent)=>{if(e.code==="Space")release()};
    window.addEventListener("keydown",down,true);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",release);
    const clock=window.setInterval(()=>forecast(harborForecast()),1000);
    let last=performance.now();
    const timer=window.setInterval(()=>{
      const now=performance.now(),dt=Math.min(.08,(now-last)/1000);last=now;
      const s=current.current;
      if(!s)return;
      if(document.hidden||paused()){release();return}
      tick(s,dt,held.current);
      if(!["bite","wait","fight"].includes(s.phase)){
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
      draw({...s});
    },33);
    return ()=>{
      clearInterval(timer);clearInterval(clock);
      window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up);
      window.removeEventListener("blur",release);
    };
  },[book,zh,p.classId]);
  const phase=a?.phase,rare=a&&a.rank>0&&phase!=="wait",color=rare?colors[a.rank]:"#8ce6de";
  const ranks=zh?["普通","稀有","史诗","传奇","神话","隐藏"]:["Common","Rare","Epic","Legend","Mythic","Secret"];
  const result=a&&phase==="land"&&!failed;
  const pct=(n:number)=>Math.round(Math.max(0,Math.min(n,100)))+"%";
  return <div className="mt-3 space-y-3 text-xs text-sky-100">
    <div className="flex justify-between"><span>◈ {tr("潮汐水域","Tidal waters")} · {(zh?["清晨","白昼","黄昏","深夜"]:["Dawn","Day","Dusk","Night"])[weather.phase]} · {weather.rain?tr("雨","Rain"):tr("晴","Clear")}</span><span>{game.gold} G · {Math.floor(p.stamina)}/{p.maxStamina} {tr("体力","STA")}</span></div>
    <div className="relative h-24 overflow-hidden rounded-xl" style={{background:"linear-gradient(#29345a 46%,#4da1a5 47%,#103958 50%,#091527)",boxShadow:rare?"inset 0 0 24px "+color+"66":"none"}}>
      <div style={{position:"absolute",left:"15%",top:12,width:23,height:23,borderRadius:"50%",background:weather.phase===3?"#def4ff":"#ffcd87",boxShadow:"0 0 24px #fff5bb99"}}/>
      <div style={{position:"absolute",left:pct(72-(a?.progress??0)*.54),top:phase==="bite"?43:31,transition:"left .1s"}} className={phase==="bite"?"animate-bounce":""}>
        <div className="h-5 w-2 rounded-full border-b-8 border-white bg-red-400"/>
        {a&&phase!=="wait"&&active&&<div style={{transform:"translateX("+Math.round(a.force*.55)+"px)"}}><Fish id={a.id} known={false}/></div>}
      </div>
      {rare&&a&&<strong className="absolute right-3 top-2 motion-safe:animate-pulse" style={{color}}>✦ {ranks[a.rank]}</strong>}
      {result&&a&&<div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/65 text-sm" style={{color}}><Fish id={a.id} known/>{species[a.id]![zh?0:1]} · {a.weight} kg · {species[a.id]![3]} G</div>}
    </div>
    <div role="status" style={{color}}>
      {phase==="wait"?tr("等浮标下沉…","Watch the float…"):phase==="bite"?tr("咬钩了！立即扬竿！","Bite! Hook now!"):
       phase==="fight"&&a?(a.force>15?tr("冲刺！松开卸力","Surge! Release"):tr("按住收线，保持在绿区","Hold to reel in the green zone")):
       phase==="miss"?tr("错过咬钩","Missed bite"):phase==="snap"?tr("张力过高，断线了","Line snapped"):phase==="lost"?tr("鱼挣脱了","Fish escaped"):
       failed?"":result?(first?tr("首次发现 +10 G","First catch +10 G"):tr("捕获成功","Landed")):tr("按空格或点击抛竿，咬钩后再按住收线。","Space or tap to cast. Hold again on a bite.")} {notice}
    </div>
    {phase==="fight"&&a&&<>
      <p>{tr("张力","Tension")} {pct(a.tension)} · {tr("收线","Reeled")} {pct(a.progress)}</p>
      <div className="relative h-3 rounded" style={{background:"linear-gradient(90deg,#9c4851 22%,#327566 22% 40%,#6bdbac 40% 64%,#327566 64% 80%,#9c4851 80%)"}}>
        <div className="absolute -top-1 h-5 w-1 bg-white" style={{left:pct(a.tension)}}/>
      </div>
      <div className="h-1 rounded bg-black"><div className="h-full bg-sky-300" style={{width:pct(a.progress)}}/></div>
    </>}
    <button className="h-12 w-full touch-none select-none rounded-lg font-bold text-slate-950 disabled:opacity-60" style={{background:color}}
      disabled={!active&&p.stamina<2}
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pull()}}
      onLostPointerCapture={()=>held.current=false} onPointerUp={()=>held.current=false} onPointerCancel={()=>held.current=false}
      onContextMenu={e=>e.preventDefault()} onClick={e=>{if(e.detail===0)pull()}}>
      {phase==="wait"?tr("等待鱼讯","Waiting"):phase==="bite"?tr("扬竿！","Hook!"):phase==="fight"?tr("按住收线 · 松开卸力","Hold to reel · Release to ease"):tr("抛竿 · 2 体力","Cast · 2 STA")}
    </button>
    {!active&&<>
      <details><summary className="cursor-pointer py-2 text-amber-200">{tr("鱼类图鉴","Fish journal")} · {book.records.filter(r=>r.count).length}/{species.length}</summary>
        {species.map((fish,i)=>{
          const r=book.records[i]!,hint=hints[i<6?0:i-5]!;
          return <div key={i} className="flex items-center gap-2 border-b border-white/10 py-2">
            <Fish id={i} known={!!r.count}/><span style={{color:colors[fish[4]]}}>{r.count?fish[zh?0:1]:"???"} · {ranks[fish[4]]}</span>
            <span className="ml-auto text-right">{hint[zh?0:1]}{r.count>0&&<><br/>×{r.count} · {r.best} kg</>}</span>
          </div>
        })}
      </details>
      <details><summary className="cursor-pointer py-2 text-amber-200">{tr("渔具工坊","Tackle workshop")}</summary>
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
