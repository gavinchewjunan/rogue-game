import type { ClassId, Game } from "./dungeon";

const voices: Record<ClassId,[OscillatorType,number,number,number]> = {
  knight:["triangle",570,132,.12], archer:["sine",1000,245,.075],
  wizard:["sine",387,980,.17], assassin:["sawtooth",720,115,.055],
  cleric:["sine",880,660,.23], berserker:["triangle",165,43,.15],
  hajimi:["sine",1046,523,.15],
  fatfish:["square",352,228,.09],
};
let nextSound = 0;
export function playImpact(audio:AudioContext|null, prev:Game, game:Game) {
  if (!audio || audio.state !== "running" || game.zone !== "dungeon") return;
  const now = audio.currentTime;
  const tone = (wave:OscillatorType, start:number, end:number, duration:number, level:number) => {
    const o=audio.createOscillator(), gain=audio.createGain();
    o.type=wave;
    o.frequency.setValueAtTime(start,now);
    o.frequency.exponentialRampToValueAtTime(end,now+duration);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.linearRampToValueAtTime(level,now+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    o.connect(gain).connect(audio.destination);
    o.start(now); o.stop(now+duration+.01);
  };
  const duel=game.duel, last=prev.duel;
  if(duel){
    if(duel.deflect&&!last?.deflect){tone("sine",1480,1650,.39,.13);tone("triangle",610,220,.22,.08)}
    if(duel.blocked&&!last?.blocked)tone("triangle",390,70,.17,.1);
    if(duel.hold===1&&last?.hold!==1)tone("sine",495,990,.21,.052);
    if((last?.age??0)<1.24&&duel.age>=1.24){
      tone("triangle",116,32,1.12,.17);
      tone("sine",220,55,1.5,.09);
    }
    if(duel.action&&!last?.action)tone("sine",155,364,.29,.055);
    if(duel.burst>(last?.burst??0)){
      tone("triangle",144,34,.49,.18);
      tone("sine",66,39,.54,.14);
    }
    if(duel.roll&&!last?.roll)tone("triangle",285,56,.225,.057);
    if(duel.swing&&!last?.swing)tone("triangle",390,72,duel.heavy?.41:.21,.055);
    if(duel.finish&&!last?.finish){
      tone("sine",440,440,1.58,.055);tone("sine",660,660,1.83,.036);
    }
  }
  if(!game.fork&&!game.rest&&!game.draft){
    for(const n of [5,3])if((prev.chain??0)<n&&(game.chain??0)>=n){
      tone("sine",440,n===5?1320:880,.16,.035);break;
    }
    if((prev.charge??0)<100&&(game.charge??0)>=100)tone("sine",660,1320,.23,.042);
    if((prev.awake??0)>1.5&&game.awake&&game.awake<=1.5&&!game.spent)tone("sine",880,440,.19,.045);
  }
  const fresh = game.impacts?.filter(f => !prev.impacts?.includes(f));
  if (!fresh?.length) return;
  const f = fresh.find(e=>e.cue) ?? fresh.find(e=>e.style==="dodge") ?? fresh.find(e=>e.style==="hurt")
    ?? fresh.find(e=>e.heavy || e.style==="crit") ?? fresh[0];
  if (!f || now < nextSound && !f.cue && f.style==="hit" && !f.heavy) return;
  nextSound = now + .048;
  const id = game.actors.find(a=>a.id===game.playerId)?.classId ?? "knight";
  if (f.style==="dodge") return tone("sine",440,1760,.26,.055);
  if (f.style==="hurt") return tone("triangle",190,42,.17,.085);
  if(f.cue==="break"||f.cue==="execute"){
    tone("triangle",220,32,.32,.09);
    tone("sine",1320,160,.21,.05);
  }else if(f.cue==="counter")tone("sine",990,1980,.14,.045);
  const [wave,start,end,duration]=voices[id];
  tone(wave,start,end,duration,wave==="square"||wave==="sawtooth" ? .022 : .055);
  if (f.heavy) tone("triangle",132,38,.19,.09);
  if (f.style==="crit" || id==="fatfish") tone("sine",id==="fatfish"?731:1320,645,.17,.032);
}
