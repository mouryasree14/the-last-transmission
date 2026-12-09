const http=require("http"),fs=require("fs"),path=require("path"),{Server}=require("socket.io");
const PUB=path.join(__dirname,"public"),QS=JSON.parse(fs.readFileSync(path.join(PUB,"questions.json"),"utf8"));
const MIME={".html":"text/html",".gif":"image/gif",".json":"application/json",".js":"text/javascript"};
const srv=http.createServer((req,res)=>{let u=decodeURIComponent(req.url.split("?")[0]);if(u==="/")u="/index.html";
 const f=path.join(PUB,path.normalize(u));if(!f.startsWith(PUB)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end("Not found")}res.writeHead(200,{"Content-Type":MIME[path.extname(f)]||"application/octet-stream"});res.end(d)})});
const io=new Server(srv);
const MAX_PLAYERS=5,MIN_PLAYERS=2;
const PTS={easy:50,medium:100,hard:150},ROOMS=["Bridge","Hangar","Lab","Mess Hall","Engine Bay","Medbay","Cargo Bay","Airlock","Observatory","Quarters"];
const rooms={},rnd=n=>Math.random()*n|0,id6=()=>Math.random().toString(36).slice(2,10);
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const newCode=()=>{let c;do{c=Array.from({length:6},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[rnd(32)]).join("")}while(rooms[c]);return c};
function pickQs(){const pool=shuf(QS),out=[];while(out.length<5&&pool.length){let k=pool.findIndex(x=>!out.length||x.category!==out[out.length-1].category);if(k<0)k=0;out.push(pool.splice(k,1)[0])}return out}
function view(r,p){const ph=r.phase,v={code:r.code,phase:ph,hostId:r.host,isHost:r.host===p.id,ms:Math.max(0,r.end-Date.now()),
 players:r.players.map(x=>({id:x.id,name:x.name,conn:x.conn,ready:x.ready,kp:x.kp,answered:x.ans!=null,voted:x.vote!=null})),
 me:{id:p.id,role:p.role,room:p.room,ans:p.ans?p.ans.i:null,vote:p.vote||null,mates:p.role==="sab"?r.players.filter(x=>x.role==="sab"&&x!==p).map(x=>x.name):[]}};
 if(ph==="q"||ph==="reveal")v.q={text:r.cur.q.text,opts:r.cur.opts,diff:r.cur.q.difficulty,idx:r.qi+1,total:r.qs.length};
 if(ph==="reveal")v.rv={correct:r.cur.ci,expl:r.cur.q.explanation,delta:p.delta||0};
 if(ph==="clues"||ph==="vote")v.clues=r.players.map((x,i)=>({name:x.name,room:x.room,log:x.shown?(x.role==="sab"?`${x.room} log: no badge scans between 03:00 and 03:30.`:`${x.room} log: ${x.name}'s badge scanned at 03:0${i%10}.`):null}));
 if(ph==="result")v.result=r.result;return v}
const push=r=>r.players.forEach(p=>p.conn&&io.to(p.sid).emit("state",view(r,p)));
function phase(r,ph,ms,next){clearTimeout(r.t);r.phase=ph;r.end=Date.now()+ms;r.last=Date.now();if(next)r.t=setTimeout(()=>next(r),ms);push(r)}
function startGame(r){r.players=r.players.filter(p=>p.conn);const n=r.players.length,rm=shuf(ROOMS);r.gid=id6();
 r.players.forEach((p,i)=>{Object.assign(p,{role:"crew",kp:0,ip:0,cp:0,right:0,vote:null,ans:null,delta:0,shown:false,room:rm[i]})});
 shuf(r.players).slice(0,1).forEach(p=>p.role="sab");r.qs=pickQs();r.qi=-1;r.result=null;phase(r,"brief",7000,nextQ)}
function nextQ(r){r.qi++;if(r.qi>=r.qs.length)return toClues(r);const q=r.qs[r.qi],opts=shuf(q.options);
 r.cur={q,opts,ci:opts.indexOf(q.options[q.answer])};r.players.forEach(p=>{p.ans=null;p.delta=0});phase(r,"q",(q.time||15)*1000,reveal)}
function reveal(r){if(r.phase!=="q")return;let best=null;
 r.players.forEach(p=>{p.delta=0;if(p.ans&&p.ans.i===r.cur.ci){p.delta=PTS[r.cur.q.difficulty];p.right++;if(!best||p.ans.t<best.ans.t)best=p}else if(p.ans){p.delta=-25}});
 if(best)best.delta+=50;r.players.forEach(p=>p.kp=Math.max(0,p.kp+p.delta));phase(r,"reveal",4500,nextQ)}
function toClues(r){r.players.forEach(p=>{if(p.right===r.qs.length)p.kp+=100;p.shown=p.right*2>=r.qs.length;p.ans=null});phase(r,"clues",60000,toVote)}
function toVote(r){if(r.phase!=="clues")return;phase(r,"vote",30000,finish)}
function finish(r){if(r.phase!=="vote")return;const tally={};r.players.forEach(p=>{if(p.vote)tally[p.vote]=(tally[p.vote]||0)+1});
 const max=Math.max(0,...Object.values(tally)),top=Object.keys(tally).filter(k=>tally[k]===max&&max>0);
 const out=top.length===1?r.players.find(p=>p.id===top[0]):null,crewWin=!!out&&out.role==="sab",found=r.players.some(p=>p.role==="sab"&&p.shown);
 r.players.forEach(p=>{p.cp+=150;const v=r.players.find(x=>x.id===p.vote);
  if(p.role==="crew"){if(crewWin)p.cp+=300;if(v&&v.role==="sab")p.ip+=250;if(found)p.ip+=100}else if(!crewWin)p.cp+=300});
 r.result={gid:r.gid,crewWin,out:out?out.name:null,rows:r.players.map(p=>({id:p.id,name:p.name,role:p.role,kp:p.kp,ip:p.ip,cp:p.cp,votes:tally[p.id]||0,total:p.kp+p.ip+p.cp})).sort((a,b)=>b.total-a.total)};
 phase(r,"result",0,null)}
function migrate(r){const h=r.players.find(p=>p.id===r.host);if(!h||!h.conn){const n=r.players.find(p=>p.conn);if(n)r.host=n.id}}
function drop(r,p){r.players=r.players.filter(x=>x!==p);if(!r.players.length){clearTimeout(r.t);delete rooms[r.code]}else{migrate(r);push(r)}}
io.on("connection",s=>{let r=null,p=null;
 const bind=(rr,pp)=>{r=rr;p=pp;p.sid=s.id;p.conn=true;rr.last=Date.now();s.join(rr.code)};
 const add=(rr,name)=>({id:"p"+(++rr.n),tok:id6()+id6(),name:String(name||"").trim().slice(0,16),conn:true,ready:false,kp:0,ip:0,cp:0,right:0,ans:null,vote:null});
 s.on("create",(name,cb)=>{if(!String(name||"").trim())return cb({ok:false,err:"Enter your name before creating a room."});const rr={code:newCode(),host:null,players:[],phase:"lobby",end:0,last:Date.now(),n:0};rooms[rr.code]=rr;const pp=add(rr,name);rr.players.push(pp);rr.host=pp.id;bind(rr,pp);push(rr);cb({ok:true,code:rr.code,tok:pp.tok})});
 s.on("join",(c,name,cb)=>{if(!String(name||"").trim())return cb({ok:false,err:"Enter your name before joining a room."});const rr=rooms[String(c).toUpperCase()];if(!rr)return cb({ok:false,err:"Room not found"});if(rr.phase!=="lobby")return cb({ok:false,err:"Game already started"});if(rr.players.length>=MAX_PLAYERS)return cb({ok:false,err:"This room is full. Maximum 5 players."});
  const pp=add(rr,name);rr.players.push(pp);bind(rr,pp);push(rr);cb({ok:true,code:rr.code,tok:pp.tok})});
 s.on("rejoin",({code:c,tok}={},cb)=>{const rr=rooms[c],pp=rr&&rr.players.find(x=>x.tok===tok);if(!pp){s.emit("gone");return cb&&cb({ok:false})}bind(rr,pp);migrate(rr);push(rr);cb&&cb({ok:true})});
 s.on("ready",()=>{if(r&&r.phase==="lobby"&&p.id!==r.host){p.ready=!p.ready;push(r)}});
 s.on("start",()=>{if(!r||r.phase!=="lobby"||r.host!==p.id)return;const act=r.players.filter(x=>x.conn);if(act.length>=MIN_PLAYERS&&act.length<=MAX_PLAYERS&&act.every(x=>x.id===r.host||x.ready))startGame(r)});
 s.on("answer",i=>{if(!r||r.phase!=="q"||p.ans!=null||!Number.isInteger(i)||i<0||i>3)return;p.ans={i,t:Date.now()};r.players.filter(x=>x.conn).every(x=>x.ans)?reveal(r):push(r)});
 s.on("vote",id=>{if(!r||r.phase!=="vote"||p.vote||id===p.id||!r.players.some(x=>x.id===id))return;p.vote=id;r.players.filter(x=>x.conn).every(x=>x.vote)?finish(r):push(r)});
 s.on("skip",()=>{if(r&&r.host===p.id)toVote(r)});
 s.on("again",()=>{if(!r||r.phase!=="result"||r.host!==p.id)return;r.players=r.players.filter(x=>x.conn);r.players.forEach(x=>{x.ready=false;x.role=null});phase(r,"lobby",0,null)});
 s.on("leave",()=>{if(!r)return;const rr=r;s.leave(rr.code);r=null;s.emit("gone");drop(rr,p);p=null});
 s.on("disconnect",()=>{if(!r||!p)return;p.conn=false;r.last=Date.now();migrate(r);push(r)});
});
setInterval(()=>{for(const c in rooms){const r=rooms[c];if(!r.players.some(p=>p.conn)&&Date.now()-r.last>10*60*1000){clearTimeout(r.t);delete rooms[c]}}},60000);
const PORT=process.env.PORT||3000;
if(require.main===module)srv.listen(PORT,()=>console.log("The Last Transmission running at http://localhost:"+PORT));
module.exports={srv};
