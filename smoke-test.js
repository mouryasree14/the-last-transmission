// Plays a full 3-player game over real sockets. Run: npm test
const {srv}=require("./server"),{io}=require("socket.io-client");
const fail=m=>{console.error("FAIL:",m);process.exit(1)};
srv.listen(0,()=>{const url="http://localhost:"+srv.address().port;const st=[{},{},{}],cl=[0,1,2].map(()=>io(url,{forceNew:true}));
 let code,toks=[],lastPhase=[],leaked=false,rejoined=false,result=null,votes=0;
 cl.forEach((c,i)=>c.on("state",s=>{st[i]=s;
  if(s.players.some(p=>"role"in p))leaked=true;
  if(s.phase!=="result"&&s.phase!=="brief"&&s.phase!=="lobby"&&JSON.stringify(s).includes('"correct"')&&s.phase==="q")leaked=true;
  if(s.phase==="lobby"&&s.players.length===3&&i===0&&!st.started&&s.players.every(p=>p.id===s.hostId||p.ready)){st.started=1;c.emit("start")}
  if(s.phase!==lastPhase[i]){lastPhase[i]=s.phase;
   if(s.phase==="q"){if(i===1&&!rejoined&&s.q.idx===2){rejoined=true;c.disconnect();setTimeout(()=>c.connect(),300);c.once("connect",()=>c.emit("rejoin",{code,tok:toks[1]}))}else c.emit("answer",s.q.idx%4)}
   if(s.phase==="clues"&&i===0)setTimeout(()=>c.emit("skip"),200);
   if(s.phase==="vote"){const o=s.players.find(p=>p.id!==s.me.id);c.emit("vote",o.id)}
   if(s.phase==="result"&&!result){result=s.result;done()}}
  if(s.phase==="q"&&i===1&&rejoined&&s.me.ans==null&&lastPhase[1]==="q"&&s.q.idx===2)c.emit("answer",0)}));
 cl[0].emit("create","Host",r=>{code=r.code;toks[0]=r.tok;[1,2].forEach(i=>cl[i].emit("join",code,"P"+i,r2=>{if(!r2.ok)fail(r2.err);toks[i]=r2.tok;cl[i].emit("ready")}))});
 function done(){const sabs=result.rows.filter(r=>r.role==="sab").length;
  if(sabs!==1)fail("expected 1 saboteur");if(leaked)fail("role/answer leaked");if(!rejoined)fail("no rejoin test");
  if(result.rows.some(r=>r.total<=0))fail("scoring");
  console.log("PASS: full 3-player game, 1 saboteur, no leaks, rejoin ok, scores",result.rows.map(r=>r.name+":"+r.total).join(" "));process.exit(0)}
 setTimeout(()=>fail("timeout"),120000)});
