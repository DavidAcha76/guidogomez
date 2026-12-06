(() => {
  'use strict';
  const $=id=>document.getElementById(id),{scenarios,materials,types,fields,fmt}=SpringModel;
  const dialog=$('dialog');
  let scenario=scenarios[0], design=SpringModel.defaults(scenario), result, phase='idle', progress=0, start=0, frame=0, lesson=0, activePage='';
  const storeKey='springlab.trials.v1';
  let history=[];
  try{const rows=JSON.parse(localStorage.getItem(storeKey)||'[]');if(Array.isArray(rows))history=rows.filter(r=>r&&scenarios.some(s=>s.id===r.caseId)&&!SpringModel.validate(r.design)&&Number.isFinite(r.time)).slice(0,100);}catch{}
  const viewer=new SpringViewer($('drawing'),$('dimensions'));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=reduced?250:2700;
  // The load ramps up and eases in at the end, like a test machine approaching its set point.
  const ease=t=>t<.5?2*t*t:1-Math.pow(2-2*t,2)/2;
  let dialogTimer=0;const shown=[];
  const nominal=s=>s.type==='torsion'?fmt(s.load/1000,2)+' N·m':fmt(s.load,0)+' N';
  for(const [key,m] of Object.entries(materials))$('material').add(new Option(m.name,key));
  function showDialog(title,content){
    $('dialog-title').textContent=title;$('dialog-content').innerHTML=content;
    if(!dialog.open)dialog.showModal();
  }
  $('close-dialog').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
  $('help').onclick=()=>showDialog('Guía de uso','<div class="help-content"><ol><li>Lee la situación de diseño. Identifica si la carga acerca los apoyos, los separa o produce un giro.</li><li>Elige el tipo de resorte y su material. Ajusta las dimensiones con los deslizadores o escribe los valores en sus casillas.</li><li>Revisa los parámetros previstos a carga nominal y pulsa <b>Ejecutar simulación</b>. Puedes pausar el ensayo mientras se aplica la carga.</li><li>Lee cada comprobación y modifica el diseño. En <b>Historial</b> puedes comparar y recuperar tus ensayos.</li></ol><p>Al cambiar de situación se cargan las dimensiones iniciales del nuevo caso y se conserva el tipo de resorte elegido.</p></div>');
  function stop(){
    cancelAnimationFrame(frame);phase='idle';progress=0;viewer.fraction=0;
    $('report').hidden=true;setControls();
  }
  function setControls(){
    const names={idle:'Ejecutar simulación',running:'Pausar simulación',paused:'Continuar ensayo',done:'Repetir simulación'};
    $('run-label').textContent=names[phase];$('run').firstElementChild.innerHTML=icon(phase==='running'?'pause':'play');
    const loading=phase==='running'||phase==='paused';
    $('run').classList.toggle('is-loading',loading);$('run').classList.toggle('is-paused',phase==='paused');
    if(phase==='idle')$('run').style.setProperty('--p',0);
    let state='En reposo',cl='';
    if(phase==='running'){state='Aplicando carga';cl='running';}
    if(phase==='paused'){state='Ensayo en pausa';cl='running paused';}
    if(phase==='done'){state=result.pass?'Diseño conforme':'Diseño no conforme';cl=result.pass?'good':'bad';}
    $('model-status').className='status-pill '+cl;$('model-status').innerHTML='<i></i>'+state;
  }
  function refreshModel(){
    result=SpringModel.evaluate(design,scenario);
    $('input-error').hidden=!result.error;$('input-error').textContent=result.error||'';$('run').disabled=!!result.error;
    if(!result.error)viewer.setDesign(design,scenario,result);
    else{$('model-status').innerHTML='<i></i>Revisa las dimensiones';}
    metrics();
  }
  function metrics(){
    const t=design.type==='torsion';
    const entries=[
      ['spring',t?'Rigidez angular':'Rigidez elástica',t?result.k/1000:result.k,t?'N·m/rad':'N/mm'],
      ['move',t?'Giro previsto':'Deflexión',result.disp,t?'°':'mm'],
      ['stress','Esfuerzo máximo',result.stress,'MPa'],
      ['shield','Factor de seguridad',result.safety,'']
    ];
    const grid=$('metric-grid');
    if(grid.dataset.type!==design.type){
      grid.dataset.type=design.type;
      grid.innerHTML=entries.map(([sym,label,,u])=>'<article class="metric" title="Predicción elástica a carga nominal"><div class="metric-head"><span class="metric-symbol">'+icon(sym)+'</span>'+label+'</div><div class="metric-value"><strong>—</strong><small>'+u+'</small></div></article>').join('');
    }
    entries.forEach(([,,v],i)=>{const card=grid.children[i];card.classList.toggle('unsafe',i===3&&v<scenario.safety);countTo(card.querySelector('strong'),i,v,i===2?1:2);});
  }
  // Rolls a metric from the value on screen to its new value.
  function countTo(el,i,to,digits){
    cancelAnimationFrame(el._raf);
    if(!Number.isFinite(to)){el.textContent=fmt(to,digits);return;}
    const from=Number.isFinite(shown[i])?shown[i]:0;
    if(reduced||Math.abs(to-from)<1e-9){shown[i]=to;el.textContent=fmt(to,digits);return;}
    const t0=performance.now();
    const step=now=>{
      const t=Math.min(1,(now-t0)/450);shown[i]=from+(to-from)*(1-Math.pow(1-t,3));
      el.textContent=fmt(shown[i],digits);if(t<1)el._raf=requestAnimationFrame(step);
    };
    el._raf=requestAnimationFrame(step);
  }
  function updateFieldStyle(range){range.style.setProperty('--fill',((Number(range.value)-Number(range.min))/(Number(range.max)-Number(range.min))*100)+'%');}
  function form(){
    $('types').innerHTML=Object.entries(types).map(([key,name])=>'<button class="type-choice" data-type="'+key+'" aria-pressed="'+(key===design.type)+'">'+icon(key)+'<span>'+name+'</span></button>').join('');
    $('material').value=design.material;
    $('params').innerHTML=SpringModel.keys(design.type).map(key=>{
      const f=fields[key],attrs=' min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+design[key]+'"';
      return '<div class="param"><div class="param-line"><label for="num-'+key+'">'+f.label+' <em>'+f.symbol+'</em></label><span class="num-wrap"><input type="number" id="num-'+key+'" data-key="'+key+'"'+attrs+' aria-label="'+f.label+(f.unit?' en '+f.unit:'')+'"><small>'+f.unit+'</small></span></div><input type="range" id="range-'+key+'" data-key="'+key+'"'+attrs+' aria-label="Ajustar '+f.label.toLowerCase()+'"></div>';
    }).join('');
    $('params').querySelectorAll('[type=range]').forEach(updateFieldStyle);
    const texts={compression:'La rigidez relaciona la fuerza aplicada con el acortamiento del resorte mediante la ley de Hooke.',extension:'El cuerpo del resorte comienza a alargarse cuando la fuerza supera la tensión inicial.',torsion:'El momento aplicado a los brazos flexiona el alambre y produce un giro proporcional a la carga.'};
    $('principle').textContent=texts[design.type];
  }
  $('types').onclick=e=>{const b=e.target.closest('[data-type]');if(!b||b.dataset.type===design.type)return;stop();design.type=b.dataset.type;form();refreshModel();$('types').querySelector('[aria-pressed=true]').focus();};
  $('material').onchange=e=>{stop();design.material=e.target.value;refreshModel();};
  $('params').oninput=e=>{
    const el=e.target,key=el.dataset.key;if(!key)return;
    stop();design[key]=el.valueAsNumber;
    const range=$('range-'+key);
    if(el.type==='range')$('num-'+key).value=el.value;
    else if(el.validity.valid&&Number.isFinite(design[key]))range.value=el.value;
    updateFieldStyle(range);refreshModel();
  };
  $('reset').onclick=()=>{
    stop();design=SpringModel.defaults(scenario);form();refreshModel();viewer.fit();$('view').value='iso';
  };
  function showCase(){
    const s=scenario,idx=scenarios.indexOf(s)+1;
    const descriptions=['Amortiguador de vehículo con un resorte helicoidal amarillo','Carro sobre una guía con un resorte de retorno','Bisagra con un resorte enrollado alrededor del eje'];
    const art='<img src="assets/'+s.id+'.png" alt="'+descriptions[idx-1]+'">';
    $('case-art').innerHTML=art+'<span class="case-number">CASO 0'+idx+'</span>';
    $('case-title').textContent=s.title;$('case-desc').textContent=s.desc;
    const rows=[['force',s.type==='torsion'?'Momento aplicado':'Carga aplicada',nominal(s)],['move',s.type==='torsion'?'Giro requerido':'Recorrido objetivo',s.travel.join('–')+(s.type==='torsion'?'°':' mm')],['shield','Seguridad mínima','n ≥ '+fmt(s.safety)]];
    $('requirements').innerHTML=rows.map(([ico,l,v])=>'<div><dt>'+icon(ico)+l+'</dt><dd>'+v+'</dd></div>').join('');
  }
  $('change-case').onclick=()=>{
    if(phase==='running')pause();
    showDialog('Elegir situación de diseño',scenarios.map((s,i)=>'<button class="case-choice '+(s===scenario?'current':'')+'" data-case="'+i+'"><span>'+icon(s.icon)+'</span><span><b>'+s.title+'</b><small>Caso 0'+(i+1)+' · '+nominal(s)+'</small></span>'+(s===scenario?icon('check'):'')+'</button>').join(''));
    $('dialog-content').querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{
      const next=scenarios[Number(b.dataset.case)];
      if(next!==scenario){stop();scenario=next;design=SpringModel.defaults(scenario,design.type);form();showCase();refreshModel();viewer.fit();$('view').value='iso';}
      dialog.close();
    });
  };
  function assessment(r){
    return '<div class="verdict-body"><p class="report-comment">'+(r.pass?'El resorte cumple los criterios estáticos de esta situación.':!r.compatible?'El tipo de resorte es incompatible con el montaje. Selecciona una configuración que admita su carga.':r.stop<.99999?'El modelo alcanza un límite físico al '+fmt(r.stop*100,1)+' % de la carga. Las cifras a carga nominal son extrapolaciones elásticas.':'El diseño incumple uno o más requisitos de este ensayo.')+'</p>'+r.checks.map((c,i)=>'<div class="check-row" style="--i:'+i+'"><span class="'+(c.pass?'pass-ink':'fail-ink')+'">'+icon(c.pass?'check':'x')+'</span><b>'+c.name+'</b><span>'+c.detail+'</span></div>').join('')+'</div>';
  }
  function finish(){
    phase='done';setControls();const r=result;viewer.setLoad(r.stop);
    viewer.impact(!r.compatible||r.stop<.99999?'limit':'settle');
    const verdict=r.pass?'Diseño conforme':'Diseño no conforme';
    $('report').innerHTML='<div class="report-top '+(r.pass?'':'fail')+'">'+icon(r.pass?'shield':'alert')+'<h2>'+verdict+'</h2><small>'+scenario.title+'</small></div><div class="report-columns">'+assessment(r)+(r.compatible?responseChart(r,design,scenario):'')+'</div>';
    $('report').hidden=false;
    const row={time:Date.now(),caseId:scenario.id,design:{...design}};
    history=[row,...history].slice(0,100);try{localStorage.setItem(storeKey,JSON.stringify(history));}catch{}
    // Hold the verdict briefly so the spring's final response stays in view.
    clearTimeout(dialogTimer);
    dialogTimer=setTimeout(()=>{
      if(phase!=='done'||result!==r||activePage!=='simulador')return;
      showDialog(verdict,'<div class="result-summary '+(r.pass?'success':'failure')+'">'+icon(r.pass?'shield':'alert')+'<div><b>'+scenario.title+'</b><p>'+r.checks.filter(c=>c.pass).length+' de '+r.checks.length+' criterios cumplidos</p></div></div>'+assessment(r)+'<button class="primary new-trial">Volver al diseño</button>');
      document.querySelector('.new-trial').onclick=()=>dialog.close();
    },reduced?0:850);
  }
  function responseChart(r,p,s){
    const angular=r.T,preload=p.type==='extension'?p.Fi:0;
    const maxX=Math.max(s.travel[1],r.disp)*1.18,maxY=s.load*1.18;
    const X=v=>48+v/maxX*260,Y=v=>153-v/maxY*122;
    const maxForce=s.load*r.stop,displaced=angular?r.disp*r.stop:Math.max(0,maxForce-preload)/r.k;
    const line=(x1,y1,x2,y2,attributes)=>'<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" '+attributes+'/>';
    const text=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>';
    const axisUnit=angular?'Momento (N·m)':'Fuerza (N)',xUnit=angular?'Giro (°)':'Desplazamiento (mm)';
    const loadNumber=v=>fmt(angular?v/1000:v,angular?2:0);
    // Solid response segments trace themselves in after the report appears.
    const trace=(x1,y1,x2,y2,delay)=>line(x1,y1,x2,y2,'stroke="#2159c8" stroke-width="2.6" stroke-linecap="round" class="draw" style="--len:'+Math.max(.1,Math.hypot(x2-x1,y2-y1)).toFixed(1)+';--delay:'+delay+'s"');
    let graph='<rect class="band" x="'+X(s.travel[0])+'" y="26" width="'+(X(s.travel[1])-X(s.travel[0]))+'" height="127" fill="#dfeafc"/>';
    graph+=line(48,Y(s.load),312,Y(s.load),'stroke="#bbc9dc" stroke-dasharray="4 3" class="ghost" style="--delay:.15s"')+line(48,22,48,153,'stroke="#8395ad"')+line(48,153,312,153,'stroke="#8395ad"');
    graph+=trace(48,153,48,Y(Math.min(preload,maxForce)),.25);
    graph+=trace(48,Y(Math.min(preload,maxForce)),X(displaced),Y(maxForce),.4);
    if(r.stop<1)graph+=line(X(displaced),Y(maxForce),X(r.disp),Y(s.load),'stroke="#ae663c" stroke-width="2" stroke-dasharray="4 4" class="ghost" style="--delay:1.15s"');
    graph+='<circle class="dot" style="--delay:1.05s" cx="'+X(displaced)+'" cy="'+Y(maxForce)+'" r="4" fill="#2059ce"/>';
    graph+=text(45,168,'0')+text(41,Y(s.load)+4,loadNumber(s.load),'end')+text(X(s.travel[1]),168,fmt(s.travel[1]))+text(48,14,axisUnit,'start')+text(309,188,xUnit,'end');
    return '<figure class="response-chart"><figcaption>Respuesta bajo carga</figcaption><svg viewBox="0 0 328 196" role="img" aria-label="Curva de carga y desplazamiento. La banda azul señala el recorrido requerido.">'+graph+'</svg><small><i></i>Recorrido requerido'+(r.stop<1?' · Trazo discontinuo: extrapolación':'')+'</small></figure>';
  }
  function pause(){cancelAnimationFrame(frame);phase='paused';setControls();}
  function animate(now){
    if(phase!=='running')return;
    progress=Math.min(1,(now-start)/duration);
    const load=ease(progress),f=Math.min(load,result.stop);viewer.setLoad(f);
    $('run').style.setProperty('--p',f.toFixed(4));
    const applied=scenario.type==='torsion'?fmt(scenario.load*f/1000,2)+' N·m':fmt(scenario.load*f,0)+' N';
    $('model-status').innerHTML='<i></i>Carga aplicada · '+applied;
    if(!result.compatible||load>=result.stop){finish();return;}
    frame=requestAnimationFrame(animate);
  }
  $('run').onclick=()=>{
    if(phase==='running'){pause();return;}
    if(result.error)return;
    if(phase!=='paused'){progress=0;viewer.setLoad(0);$('report').hidden=true;}
    phase='running';start=performance.now()-progress*duration;setControls();frame=requestAnimationFrame(animate);
  };
  $('view').onchange=e=>viewer.setView(e.target.value);
  $('zoom-in').onclick=()=>viewer.scale(1.15);$('zoom-out').onclick=()=>viewer.scale(1/1.15);
  $('refit').onclick=()=>{viewer.fit();$('view').value='iso';};
  function expand(active){
    $('visual-panel').classList.toggle('expanded',active);
    $('expand').setAttribute('aria-label',active?'Reducir visor':'Ampliar visor');$('expand').title=active?'Reducir visor':'Ampliar visor';
    document.body.classList.toggle('viewer-open',active);
  }
  $('expand').onclick=()=>expand(!$('visual-panel').classList.contains('expanded'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)expand(false);});
  function theory(){
    $('lessons').innerHTML='<nav class="panel lesson-nav" aria-label="Temas de teoría">'+lessons.map((l,i)=>'<button class="'+(i===lesson?'active':'')+'" data-lesson="'+i+'" '+(i===lesson?'aria-current="true"':'')+'>'+l.title+'</button>').join('')+'</nav><article class="panel article"><h2>'+lessons[lesson].title+'</h2>'+lessons[lesson].html+'</article>';
    $('lessons').querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{lesson=Number(b.dataset.lesson);theory();$('lessons').querySelector('.active').focus({preventScroll:true});});
  }
  $('theory-link').onclick=()=>{lesson={compression:2,extension:3,torsion:4}[design.type];};
  function records(){
    if(!history.length){$('records').innerHTML='<div class="panel empty-history"><span>'+icon('history')+'</span><h2>Aún no hay ensayos</h2><p>Ejecuta una simulación para guardar aquí sus dimensiones y su resultado.</p><button class="primary" id="back-sim">Ir al simulador</button></div>';$('back-sim').onclick=()=>location.hash='simulador';return;}
    $('records').innerHTML=history.map((r,i)=>{
      const s=scenarios.find(s=>s.id===r.caseId),res=SpringModel.evaluate(r.design,s);
      return '<article class="panel record" style="--i:'+i+'"><span class="record-mark '+(res.pass?'pass-ink':'fail-ink')+'">'+icon(res.pass?'shield':'alert')+'</span><div><h2>'+s.title+' · '+(res.pass?'Conforme':'No conforme')+'</h2><small>'+new Date(r.time).toLocaleString('es-BO')+' · '+types[r.design.type]+' · d = '+fmt(r.design.d)+' mm · D = '+fmt(r.design.D)+' mm · Nₐ = '+r.design.N+'</small></div><button class="secondary" data-detail="'+i+'">Ver ensayo</button><button class="secondary" data-load="'+i+'">Recuperar</button></article>';
    }).join('');
  }
  $('records').onclick=e=>{
    const b=e.target.closest('[data-load],[data-detail]');if(!b)return;
    const isLoad=b.hasAttribute('data-load'),r=history[Number(isLoad?b.dataset.load:b.dataset.detail)],s=scenarios.find(s=>s.id===r.caseId);
    if(isLoad){stop();scenario=s;design={...r.design};form();showCase();refreshModel();viewer.fit();$('view').value='iso';location.hash='simulador';}
    else showDialog(s.title,assessment(SpringModel.evaluate(r.design,s)));
  };
  function route(){
    const tab=location.hash.slice(1),id=['simulador','teoria','historial'].includes(tab)?tab:'simulador';
    if(phase==='running'&&id!=='simulador')pause();
    expand(false);document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==id);
    document.querySelectorAll('[data-tab]').forEach(a=>{if(a.dataset.tab===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(id==='teoria')theory();if(id==='historial')records();if(id==='simulador')requestAnimationFrame(()=>viewer.draw());
    if(activePage!==id)window.scrollTo(0,0);activePage=id;
  }
  window.addEventListener('hashchange',route);
  form();showCase();refreshModel();route();
  setTimeout(()=>document.body.classList.remove('booting'),1400);
})();
