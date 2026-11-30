(()=>{
 'use strict';
 const $=id=>document.getElementById(id),M=DroneSoloModel,STORE='drone-solo-v1',SETTINGS='drone-solo-settings-v1';
 const levels=['easy','normal','challenging','expert'];
 const levelDescriptions={easy:'Ei lentokieltoalueita eikä tunneleita.',normal:'Neljä lentokieltoaluetta.',challenging:'Neljä lentokieltoaluetta ja vaativampia viestejä.',expert:'Neljä lentokieltoaluetta ja yksi tunneli.'};
 const coord=id=>String.fromCharCode(65+id%12)+(Math.floor(id/12)+1);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const portalArt='<g fill="none" stroke="#7546a0" stroke-width="2.5"><ellipse rx="10" ry="15"/><ellipse rx="6" ry="10"/></g><path fill="#7546a0" d="M12 7L20 0 12-7V-2H6V2H12ZM-12-7L-20 0-12 7V2H-6V-2H-12Z"/>';
 const droneArt=LandmarkIcons.drones.find(d=>d.key==='punainen_drooni').art;
 const droneIcon=`<svg viewBox="-52 -52 104 104" aria-hidden="true">${droneArt}</svg>`;
 let reports=[],state=null,filter='easy',worker=null,generationToken=0,generationTimeout=null,asking=false,focusCell=0;
 let settings={patterns:true};
 try{settings.patterns=JSON.parse(localStorage.getItem(SETTINGS))?.patterns!==false;}catch{}
 function fitViewport(){document.documentElement.style.setProperty('--visible-height',`${Math.floor(Math.min(innerHeight,window.visualViewport?.height||innerHeight))}px`);}
 addEventListener('resize',fitViewport);window.visualViewport?.addEventListener('resize',fitViewport);fitViewport();
 const task=()=>state.card.tasks[state.index],search=()=>state.searches[state.index];
 const label=card=>card.reportId?`R${card.reportId}`:'Arvottu raportti';
 const kind=t=>t.kind==='disappearance'?'Karttavirhe':t.kind==='skull'?'Häiriösignaali':'Sijaintiviestit';
 function save(){try{localStorage.setItem(STORE,JSON.stringify(state));}catch{}}
 function saveSettings(){try{localStorage.setItem(SETTINGS,JSON.stringify(settings));}catch{}}
 function updateURL(){
  const url=new URL(location.href);url.search='';
  if(state.card.reportId)url.searchParams.set('raportti',state.card.reportId);
  else{url.searchParams.set('siemen',state.card.seed);url.searchParams.set('taso',state.card.level);}
  history.replaceState(null,'',url);
 }
 function activate(el,callback){el.addEventListener('click',event=>{event.stopPropagation();callback(event);});el.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();event.stopPropagation();callback(event);}});}
 function polygon(x,y,r=32){return Array.from({length:6},(_,i)=>{const a=(-90+i*60)*Math.PI/180;return `${x+r*Math.cos(a)},${y+r*Math.sin(a)}`;}).join(' ');}
 function drawMap(){
  const card=state.card,s=search(),t=task(),blocks=new Set(card.blocks),portals=card.portals||[],overlays=[];
  const target=s.phase==='ended'?t.target:s.selected;
  const available=Game.cells.filter(c=>!blocks.has(c.id)&&!portals.includes(c.id));
  if(!available.some(c=>c.id===focusCell))focusCell=available[0].id;
  const cells=Game.cells.map(c=>{
   const x=12+Math.sqrt(3)*32/2+c.c*Math.sqrt(3)*32+(c.r%2)*Math.sqrt(3)*16,y=44+c.r*48;
   const points=polygon(x,y),m=card.landmarks.find(m=>m.id===c.id),blocked=blocks.has(c.id),portal=portals.includes(c.id);
   const labelText=`${coord(c.id)}, ${Game.terrains[card.terrain[c.id]]}${m?', '+Game.markerName(m.s,m.color):''}${blocked?', lentokieltoalue':portal?', tunnelin suuaukko':''}`;
   const interactive=!blocked&&!portal;
   if(c.id===target){
    overlays.push(`<polygon class="highlight ${s.outcome==='solved'?'found':''} ${s.feedback&&s.phase==='running'?'rejected':''}" points="${points}"/><g class="drone-on-map" transform="translate(${x},${y-2}) scale(.47)">${droneArt}</g>`);
   }
   if(c.id===s.marker)overlays.push(`<circle class="marker-highlight" cx="${x}" cy="${y-2}" r="24"/>`);
   return `<g class="${interactive?'cell-button':''}" data-cell="${c.id}" ${interactive?`role="button" tabindex="${c.id===focusCell?0:-1}" aria-label="${esc(labelText)}"`:`role="img" aria-label="${esc(labelText)}" aria-disabled="true"`}>
    <polygon class="cell-shape" points="${points}" fill="${blocked?'#fff':Game.colors[card.terrain[c.id]]}"/>
    ${TerrainArt.svg(card.terrain[c.id],x,y,1.65)}
    ${m?`<g class="map-marker ${c.id===s.marker?'muted':''}" data-marker="${m.id}" transform="translate(${x},${y-2})"><circle class="map-marker-bg" r="23"/>${Game.markerShape(m.s,m.color)}</g>`:''}
    ${blocked?`<g class="map-block" transform="translate(${x-21},${y-10})"><rect width="42" height="21" rx="3" fill="url(#no-fly)" stroke="#203f38" stroke-width="1.2"/></g>`:''}
    ${portal?`<g class="map-portal" transform="translate(${x},${y-2})"><circle r="23" fill="white" fill-opacity=".94"/>${portalArt}</g>`:''}
    <text class="cell-label" x="${x}" y="${y+25}" text-anchor="middle" font-size="11" font-weight="650" fill="${!blocked&&card.terrain[c.id]===0?'#fff':'#172e27'}">${coord(c.id)}</text></g>`;
  }).join('');
  $('board').innerHTML='<defs><pattern id="no-fly" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="13" height="13" fill="#ed9d31"/><rect width="6" height="13" fill="#203f38"/></pattern></defs>'+cells+`<g class="cell-overlay" aria-hidden="true">${overlays.join('')}</g>`;
  $('board').classList.toggle('patterns-off',!settings.patterns);
  $('board').querySelectorAll('.cell-button').forEach(el=>{
   activate(el,event=>{const id=Number(el.dataset.cell);focusCell=id;selectCell(id);if(event.type==='keydown')$('board').querySelector(`[data-cell="${id}"]`)?.focus();});
   el.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();const current=Game.cells[Number(el.dataset.cell)];
    const choices=available.filter(c=>event.key==='ArrowLeft'?c.r===current.r&&c.c<current.c:event.key==='ArrowRight'?c.r===current.r&&c.c>current.c:event.key==='ArrowUp'?c.r<current.r:c.r>current.r);
    choices.sort((a,b)=>Game.distances[current.id][a.id]-Game.distances[current.id][b.id]||Math.abs(current.c-a.c)-Math.abs(current.c-b.c));
    if(choices[0]){el.setAttribute('tabindex','-1');focusCell=choices[0].id;const next=$('board').querySelector(`[data-cell="${focusCell}"]`);next.setAttribute('tabindex','0');next.focus();}
   });
  });
 }
 function drawMessages(){
  const s=search(),t=task();
  if(s.phase==='ready'){
   $('messages').innerHTML=`<div class="start-placeholder">${droneIcon}<p>Drooni on kadonnut maastoon.</p><p>Aloita etsintä nähdäksesi sen lähettämät viestit.</p></div>`;return;
  }
  $('messages').innerHTML=t.clueIds.map(n=>{
   const c=CardData.catalog[n-1],clickable=t.kind==='skull'&&s.phase==='running',tag=clickable?'button':'article';
   let messageText=c.rule.kind==='neighbor'&&c.rule.op==='eq'&&c.rule.n===0?`Droonin vieressä ei ole ${['vesi','metsä','niitty','kallio'][c.rule.t]}ruutua.`:c.text;
   if(c.rule.kind==='distance'&&c.rule.ref.kind==='terrain'){
    const r=c.rule,terrain=['vesi','metsä','niitty','kallio'][r.ref.t];
    const amount=['nolla','yksi','kaksi','kolme','neljä','viisi','kuusi','seitsemän','kahdeksan','yhdeksän','kymmenen'][r.n]??r.n;
    messageText=`Lähimpään ${terrain}ruutuun on droonista ${{le:'enintään',gt:'yli',eq:'tasan'}[r.op]} ${amount} ${r.n===1?'askel':'askelta'}.`;
   }
   return `<${tag} class="message" data-clue="${n}" ${clickable?`type="button" aria-pressed="${s.wrongClue===n}" aria-label="Merkitse viesti ${n} vääräksi"`:s.wrongClue===n?'aria-label="Väärä viesti"':''}><span class="message-number">VIESTI ${String(n).padStart(2,'0')}</span><div class="formula">${c.html}</div><p>${esc(messageText)}</p></${tag}>`;
  }).join('');
  if(t.kind==='skull'&&s.phase==='running')$('messages').querySelectorAll('[data-clue]').forEach(el=>el.onclick=()=>{
   s.wrongClue=s.wrongClue===Number(el.dataset.clue)?null:Number(el.dataset.clue);s.feedback='';save();render();
  });
 }
 function render(){
  const s=search(),t=task(),card=state.card,done=state.searches.filter(s=>s.outcome).length;
  $('game').hidden=false;$('startup').hidden=true;
  $('report-name').textContent=label(card);
  $('report-score').textContent=String(Math.round(card.score));
  $('report-score').setAttribute('aria-label',`Koko raportin vaikeus ${Math.round(card.score)}`);
  $('searches').innerHTML=card.tasks.map((t,i)=>`<button type="button" data-search="${i}" class="${state.searches[i].outcome==='solved'?'done':state.searches[i].outcome==='revealed'?'revealed':''}" aria-label="Drooni ${i+1}${t.kind?' · '+kind(t):''}" ${i===state.index?'aria-current="step"':''}>${i===4?'×':i===5?'~':i+1}</button>`).join('');
  $('searches').querySelectorAll('[data-search]').forEach(el=>el.onclick=()=>{state.index=Number(el.dataset.search);save();render();$('messages').scrollTop=0;});
  $('search-title').textContent=`Drooni ${state.index+1} / 6`;$('search-kind').textContent=t.kind?kind(t):'';
  $('search-kind').hidden=!t.kind;document.querySelector('.search-context').hidden=!t.kind;
  $('search-score').textContent=String(Math.round(t.difficulty.score));
  $('search-score').setAttribute('aria-label',`Valitun etsinnän vaikeus ${Math.round(t.difficulty.score)}`);
  document.querySelector('.search-panel').dataset.phase=s.phase;
  $('instruction').textContent=t.kind==='disappearance'?'Valitse sivuutettava karttamerkki ja droonin ruutu.':t.kind==='skull'?'Merkitse yksi viesti vääräksi ja valitse droonin ruutu.':'Kaikki viestit ovat tosia. Valitse droonin ruutu.';
  $('selection-mode').hidden=t.kind!=='disappearance'||s.phase!=='running';
  $('mode-drone').setAttribute('aria-pressed',String(s.mode==='drone'));$('mode-marker').setAttribute('aria-pressed',String(s.mode==='marker'));
  $('start').hidden=s.phase!=='ready';$('check').hidden=s.phase!=='running';$('next').hidden=s.phase!=='ended';$('reveal').hidden=s.phase!=='running';
  $('check').disabled=s.selected===null||(t.kind==='disappearance'&&s.marker===null)||(t.kind==='skull'&&s.wrongClue===null);
  $('next').textContent=done===6?'Valitse seuraava raportti →':'Seuraava drooni →';
  let feedback=s.feedback;
  if(s.phase==='ended')feedback=`${s.outcome==='solved'?'Drooni löytyi!':'Ratkaisu paljastettu.'} Drooni: ${coord(t.target)}.${t.kind==='disappearance'?` Sivuutettava karttamerkki: ${coord(t.removedMarkerId)}.`:t.kind==='skull'?` Väärä viesti: ${t.wrongClueId}.`:''}`;
  $('feedback').textContent=feedback;$('feedback').className=s.phase==='ended'?(s.outcome==='solved'?'success':''):s.feedback?'error':'';
  const choices=[];if(s.selected!==null)choices.push(`Drooni ${coord(s.selected)}`);if(s.marker!==null)choices.push(`× ${coord(s.marker)}`);if(s.wrongClue!==null)choices.push(`Väärä viesti ${s.wrongClue}`);
  $('selection-summary').textContent=choices.join(' · ');
  $('answer-details').hidden=s.phase!=='running'||!s.feedback;
  drawMessages();drawMap();
 }
 function selectCell(id){
  const s=search(),t=task();if(s.phase!=='running')return;
  if(s.selected===id){
   s.selected=null;s.mode='drone';
  }else if(t.kind==='disappearance'&&s.marker===id){
   s.marker=null;s.mode='marker';
  }else if(t.kind==='disappearance'&&s.mode==='marker'){
   if(!M.removable(state.card,id)){s.feedback='Valitse karttamerkki, jolla on samanlainen pari kartalla.';render();return;}
   if(id===s.selected){s.feedback='Drooni ja sivuutettava karttamerkki tarvitsevat eri ruudut.';render();return;}
   s.marker=s.marker===id?null:id;if(s.marker!==null)s.mode='drone';
  }else{
   if(!M.validTarget(state.card,id,s.marker)){s.feedback='Drooni ei saa olla tässä ruudussa.';render();return;}
   s.selected=id;if(t.kind==='disappearance'&&s.marker===null)s.mode='marker';
  }
  s.feedback='';save();render();
 }
 function finish(outcome){
  const s=search(),t=task();s.selected=t.target;s.marker=t.kind==='disappearance'?t.removedMarkerId:null;s.wrongClue=t.kind==='skull'?t.wrongClueId:null;s.phase='ended';s.outcome=outcome;s.feedback='';save();render();
 }
 async function ask(title,message,yes='Jatka'){
  if(asking)return false;asking=true;$('confirm-title').textContent=title;$('confirm-message').textContent=message;$('confirm-yes').textContent=yes;
  const dialog=$('confirm');dialog.returnValue='';dialog.showModal();
  return new Promise(resolve=>dialog.addEventListener('close',()=>{asking=false;resolve(dialog.returnValue==='yes');},{once:true}));
 }
 function hasProgress(){return state?.searches.some(s=>s.phase!=='ready')&&!state.searches.every(s=>s.outcome);}
 async function replaceAllowed(){return !hasProgress()||await ask('Vaihdetaan raporttia?','Nykyisen raportin keskeneräiset etsinnät ja merkinnät korvataan.','Vaihda raportti');}
 function installReport(card){state=M.create(card);filter=card.level;save();updateURL();render();$('messages').scrollTop=0;}
 function renderLibrary(){
  $('levels').innerHTML=levels.map(level=>`<button data-level="${level}" style="--level:${CardLevels.rules[level].color}" aria-pressed="${filter===level}">${CardLevels.rules[level].label}</button>`).join('');
  $('levels').querySelectorAll('[data-level]').forEach(el=>el.onclick=()=>{filter=el.dataset.level;renderLibrary();});
  $('level-description').textContent=levelDescriptions[filter];
  $('report-list').innerHTML=reports.filter(r=>r.level===filter).map(r=>`<button class="report-choice" data-report="${r.reportNumber}" style="--level:${CardLevels.rules[filter].color}" aria-current="${state?.card.reportNumber===r.reportNumber}"><strong>R${r.reportId}</strong><span class="difficulty-score">${Math.round(r.score)}</span><small>6 etsintää${r.portals?.length?' · Tunneli':r.blocks.length?' · 4 lentokieltoaluetta':' · Ilman lentokieltoalueita'}</small></button>`).join('');
  $('report-list').querySelectorAll('[data-report]').forEach(el=>el.onclick=async()=>{
   const r=reports.find(r=>r.reportNumber===Number(el.dataset.report));$('library').close();
   if(state?.card.reportNumber===r.reportNumber)return;
   if(await replaceAllowed())installReport(r);
  });
 }
 function openLibrary(){if(!reports.length||worker)return;renderLibrary();$('library').showModal();}
 function stopGeneration(){
  generationToken++;worker?.terminate();worker=null;clearTimeout(generationTimeout);generationTimeout=null;
  if($('generation').open)$('generation').close();
 }
 async function generate(seed){
  if(worker)return;
  const targetLevel=filter;
  const request=++generationToken;
  $('generation-status').textContent='Etsitään sopivaa karttaa ja kuutta yksikäsitteistä etsintää.';$('generation').showModal();
  try{
   worker=new Worker('worker.js');
   const pending=worker;
   generationTimeout=setTimeout(()=>generationFailed('Arvonta kesti tällä kertaa liian kauan. Kokeile uudelleen tai valitse valmis raportti.',request),240000);
   pending.onmessage=({data})=>{
    if(request!==generationToken)return;
    if(data.error){generationFailed('Sopivaa raporttia ei löytynyt. Kokeile uudelleen tai valitse valmis raportti.',request);return;}
    if(data.card){try{M.assertReport(data.card);stopGeneration();installReport(data.card);}catch{generationFailed('Arvottua raporttia ei voitu avata. Kokeile uudelleen.',request);}return;}
    if(data.status)$('generation-status').textContent=data.status;
   };
   pending.onerror=()=>generationFailed('Arvonta ei onnistunut. Valitse valmis raportti tai kokeile uudelleen.',request);
   pending.postMessage({seed:seed??crypto.getRandomValues(new Uint32Array(1))[0],level:targetLevel});
  }catch{generationFailed('Arvonta ei ole käytettävissä. Voit pelata valmiita raportteja.',request);}
 }
 function generationFailed(message,request){
  if(request!==generationToken)return;stopGeneration();
  if(state){search().feedback=message;render();}else{$('startup-message').textContent=message;$('reload').hidden=false;}
 }
 $('start').onclick=()=>{if(search().phase!=='ready')return;search().phase='running';save();render();};
 $('check').onclick=()=>{
  if(search().phase!=='running'||$('check').disabled)return;
  if(M.correct(state.card,task(),search()))finish('solved');
  else{search().mistakes++;search().feedback='Vastaus ei vielä täsmää. Tarkista viestit ja merkintäsi.';save();render();}
 };
 $('mode-drone').onclick=()=>{search().mode='drone';save();render();};$('mode-marker').onclick=()=>{search().mode='marker';save();render();};
 $('next').onclick=()=>{
  if(state.searches.every(s=>s.outcome)){openLibrary();return;}
  for(let i=1;i<=6;i++){const n=(state.index+i)%6;if(!state.searches[n].outcome){state.index=n;break;}}
  save();render();$('messages').scrollTop=0;
 };
 $('reveal').onclick=async()=>{if(search().phase==='running'&&await ask('Paljastetaanko ratkaisu?','Tämä etsintä merkitään paljastetuksi. Voit jatkaa raportin muihin etsintöihin.','Paljasta ratkaisu'))finish('revealed');};
 $('library-open').onclick=openLibrary;
 $('generate').onclick=async()=>{$('library').close();if(await replaceAllowed())generate();};
 $('cancel-generation').onclick=stopGeneration;$('generation').addEventListener('cancel',event=>{event.preventDefault();stopGeneration();});
 $('confirm-yes').onclick=()=>$('confirm').close('yes');$('confirm-no').onclick=()=>$('confirm').close('no');
 $('help-open').onclick=()=>$('help').showModal();
 document.querySelectorAll('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close());
 $('patterns').checked=settings.patterns;$('patterns').onchange=()=>{settings.patterns=$('patterns').checked;saveSettings();if(state)drawMap();};
 $('reload').onclick=()=>location.reload();
 $('help-markers').innerHTML=LandmarkIcons.markers.map(m=>`<span>${Game.marker(m.shape,m.color)}${esc(m.name)}</span>`).join('');
 $('help-tunnel').innerHTML=`<svg viewBox="-28 -28 56 56">${portalArt}</svg>`;
 $('help-block').innerHTML='<svg viewBox="0 0 56 40"><defs><pattern id="help-no-fly" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="13" height="13" fill="#ed9d31"/><rect width="6" height="13" fill="#203f38"/></pattern></defs><rect x="7" y="9" width="42" height="21" rx="3" fill="url(#help-no-fly)" stroke="#203f38" stroke-width="1.2"/></svg>';
 $('help-terrains').innerHTML=$('map-legend').innerHTML=Game.terrains.map((name,i)=>`<span>${Game.terrainSymbol(i)}${name}</span>`).join('');
 function showOffline(){$('offline').hidden=navigator.onLine;}addEventListener('online',showOffline);addEventListener('offline',showOffline);showOffline();
 async function prepareOffline(){
  if(!('serviceWorker' in navigator)||!['http:','https:'].includes(location.protocol))return;
  try{await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});await navigator.serviceWorker.ready;$('offline-ready').textContent='Offline-tallennus on valmis. Voit jatkaa myös ilman verkkoyhteyttä.';}catch{$('offline-ready').textContent='Offline-tallennus ei valmistunut tässä selaimessa. Peli toimii verkkoyhteydellä.';}
 }
 async function boot(){
  try{
   const response=await fetch('raportit_01-24.json');if(!response.ok)throw Error('Raporttiaineisto puuttuu.');
   const pack=await response.json();if(pack.reports?.length!==24)throw Error('Raporttiaineisto ei kelpaa.');
   reports=pack.reports;for(const card of reports)M.assertReport(card);
   let saved=null;try{saved=M.restore(JSON.parse(localStorage.getItem(STORE)));}catch{}
   const params=new URL(location.href).searchParams,report=params.get('raportti'),seed=params.get('siemen'),requestedLevel=params.get('taso');
   const seedOK=seed!==null&&/^\d{1,10}$/.test(seed)&&Number(seed)<=4294967295;
   const fixed=reports.find(r=>r.reportNumber===Number(report));
   if(saved&&(!report||saved.card.reportNumber===fixed?.reportNumber)&&(!seedOK||saved.card.seed===Number(seed)&&saved.card.level===requestedLevel)){
    state=saved;filter=state.card.level;render();updateURL();
   }else if(seedOK){installReport(reports[0]);filter=levels.includes(requestedLevel)?requestedLevel:'normal';generate(Number(seed));}
   else installReport(fixed||reports[0]);
   prepareOffline();
  }catch{
   $('startup').querySelector('.spinner').hidden=true;$('startup').querySelector('h1').textContent='Peliä ei voitu avata.';
   $('startup-message').textContent=location.protocol==='file:'?'Käynnistä peli Drone-kansion Avaa_Drone_peli.cmd-tiedostosta.':'Raportteja ei saatu ladattua. Tarkista yhteys ja kokeile uudelleen.';
   $('reload').hidden=false;
  }
 }
 // Read-only snapshots let browser tests verify interaction against the source reports.
 window.DronePuzzle={snapshot:()=>state?structuredClone(state):null};
 boot();
})();
