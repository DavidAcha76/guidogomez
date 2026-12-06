const SpringModel = (() => {
  const types = {compression:'Compresión', extension:'Extensión', torsion:'Torsión'};
  // E and G in MPa. Strength estimates use d in mm within the stated teaching range.
  const materials = {
    chrome:{name:'Acero al cromo-silicio',grade:'A401',G:77200,E:203400,A:1974,m:.108,shear:.5,bend:.85},
    music:{name:'Acero de cuerda de piano',grade:'A228',G:79300,E:203400,A:2211,m:.145,shear:.45,bend:.78},
    inox:{name:'Acero inoxidable 302',grade:'A313',G:69000,E:193000,A:1867,m:.146,shear:.35,bend:.61}
  };
  const scenarios = [
    {id:'suspension',title:'Suspensión de vehículo',desc:'Una rueda de un vehículo ligero transmite una carga vertical a su suspensión guiada.',type:'compression',load:1200,travel:[18,25],safety:1.5,icon:'gauge',d:8,D:48,N:6,L:120,Fi:10,shaft:12},
    {id:'retorno',title:'Retorno de un carro',desc:'Un cable tira del carro de una máquina. El resorte debe estirarse y devolverlo a su posición inicial.',type:'extension',load:70,travel:[6,11],safety:1.5,icon:'machine',d:3,D:20,N:12,L:65,Fi:10,shaft:8},
    {id:'bisagra',title:'Bisagra de una tapa',desc:'El peso de una tapa produce un momento sobre su eje. El resorte debe controlar el giro de apertura.',type:'torsion',load:1500,travel:[30,45],safety:1.5,icon:'hinge',d:3,D:22,N:5,L:49,Fi:8,shaft:15}
  ];
  const fields = {
    d:{label:'Diámetro del alambre',symbol:'d',min:1.6,max:9.5,step:.1,unit:'mm'},
    D:{label:'Diámetro medio',symbol:'D',min:8,max:90,step:.5,unit:'mm'},
    N:{label:'Espiras activas',symbol:'Nₐ',min:3,max:18,step:1,unit:''},
    L:{label:'Longitud libre',symbol:'L₀',min:25,max:200,step:1,unit:'mm'},
    Fi:{label:'Tensión inicial',symbol:'Fᵢ',min:0,max:80,step:1,unit:'N'},
    shaft:{label:'Diámetro del eje',symbol:'Dₑ',min:2,max:55,step:.5,unit:'mm'}
  };
  function keys(type){return ['d','D','N',type==='compression'?'L':type==='extension'?'Fi':'shaft'];}
  function defaults(s,type=s.type){return {type,material:'chrome',d:s.d,D:s.D,N:s.N,L:s.L,Fi:s.Fi,shaft:s.shaft};}
  function validate(p){
    if(!p || !types[p.type] || !materials[p.material])return 'Selecciona un tipo de resorte y un material.';
    for(const key of keys(p.type)){
      const f=fields[key],v=p[key];
      if(!Number.isFinite(v)||v<f.min||v>f.max||Math.abs((v-f.min)/f.step-Math.round((v-f.min)/f.step))>1e-6)return f.label+' debe estar entre '+f.min.toLocaleString('es')+' y '+f.max.toLocaleString('es')+' '+f.unit+', con incrementos de '+f.step.toLocaleString('es')+'.';
    }
    if(p.D<=p.d)return 'El diámetro medio debe superar al diámetro del alambre.';
    if(p.type==='compression'&&p.L<(p.N+2)*p.d)return 'La longitud libre es menor que la altura sólida de '+fmt((p.N+2)*p.d,1)+' mm. Aumenta la longitud o reduce las espiras o el diámetro del alambre.';
    return '';
  }
  const fmt=(x,n=1)=>Number.isFinite(x)?x.toLocaleString('es-BO',{maximumFractionDigits:n,minimumFractionDigits:0}):'—';
  function evaluate(p,s) {
    const error=validate(p);if(error)return {error};
    const {d,D,N,type}=p,mat=materials[p.material],C=D/d,T=type==='torsion',ext=type==='extension';
    const k=T?mat.E*d**4/(64*D*N):mat.G*d**4/(8*D**3*N);
    const limit=(T?mat.bend:mat.shear)*mat.A/d**mat.m;
    const correction=T?(4*C*C-C-1)/(4*C*(C-1)):(4*C-1)/(4*C-4)+.615/C;
    const checks=[];
    function check(name,pass,detail){checks.push({name,pass,detail});}
    const compatible=type===s.type;
    check('Tipo de resorte',compatible,compatible?'El montaje admite la dirección de carga elegida.':'Este montaje requiere '+types[s.type].toLowerCase()+'. Revisa la dirección de la carga y el movimiento de los apoyos.');
    check('Índice del resorte',C>=4&&C<=12,'C = D/d = '+fmt(C,2)+'. El intervalo de diseño de este laboratorio es de 4 a 12.');
    const out={k,C,limit,correction,checks,compatible,T,stop:0};
    if(!compatible)return {...out,pass:false};
    const F=s.load,extensionLoad=Math.max(0,F-(ext?p.Fi:0));
    const elastic=T?F/k:extensionLoad/k;
    const disp=T?elastic*180/Math.PI:elastic;
    // Close-wound extension bodies retain their formation stress while coils remain closed.
    const stress=T?correction*32*F/(Math.PI*d**3):correction*8*(ext?Math.max(F,p.Fi):F)*D/(Math.PI*d**3);
    const safety=limit/stress;
    let stop=Math.min(1,safety);
    if(type==='compression'){
      const solid=(N+2)*d,capacity=p.L-solid;
      const helix=Math.atan((p.L-2*d)/(N*Math.PI*D))*180/Math.PI;
      check('Ángulo de hélice',helix>0&&helix<=12,'Ángulo aproximado '+fmt(helix)+'°. El modelo de espiras cerradas admite hasta 12° en este ejercicio.');
      check('Reserva entre espiras',capacity>=1.15*disp,'Altura sólida '+fmt(solid)+' mm. Carrera disponible '+fmt(capacity)+' mm. Se requieren '+fmt(1.15*disp)+' mm con una reserva del 15 %.');
      stop=Math.min(stop,Math.max(0,capacity)/disp);
    }else if(T){
      const loadedD=D*N/(N+elastic/(2*Math.PI));
      const gap=loadedD-d-p.shaft;
      check('Holgura sobre el eje',gap>=.5,'Holgura diametral bajo carga '+fmt(gap,2)+' mm. La bisagra exige al menos 0,5 mm.');
      const contact=2*Math.PI*N*(D/(p.shaft+d)-1);
      stop=Math.min(stop,Math.max(0,contact)/elastic);
    }else{
      check('Separación de espiras',F>p.Fi,'La carga de '+fmt(F)+' N debe superar la tensión inicial de '+fmt(p.Fi)+' N para abrir el cuerpo.');
      if(correction*8*p.Fi*D/(Math.PI*d**3)>limit)stop=0;
    }
    const unit=T?'°':' mm';
    check(T?'Giro de trabajo':'Recorrido de trabajo',disp>=s.travel[0]&&disp<=s.travel[1],'Predicción elástica '+fmt(disp,2)+unit+'. El mecanismo requiere entre '+s.travel[0]+' y '+s.travel[1]+unit+'. '+(disp<s.travel[0]?'Reduce la rigidez para aumentar el recorrido.':disp>s.travel[1]?'Aumenta la rigidez para reducir el recorrido.':'El recorrido queda dentro del intervalo.'));
    check('Seguridad estática',safety>=s.safety,'n = '+fmt(safety,2)+' frente al mínimo de '+fmt(s.safety)+'. '+(safety<1?'La carga solicitada supera el límite elástico estimado.':safety<s.safety?'El esfuerzo deja una reserva insuficiente.':'El esfuerzo se mantiene dentro del margen requerido.'));
    return {...out,elastic,disp,stress,safety,pass:checks.every(c=>c.pass),stop:Math.max(0,Math.min(1,stop))};
  }
  return {types,materials,scenarios,fields,keys,defaults,validate,evaluate,fmt};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SpringModel;
