class SpringViewer {
  constructor(host, overlay) {
    this.host=host;this.overlay=overlay;this.zoom=1;this.azimuth=.62;this.elevation=.255;this.view='iso';this.fraction=0;
    this.reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.jitter=0;this.flash=0;this.overlayAlpha=1;this.raf=0;this.last=0;this.fx={};this.velocity=[0,0];
    const el=id=>document.getElementById(id);
    this.panel=host.closest('.visualization');
    this.legends=[...document.querySelectorAll('.stress-legend')].map(box=>({box,marker:box.querySelector('.legend-marker'),stress:box.querySelector('.legend-stress'),pct:box.querySelector('.legend-pct')}));
    try {this.init3D();}catch(error){if(this.renderer)this.renderer.dispose();this.renderer=null;host.replaceChildren();this.fallback=document.createElement('canvas');host.append(this.fallback);}
    this.resizeObserver=new ResizeObserver(()=>this.draw());this.resizeObserver.observe(host);
    host.addEventListener('pointerdown',e=>{
      this.pointer=[e.clientX,e.clientY];this.moved=performance.now();this.velocity=[0,0];this.spin=null;
      if(this.goal){this.zoom=this.goal.zoom;this.goal=null;}
      host.setPointerCapture(e.pointerId);host.classList.add('dragging');
    });
    host.addEventListener('pointermove',e=>{
      if(!this.pointer)return;
      const now=performance.now(),dt=Math.max(8,now-this.moved),da=(e.clientX-this.pointer[0])*.012,de=(e.clientY-this.pointer[1])*.007;
      this.azimuth-=da;this.elevation=this.clampElevation(this.elevation+de);
      // Smoothed angular velocity in rad/s, used for the inertial spin after release.
      this.velocity=[this.velocity[0]*.35+da/dt*650,this.velocity[1]*.35+de/dt*650];
      this.moved=now;this.pointer=[e.clientX,e.clientY];this.view='iso';el('view').value='iso';this.draw();
    });
    const release=()=>{
      if(!this.pointer)return;
      this.pointer=null;host.classList.remove('dragging');
      const [vx,vy]=this.velocity;
      if(!this.reduced&&performance.now()-this.moved<90&&Math.hypot(vx,vy)>.5){this.spin=[vx,vy];this.wake();}
    };
    host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);
  }
  clampElevation(v){return Math.max(.015,Math.min(1.52,v));}
  init3D(){
    const T=THREE;
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    this.renderer=renderer;this.host.append(renderer.domElement);
    renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
    this.group=new T.Group();this.scene.add(this.group);
    const env=new T.Scene();env.background=new T.Color(0x828b9b);
    const lightBox=(w,h,x,y,z,color)=>{
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}));
      m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);
    };
    lightBox(9,22,-7,6,3,0xffffff);lightBox(4,22,8,2,-3,0xffffff);lightBox(20,8,0,12,0,0xf3f6ff);lightBox(12,13,0,0,-8,0x111b30);lightBox(2,16,0,0,9,0xeef5ff);
    const pmrem=new T.PMREMGenerator(renderer);this.envTarget=pmrem.fromScene(env,.03);this.scene.environment=this.envTarget.texture;pmrem.dispose();env.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    this.scene.add(new T.HemisphereLight(0xf6faff,0x9aa7bc,1.7));
    const key=new T.DirectionalLight(0xffffff,3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;
    this.key=key;this.scene.add(key,key.target);
    const rim=new T.DirectionalLight(0xe0ebff,2.1);rim.position.set(80,70,-100);this.scene.add(rim);
    const mat=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
    this.mats={
      coil:new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,metalness:.62,roughness:.22,clearcoat:1,clearcoatRoughness:.12,emissive:0xff1800,emissiveIntensity:0}),
      steel:mat(0x9ba5b2,.88,.27),edge:mat(0x546170,.83,.25),dark:mat(0x354354,.85,.27),black:mat(0x18212d,.63,.38),bright:mat(0xcdd4da,.8,.24),
      load:new T.MeshStandardMaterial({color:0xf2701c,metalness:.15,roughness:.42,emissive:0x7a2a00,emissiveIntensity:.45})
    };
    // Utilization ramp (stress / elastic limit). Keep in step with .legend-bar in style.css.
    this.stops=[[0,0x0846bd],[.3,0x0b5fd8],[.5,0x139fd0],[2/3,0x2fb58a],[.85,0xf0b232],[1,0xe4532d],[1.25,0xa3122d]].map(([u,hex])=>[u,new T.Color(hex)]);
    const shadow=document.createElement('canvas');shadow.width=shadow.height=128;const c=shadow.getContext('2d');
    const g=c.createRadialGradient(64,64,9,64,64,64);g.addColorStop(0,'rgba(44,61,94,.32)');g.addColorStop(.5,'rgba(59,77,106,.18)');g.addColorStop(1,'rgba(70,86,112,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
    this.shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);
  }
  setDesign(p,s,r){
    const fresh=!this.p||this.p.type!==p.type||this.s!==s;
    this.p={...p};this.s=s;this.r=r;this.fraction=0;this.jitter=0;this.flash=0;
    this.fx={intro:fresh&&!this.reduced&&this.renderer?performance.now():this.fx.intro||0};
    this.reference();
    for(const L of this.legends)L.box.style.setProperty('--nmin',(100/(s.safety*1.25)).toFixed(2)+'%');
    if(this.renderer){this.group.position.set(0,0,0);this.mats.coil.emissiveIntensity=0;this.build();}
    this.draw();
    if(this.fx.intro)this.wake();
  }
  reference(){
    const {type,D,N,d,L}=this.p;
    this.baseWidth=D*1.55+d;
    this.rest=type==='compression'?Math.max(d*2,L):type==='extension'?N*d+1.5*D:(N+.75)*d;
  }
  shown(){return this.fraction*(1+this.jitter);}
  dims(f=this.fraction){
    const {type,N,d,D,Fi}=this.p;
    let disp=0,angle=0;
    if(this.r?.compatible&&this.r.k){
      if(type==='torsion')angle=this.s.load*f/this.r.k;
      else disp=Math.max(0,(this.s.load*f-(type==='extension'?Fi:0))/this.r.k);
    }
    const height=type==='compression'?Math.max(Math.min(this.rest,(N+2)*d),this.rest-disp):type==='extension'?this.rest+disp:this.rest;
    const diameter=type==='torsion'?D*N/(N+angle/(2*Math.PI)):D;
    return {height,diameter,angle,disp};
  }
  // Stress in the wire as a share of the elastic limit at load fraction f, or null when unloaded.
  utilization(f){
    const r=this.r,F=this.s?.load;
    if(!this.fraction||!r?.compatible||!Number.isFinite(r.stress)||!r.limit)return null;
    const now=this.p.type==='extension'?r.stress*Math.max(F*f,this.p.Fi)/Math.max(F,this.p.Fi):r.stress*f;
    return now/r.limit;
  }
  linePoints(height,diameter,angle){
    const {d,D,N,type}=this.p,rad=diameter/2,points=[];
    const add=(x,y,z)=>points.push([x,y,z]);
    if(type==='compression'){
      const turns=N+2,steps=turns*42;
      for(let i=0;i<=steps;i++){
        const t=i/42,a=t*Math.PI*2-.7;
        let y=t<1?t*d:t<=N+1?d+(t-1)*(height-3*d)/N:height-2*d+(t-N-1)*d;
        add(rad*Math.cos(a),d/2+y,rad*Math.sin(a));
      }
    }else if(type==='extension'){
      const hook=.375*D,body=height-4*hook;
      for(let i=0;i<=36;i++){const a=.32+i/36*1.76*Math.PI;add(rad*.3+hook*Math.cos(a),hook+hook*Math.sin(a),0);}
      const turns=N,steps=N*42;
      for(let i=0;i<=steps;i++){const a=i/42*Math.PI*2;add(rad*Math.cos(a),2*hook+d/2+i/steps*(body-d),rad*Math.sin(a));}
      for(let i=0;i<=36;i++){const a=-Math.PI/2+i/36*1.78*Math.PI;add(hook*Math.cos(a),height-hook+hook*Math.sin(a),0);}
    }else{
      const turns=N+angle/(2*Math.PI),steps=Math.ceil(turns*42);
      add(rad,d/2,-D*.9);
      for(let i=0;i<=steps;i++){const t=i/steps,a=t*turns*2*Math.PI;add(rad*Math.cos(a),d/2+t*(height-d),rad*Math.sin(a));}
      const a=turns*2*Math.PI;add(rad*Math.cos(a)-D*.9*Math.sin(a),height-d/2,rad*Math.sin(a)+D*.9*Math.cos(a));
    }
    return points;
  }
  mesh(geometry,material,x=0,y=0,z=0){const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;this.group.add(o);return o;}
  cyl(radius,height,y,material,x=0,z=0,sides=80){return this.mesh(new THREE.CylinderGeometry(radius,radius,height,sides),material,x,y,z);}
  basePlate(w,h,y,mat){
    const T=THREE,shape=new T.Shape(),v=w/2,cut=w*.075;
    shape.moveTo(-v+cut,-v);shape.lineTo(v-cut,-v);shape.quadraticCurveTo(v,-v,v,-v+cut);shape.lineTo(v,v-cut);shape.quadraticCurveTo(v,v,v-cut,v);shape.lineTo(-v+cut,v);shape.quadraticCurveTo(-v,v,-v,v-cut);shape.lineTo(-v,-v+cut);shape.quadraticCurveTo(-v,-v,-v+cut,-v);
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:w*.012,bevelThickness:w*.012,curveSegments:6});geo.rotateX(-Math.PI/2);
    return this.mesh(geo,mat,0,y,0);
  }
  build(){
    while(this.group.children.length){const o=this.group.children[0];this.group.remove(o);o.geometry.dispose();}
    const {type,D,d,shaft}=this.p,m=this.mats,w=this.baseWidth;
    this.top=[];const seat=D*.5+d*.8;
    this.basePlate(w,w*.075,-w*.14,m.steel);this.basePlate(w*.985,w*.022,-w*.165,m.dark);
    for(const x of [-.395,.395])for(const z of [-.395,.395]){
      this.cyl(w*.058,w*.013,-w*.053,m.dark,x*w,z*w);
      this.cyl(w*.043,w*.014,-w*.045,m.bright,x*w,z*w);
      this.cyl(w*.021,w*.006,-w*.036,m.black,x*w,z*w,6);
    }
    if(type==='compression'){
      this.cyl(seat,w*.042,-w*.038,m.edge);this.cyl(seat*.99,w*.023,-w*.006,m.bright);
      this.top.push(this.cyl(seat*.99,w*.032,0,m.dark),this.cyl(seat,w*.045,0,m.steel),this.cyl(seat*.91,w*.018,0,m.bright));
      this.top.forEach((o,i)=>o.userData.offset=[.012,.045,.075][i]*w);
    }else if(type==='torsion'){
      this.cyl(shaft/2,this.rest+3*d,(this.rest+2*d)/2,m.steel);
    }else{
      this.cyl(D*.13,D*.22,D*.04,m.dark);
      this.top.push(this.cyl(D*.13,D*.18,0,m.steel));this.top[0].userData.offset=0;
    }
    this.coil=this.mesh(new THREE.BufferGeometry(),m.coil);
    this.loadBody=this.mesh(type==='torsion'?new THREE.BufferGeometry():new THREE.CylinderGeometry(1,1,1,20),m.load);
    this.loadHead=this.mesh(new THREE.ConeGeometry(1,1,32),m.load);
    this.loadBody.castShadow=this.loadHead.castShadow=false;
    this.shadow.scale.setScalar(w*2.15);this.shadow.position.set(w*.055,-w*.198,-w*.03);
    // Fit the key light's shadow frustum to the current model (self-shadowing only).
    const size=Math.max(this.rest*1.3,w*1.4),k=this.key,sc=k.shadow.camera;
    k.position.set(-.45,.68,.57).multiplyScalar(size*3);k.target.position.set(0,0,0);
    sc.left=sc.bottom=-size;sc.right=sc.top=size;sc.near=size*.5;sc.far=size*6;sc.updateProjectionMatrix();
    k.shadow.normalBias=w*.0035;
    this.updateCoil();
  }
  updateCoil(){
    const f=this.shown(),{height,diameter,angle}=this.dims(f);
    const points=this.linePoints(height,diameter,angle).map(p=>new THREE.Vector3(...p));
    const curve=new THREE.CatmullRomCurve3(points);
    const geom=new THREE.TubeGeometry(curve,Math.max(140,points.length),this.p.d/2,16,false);
    this.paint(geom,this.utilization(f));
    this.coil.geometry.dispose();this.coil.geometry=geom;
    for(const o of this.top)o.position.y=height+o.userData.offset;
    this.loadMarker(height,diameter,angle,f);
    this.updateLegend();
  }
  ramp(v,out){
    const s=this.stops;
    if(v<=s[0][0])return out.copy(s[0][1]);
    for(let i=1;i<s.length;i++)if(v<=s[i][0])return out.copy(s[i-1][1]).lerp(s[i][1],(v-s[i-1][0])/(s[i][0]-s[i-1][0]));
    return out.copy(s[s.length-1][1]);
  }
  // Vertex colors for the stress map: the inner fibre of the coil carries the peak stress.
  paint(geom,u){
    const pos=geom.attributes.position.array,count=geom.attributes.position.count,ring=geom.parameters.radialSegments+1;
    const col=new Float32Array(count*3),c=new THREE.Color(),half=this.p.d/2,torsion=this.p.type==='torsion';
    for(let i=0;i<count;i+=ring){
      let cx=0,cz=0;
      for(let j=0;j<ring-1;j++){cx+=pos[(i+j)*3];cz+=pos[(i+j)*3+2];}
      cx/=ring-1;cz/=ring-1;
      const len=Math.hypot(cx,cz)||1,ix=-cx/len,iz=-cz/len;
      for(let j=0;j<ring;j++){
        const k=(i+j)*3,dot=((pos[k]-cx)*ix+(pos[k+2]-cz)*iz)/half;
        const local=u==null?0:torsion?u*Math.abs(dot)*(dot>0?1:.78):u*(.85+.15*dot);
        this.ramp(local,c);col[k]=c.r;col[k+1]=c.g;col[k+2]=c.b;
      }
    }
    geom.setAttribute('color',new THREE.BufferAttribute(col,3));
  }
  updateLegend(){
    const u=this.renderer?this.utilization(this.fraction):null,on=u!=null;
    this.panel?.classList.toggle('stress-on',on);
    const left=on?(Math.min(1,u/1.25)*100).toFixed(2)+'%':'0',stress=on?(this.p.type==='torsion'?'σ ':'τ ')+SpringModel.fmt(u*this.r.limit,0)+' MPa · ':'',pct=on?SpringModel.fmt(u*100,0)+' %':'';
    for(const L of this.legends){
      L.box.classList.toggle('visible',on);L.box.classList.toggle('hot',on&&u>=1);
      if(!on)continue;
      L.marker.style.left=left;if(L.stress)L.stress.textContent=stress;L.pct.textContent=pct;
    }
  }
  // Orange arrow for the applied force, or a curved arrow for the applied moment.
  loadMarker(height,diameter,angle,f){
    const head=this.loadHead,body=this.loadBody;if(!head)return;
    const show=f>.001&&!!this.r?.compatible;head.visible=body.visible=show;this.loadAnchor=null;
    if(!show)return;
    const {type,D,d}=this.p,u=Math.max(this.baseWidth,this.rest*.6),g=Math.min(1,f/.1),hr=u*.04*g+.001,hh=u*.085;
    head.scale.set(hr,hh,hr);
    if(type==='torsion'){
      // A wide arc reads as a moment from any view; its head follows the loaded arm.
      const R=Math.hypot(diameter/2,.9*D)+u*.06,y=height+d*1.4,end=angle+Math.atan2(.9*D,diameter/2);
      const sweep=2.4*g,from=end-sweep,tx=-Math.sin(end),tz=Math.cos(end);
      body.geometry.dispose();body.geometry=new THREE.TorusGeometry(R,u*.013,10,Math.max(12,Math.round(sweep*28)),sweep);
      body.geometry.rotateX(Math.PI/2);body.rotation.set(0,-from,0);body.position.set(0,y,0);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(tx,0,tz));
      head.position.set(R*Math.cos(end)+tx*hh/2,y,R*Math.sin(end)+tz*hh/2);
      this.loadAnchor=[R*Math.cos(from),y,R*Math.sin(from)];
    }else if(type==='compression'){
      const tip=height+this.baseWidth*.095,len=u*(.12+.16*Math.min(1,f));
      head.rotation.set(Math.PI,0,0);head.position.set(0,tip+hh/2,0);
      body.scale.set(u*.014,len,u*.014);body.position.set(0,tip+hh+len/2,0);
      this.loadAnchor=[0,tip+hh+len,0];
    }else{
      const base=height+D*.11,len=u*(.1+.16*Math.min(1,f));
      body.scale.set(u*.012,len,u*.012);body.position.set(0,base+len/2,0);
      head.rotation.set(0,0,0);head.position.set(0,base+len+hh/2,0);
      this.loadAnchor=[0,base+len+hh,0];
    }
  }
  setLoad(fraction){
    this.fraction=fraction;this.jitter=0;this.flash=0;delete this.fx.settle;delete this.fx.impact;
    if(this.renderer){this.group.position.set(0,0,0);this.mats.coil.emissiveIntensity=0;this.updateCoil();}
    this.draw();
  }
  // End-of-test feedback: a damped settle when the load is reached, a jolt and red flash at a physical limit.
  impact(kind){
    if(this.reduced||!this.renderer)return;
    this.fx[kind==='limit'?'impact':'settle']=performance.now();this.wake();
  }
  setView(mode,zoom){
    this.view=mode;this.spin=null;
    const goal={azimuth:mode==='front'?0:.62,elevation:mode==='front'?.012:mode==='top'?Math.PI/2-.001:.255,zoom:zoom??this.goal?.zoom??this.zoom};
    const tau=Math.PI*2;this.azimuth=goal.azimuth+(((this.azimuth-goal.azimuth)%tau+tau*1.5)%tau-Math.PI);
    this.animateTo(goal);
  }
  scale(step){
    const g=this.goal||this;
    this.animateTo({azimuth:g.azimuth,elevation:g.elevation,zoom:Math.max(.55,Math.min(1.8,g.zoom*step))});
  }
  fit(){this.setView('iso',1);}
  animateTo(goal){
    if(this.reduced){Object.assign(this,goal);this.goal=null;this.draw();return;}
    this.goal=goal;this.wake();
  }
  wake(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.tick(t));}
  tick(now){
    this.raf=0;const dt=this.last?Math.min(.05,(now-this.last)/1000):1/60;this.last=now;
    let busy=false,rebuild=false;const fx=this.fx;
    if(this.goal){
      const k=1-Math.exp(-dt*10);let moving=false;
      for(const key of ['azimuth','elevation','zoom']){
        const diff=this.goal[key]-this[key];
        if(Math.abs(diff)>1e-4){this[key]+=diff*k;moving=true;}else this[key]=this.goal[key];
      }
      if(moving)busy=true;else this.goal=null;
    }
    if(this.spin&&!this.pointer){
      this.azimuth-=this.spin[0]*dt;this.elevation=this.clampElevation(this.elevation+this.spin[1]*dt);
      const decay=Math.exp(-dt*4.2);this.spin=[this.spin[0]*decay,this.spin[1]*decay];
      if(Math.hypot(...this.spin)<.03)this.spin=null;else busy=true;
    }
    if(fx.settle){
      const t=(now-fx.settle)/1000;rebuild=true;
      if(t>1.6){delete fx.settle;this.jitter=0;}
      else{this.jitter=.045*Math.exp(-3.2*t)*Math.sin(t*2*Math.PI*2.2);busy=true;}
    }
    if(fx.impact){
      const t=(now-fx.impact)/1000;
      if(t>1.5){delete fx.impact;this.flash=0;this.group.position.set(0,0,0);}
      else{
        const s=Math.exp(-7*t)*Math.sin(t*2*Math.PI*14)*this.baseWidth*.012;
        this.group.position.set(s,0,s*.4);this.flash=Math.exp(-2.4*t)*(.55+.45*Math.cos(t*2*Math.PI*2.6));busy=true;
      }
      this.mats.coil.emissiveIntensity=this.flash*.42;
    }
    if(fx.intro){
      const t=Math.min(1,(now-fx.intro)/480),e=1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
      this.group.scale.setScalar(.9+.1*e);this.overlayAlpha=Math.min(1,t*1.4);
      if(t>=1){delete fx.intro;this.group.scale.setScalar(1);this.overlayAlpha=1;}else busy=true;
    }
    if(rebuild&&this.renderer)this.updateCoil();
    this.draw();
    if(busy)this.wake();else this.last=0;
  }
  draw(){
    const w=this.host.clientWidth,h=this.host.clientHeight;if(!this.p||!w||!h)return;
    const {type,D}=this.p,rest=this.rest,bw=this.baseWidth;
    const displayedHeight=type==='extension'?Math.max(rest,this.dims().height/1.18):rest;
    const baseSpan=Math.max(displayedHeight*(type==='extension'?1.55:1.26)+bw*.37,bw*(type==='torsion'?1.65:1.05));
    const span=Math.max(baseSpan,(bw*2.3)*h/w)/this.zoom;
    const targetY=displayedHeight*(type==='extension'?.59:.49);
    if(this.renderer){
      const camera=this.camera,aspect=w/h;
      this.renderer.setSize(w,h,false);camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;
      camera.position.set(Math.sin(this.azimuth)*Math.cos(this.elevation)*800,targetY+Math.sin(this.elevation)*800,Math.cos(this.azimuth)*Math.cos(this.elevation)*800);
      camera.lookAt(0,targetY,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();this.renderer.render(this.scene,camera);
    }else this.fallbackDraw(w,h,span,targetY);
    this.annotations(w,h,span,targetY);
  }
  project(x,y,z,w,h,span,cy){
    const ca=Math.cos(this.azimuth),sa=Math.sin(this.azimuth),ce=Math.cos(this.elevation),se=Math.sin(this.elevation),scale=h/span;
    return [w/2+(x*ca-z*sa)*scale,h/2-((y-cy)*ce-(x*sa+z*ca)*se)*scale];
  }
  context(canvas,w,h){
    const ratio=Math.min(2,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
    const c=canvas.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);return c;
  }
  annotations(w,h,span,cy){
    const c=this.context(this.overlay,w,h),{type}=this.p,scale=h/span;
    if(this.elevation>1.2)return;
    c.globalAlpha=this.overlayAlpha;
    // Geometry follows the animated spring; the printed values stay at the nominal load.
    const {height,diameter}=this.dims(this.shown()),nominal=this.dims();
    const [cx,top]=this.project(0,height,0,w,h,span,cy),[,bottom]=this.project(0,0,0,w,h,span,cy);
    const rad=diameter*scale/2,wire=this.p.d*scale/2;
    const line=(x1,y1,x2,y2)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
    const tag=(x,y,label,accent)=>{
      c.save();c.font='500 11px Consolas, monospace';
      const width=c.measureText(label).width+14,hgt=17;
      c.beginPath();if(c.roundRect)c.roundRect(x-width/2,y-hgt/2,width,hgt,4);else c.rect(x-width/2,y-hgt/2,width,hgt);
      c.fillStyle=accent?'#fff3ea':'#f5f8fdf2';c.fill();c.strokeStyle=accent?'#f4b893':'#d9e2ee';c.lineWidth=1;c.stroke();
      c.fillStyle=accent?'#b14e17':'#586d89';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y+.5);c.restore();
      return width;
    };
    c.strokeStyle='#8297b3';c.lineWidth=.9;
    if(type==='compression'){
      const x=Math.min(w-46,cx+rad+wire+Math.max(22,w*.054));
      c.setLineDash([3,3]);line(cx+rad+wire+2,top,x+7,top);line(cx+rad+wire+2,bottom,x+7,bottom);c.setLineDash([]);
      line(x,top,x,bottom);
      c.fillStyle='#8397b1';for(const [y,a] of [[top,1],[bottom,-1]]){c.beginPath();c.moveTo(x,y);c.lineTo(x-2.7,y+6*a);c.lineTo(x+2.7,y+6*a);c.fill();}
      tag(x,(top+bottom)/2,(this.fraction?'L':'L₀')+' = '+SpringModel.fmt(nominal.height,1)+' mm');
    }
    const yy=top+(bottom-top)*.26,x0=cx-rad*.88,xx=Math.max(45,x0-33);
    line(x0,yy,xx,yy-17);line(xx,yy-17,xx-29,yy-17);
    c.fillStyle='#58759c';c.beginPath();c.arc(x0,yy,2,0,2*Math.PI);c.fill();
    tag(Math.max(43,xx-11),yy-26,'Ø '+SpringModel.fmt(nominal.diameter,1)+' mm');
    if(this.fraction>0&&this.renderer&&this.loadAnchor){
      const [ax,ay]=this.project(...this.loadAnchor,w,h,span,cy),load=this.s.load*this.fraction;
      const label=type==='torsion'?'M = '+SpringModel.fmt(load/1000,2)+' N·m':'F = '+SpringModel.fmt(load,0)+' N';
      c.save();c.font='500 11px Consolas, monospace';const width=c.measureText(label).width+14;c.restore();
      // Torsion: under the arc tail. Forces: left of the arrow while the legend sits top right (wide viewer),
      // right of it once the legend moves to the footer (narrow viewer, see @container in style.css).
      if(type==='torsion')tag(Math.max(width/2+6,Math.min(w-width/2-6,ax)),ay+20,label,true);
      else if(w>468)tag(Math.max(width/2+6,ax-width/2-10),ay+6,label,true);
      else tag(Math.min(w-width/2-6,ax+width/2+10),ay+6,label,true);
    }else if(this.fraction>0&&type!=='torsion'){
      const dir=type==='compression'?1:-1,base=top-this.baseWidth*.13*scale;
      c.strokeStyle='#215bc8';c.lineWidth=2;const y=dir>0?base:base-18;
      line(cx,dir>0?y-17:y+17,cx,y);line(cx,y,cx-3,y-dir*5);line(cx,y,cx+3,y-dir*5);
    }
  }
  fallbackDraw(w,h,span,cy){
    const c=this.context(this.fallback,w,h),s=h/span,{height,diameter,angle}=this.dims(),bw=this.baseWidth,d=this.p.d;
    const proj=(x,y,z)=>this.project(x,y,z,w,h,span,cy);
    const poly=(pts,fill)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();};
    const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],face=corners.map(([x,z])=>proj(x*bw,-.04*bw,z*bw));
    const shadow=c.createRadialGradient(w/2,face[2][1],0,w/2,face[2][1],bw*s);shadow.addColorStop(0,'#4b64882b');shadow.addColorStop(1,'#4b648800');c.fillStyle=shadow;c.beginPath();c.ellipse(w/2,face[2][1],bw*s*.9,bw*s*.19,0,0,7);c.fill();
    for(let i=0;i<4;i++){const j=(i+1)%4;poly([face[i],face[j],[face[j][0],face[j][1]+bw*s*.09],[face[i][0],face[i][1]+bw*s*.09]],i%2?'#647282':'#7f8c9b');}
    poly(face,'#bec8d3');
    for(const [x,z] of corners){const [u,v]=proj(x*bw*.79,-.04*bw,z*bw*.79);c.fillStyle='#536071';c.beginPath();c.ellipse(u,v,bw*s*.052,bw*s*.021,0,0,7);c.fill();}
    const disk=(y,rad,thick)=>{const [u,v]=proj(0,y,0),ry=Math.max(2,rad*s*Math.sin(this.elevation));c.fillStyle='#7b8797';c.beginPath();c.ellipse(u,v+thick*s,rad*s,ry,0,0,7);c.fill();c.fillRect(u-rad*s,v,rad*s*2,thick*s);const g=c.createLinearGradient(u-rad*s,v,u+rad*s,v);g.addColorStop(0,'#b1becc');g.addColorStop(.45,'#e6ebef');g.addColorStop(1,'#a3adba');c.fillStyle=g;c.beginPath();c.ellipse(u,v,rad*s,ry,0,0,7);c.fill();};
    disk(0,diameter*.56,d*.42);
    const pts=this.linePoints(height,diameter,angle);
    const segs=pts.slice(1).map((p,i)=>({a:proj(...pts[i]),b:proj(...p),z:(p[0]*Math.sin(this.azimuth)+p[2]*Math.cos(this.azimuth))*Math.cos(this.elevation)+p[1]*Math.sin(this.elevation)})).sort((a,b)=>a.z-b.z);
    c.lineCap='round';
    for(const {a,b} of segs){for(const [frac,off,col] of [[1,0,'#123983'],[.8,-.06,'#1652ae'],[.56,-.14,'#3874d7'],[.22,-.25,'#78aafa']]){c.strokeStyle=col;c.lineWidth=d*s*frac;c.beginPath();c.moveTo(a[0],a[1]+off*d*s);c.lineTo(b[0],b[1]+off*d*s);c.stroke();}}
    if(this.p.type==='compression')disk(height+d*.52,diameter*.58,d*.5);
  }
}
