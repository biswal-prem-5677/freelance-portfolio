(function(){
var $=function(i){return document.getElementById(i)};
/* footer leaves react to touch */
var ft=document.querySelector('footer'),pl=ft&&ft.querySelector('.pile');
if(pl){var lv=[].slice.call(pl.children);lv.forEach(function(i){i.style.transition='translate .6s cubic-bezier(.2,.9,.2,1),rotate .6s cubic-bezier(.2,.9,.2,1)'});
function push(x,y){lv.forEach(function(i){var b=i.getBoundingClientRect(),dx=b.left+b.width/2-x,dy=b.top+b.height/2-y,d=Math.hypot(dx,dy)||1;if(d<120){var f=(120-d)/120;i.style.translate=(dx/d*f*50)+'px '+(dy/d*f*26-f*18)+'px';i.style.rotate=(dx>0?1:-1)*f*70+'deg'}else{i.style.translate='';i.style.rotate=''}})}
['pointermove','pointerdown'].forEach(function(n){ft.addEventListener(n,function(e){push(e.clientX,e.clientY)},{passive:true})});ft.addEventListener('pointerleave',function(){push(-999,-999)})}
/* booking calendar */
var cal=$('cal');if(!cal)return;
var IST=19800000,now=Date.now(),t0=new Date(now+IST),ty=t0.getUTCFullYear(),tm=t0.getUTCMonth(),td=t0.getUTCDate(),vy=ty,vm=tm,sel={d:null,t:null,c:'USD'},tz='UTC';
try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch(e){}if(tz==='Asia/Calcutta')tz='Asia/Kolkata';
var bt=$('bkt'),bs=$('bks'),go=$('bkgo'),cu=document.querySelector('.cur'),zs=$('bkz');
[tz,'Asia/Kolkata','America/Los_Angeles','America/Chicago','America/New_York','Europe/London','Europe/Berlin','Asia/Dubai','Asia/Singapore','Asia/Tokyo','Australia/Sydney'].filter(function(z,i,a){return a.indexOf(z)===i}).forEach(function(z){var o=document.createElement('option');o.value=z;o.textContent=z.replace(/_/g,' ')+(z===tz?' (your device)':'');zs.appendChild(o)});
zs.onchange=function(){tz=zs.value;sel.t=null;times()};
['USD','EUR','GBP','AUD','CAD','AED','SGD','INR'].forEach(function(c){var b=document.createElement('button');b.type='button';b.className='s';b.textContent=c;b.setAttribute('aria-pressed',c==='USD');b.onclick=function(){sel.c=c;pr(cu,b);sum()};cu.appendChild(b)});
function pr(g,b){g.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)})}
function sum(){bs.textContent=sel.t?sel.t.l+' · '+sel.c:'Pick a day and a time · quote in '+sel.c;go.dataset.service='Call: '+(sel.t?sel.t.l:'time to be agreed')+' · Currency: '+sel.c}
function hoursFor(d){var hs=[],h;if(d.getUTCDay()===0)for(h=6;h<=22;h++)hs.push(h);else hs=[6,7,8,19,20,21,22];return hs}
function hasSlot(d){return hoursFor(d).some(function(h){return d.getTime()+h*36e5-IST>=now+36e5})}
function times(){bt.innerHTML='';if(!sel.d){sum();return}var hs=hoursFor(sel.d),n=0;
hs.forEach(function(h){var ms=sel.d.getTime()+h*36e5-IST;if(ms<now+36e5)return;n++;var b=document.createElement('button'),lt=new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:tz}),ld=new Date(ms).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:tz}),ist=(h%12||12)+':00 '+(h<12?'AM':'PM')+' IST';b.type='button';b.className='s';b.setAttribute('aria-pressed','false');b.innerHTML='<b>'+lt+'</b><small>'+ld+' · '+ist+'</small>';b.onclick=function(){sel.t={l:ld+', '+lt+' ('+tz.replace(/_/g,' ')+') = '+ist};pr(bt,b);sum()};bt.appendChild(b)});
if(!n)bt.innerHTML='<small style="color:var(--muted)">No slots left on this day. Pick another date.</small>';sum()}
function draw(){cal.innerHTML='';$('calm').textContent=new Date(Date.UTC(vy,vm,1)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(function(w,i){var e=document.createElement('span');e.className='cw'+(i?'':' sun');e.textContent=w;cal.appendChild(e)});
var f=new Date(Date.UTC(vy,vm,1)).getUTCDay(),n=new Date(Date.UTC(vy,vm+1,0)).getUTCDate(),i;for(i=0;i<f;i++)cal.appendChild(document.createElement('i'));
for(i=1;i<=n;i++)(function(d){var dt=new Date(Date.UTC(vy,vm,d)),b=document.createElement('button');b.type='button';b.textContent=d;b.className='cd'+(dt.getUTCDay()===0?' sun':'')+(vy===ty&&vm===tm&&d===td?' today':'');b.disabled=dt.getTime()<Date.UTC(ty,tm,td);b.setAttribute('aria-pressed',!!(sel.d&&sel.d.getTime()===dt.getTime()));b.onclick=function(){sel.d=dt;sel.t=null;draw();times()};cal.appendChild(b)})(i);
$('calp').disabled=vy===ty&&vm===tm;$('caln').disabled=(vy*12+vm)-(ty*12+tm)>=5}
$('calp').onclick=function(){vm--;if(vm<0){vm=11;vy--}draw()};$('caln').onclick=function(){vm++;if(vm>11){vm=0;vy++}draw()};
sel.d=new Date(Date.UTC(ty,tm,td));
/* Late in the evening IST nothing is left today, so open on the next day that has a slot (and show that month). */
(function(){var g=0;while(g<4&&!hasSlot(sel.d)){sel.d=new Date(sel.d.getTime()+864e5);g++}vy=sel.d.getUTCFullYear();vm=sel.d.getUTCMonth()})();
draw();times();
})();