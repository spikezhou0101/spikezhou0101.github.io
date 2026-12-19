import * as T from './assets/three.module.js?v=ce1fa418de16';
const pi=Math.PI,up=new T.Vector3(0,1,0);
const ice=0xe2f7ff, snow=0xfcfeff, gray=0x62769c, metal=0x344571, navy=0x151c44,
      orange=0xff6025,yellow=0xffbd22,coral=0xff4860,sea=0x00b9df,sky=0x61efff;
const palette=new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x27313e,flatShading:false});
// Merge the little toy parts by model to keep a single draw call per landmark.
function workshop(){
 const root=new T.Group();let base=root;
 const element=(geometry,col,x,y,z)=>{
  const mesh=new T.Mesh(geometry,palette);
  mesh.position.set(x,y,z);mesh.userData.tint=new T.Color(col);
  base.add(mesh);return mesh;
 };
 const box=(x,y,z,w,h,d,c)=>element(new T.BoxGeometry(w,h,d),c,x,y,z);
 const tube=(x,y,z,top,bottom,h,c,n=12)=>element(new T.CylinderGeometry(top,bottom,h,n),c,x,y,z);
 const ball=(x,y,z,a,b,c,tint)=>{const o=element(new T.SphereGeometry(1,14,10),tint,x,y,z);o.scale.set(a,b,c);return o};
 const rock=(x,y,z,a,b,c,tint)=>{const o=element(new T.DodecahedronGeometry(1,0),tint,x,y,z);o.scale.set(a,b,c);return o};
 function site(x,y,z,size=1,alt=1){
   const normal=new T.Vector3(x,y,z).normalize();
   base=new T.Group();base.position.copy(normal).multiplyScalar(alt);base.quaternion.setFromUnitVectors(up,normal);
   base.scale.setScalar(size);root.add(base);
 }
 function finish(){
  const positions=[],normals=[],colors=[];
  root.updateMatrixWorld();
  root.traverse(obj=>{
   if(!obj.isMesh)return;
   const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry;
   geo.applyMatrix4(obj.matrixWorld);
   const a=geo.attributes,c=obj.userData.tint;
   positions.push(...a.position.array);normals.push(...a.normal.array);
   for(let i=0;i<a.position.count;i++)colors.push(c.r,c.g,c.b);
   geo.dispose();obj.geometry.dispose()
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(geo,palette);
 }
 return {box,tube,ball,rock,site,finish}
}
export function landmarks(id){
 const {box,tube,ball,rock,site,finish}=workshop();
 function tree(x,y,z,s){
   tube(x,y+.075*s,z,.029*s,.039*s,.18*s,0x91532f,7);
   tube(x,y+.194*s,z,0,.122*s,.27*s,0x06856d,8);
   tube(x,y+.28*s,z,0,.093*s,.221*s,0x5adb66,8)
 }
 function cloud(){ball(0,0,0,.26,.07,.1,ice);ball(-.06,.038,0,.108,.088,.114,snow);ball(.069,.03,0,.08,.071,.102,snow)}
 function beacon(x,y,z){
   tube(x,y+.12,z,.013,.013,.27,navy);ball(x,y+.255,z,.037,.037,.037,coral)
 }
 function crystal(x,z,h,r,c,angle=0){
   const part=tube(x,h*.4,z,r,r*.86,h*.85,c,5);part.rotation.z=angle;
   const cap=tube(x-Math.sin(angle)*.55*h,.94*h-.54*h*(1-Math.cos(angle)),z,0,r,.25*h,ice,5);
   cap.rotation.z=angle;
 }
 function ridge(c1,c2){
   for(const [x,y,z,k] of [[-.82,.36,.1,.25],[.94,.05,0,.21],[-.5,-.69,.25,.155],[.18,-.6,.86,.14],[-.26,.43,.94,.087],[.93,-.47,.08,.085]]){
    site(x,y,z);rock(0,0,0,k,k*.47,k*.86,c1);rock(k*.66,0,.02,k*.53,k*.4,k*.53,c2);
   }
 }
 function dish(){
    tube(0,.068,0,.098,.16,.2,navy);
    tube(0,.19,0,.057,.08,.19,ice);
    tube(0,.24,0,.086,.09,.059,orange);
    const a=.50,dx=-Math.sin(a),dy=Math.cos(a);
    for(const [p,r1,r2,h,c] of [[0,.16,.09,.09,gray],[.059,.29,.16,.09,ice],[.12,.315,.29,.04,snow],[.145,.277,.277,.012,sea],[.215,.016,.022,.19,navy]]){
      tube(p*dx,.316+p*dy,0,r1,r2,h,c,24).rotation.z=a
    }
    ball(dx*.323,.316+dy*.323,0,.044,.044,.044,orange);
 }
 if(id===0){
   for(const [x,y,z,s] of [[-.52,.94,.14,.97],[.85,.28,.38,.69],[-.64,-.49,.57,.62],[.21,-.67,.75,.57]]){
    site(x,y,z,s,.989);
    ball(0,-.025,0,.355,.101,.31,0x4fdc7b);
    tree(-.12,.05,0,.93);tree(.095,.05,.09,.7);
   }
   site(.18,.965,.16,1.12,.99);
   ball(0,0,0,.35,.081,.29,0x80df68);
   box(.002,.16,0,.275,.206,.22,0xfff3ca);
   tube(0,.31,0,0,.239,.19,0xff5534,4).rotation.y=pi/4;
   box(-.038,.131,.116,.084,.147,.021,0x523574);
   box(.069,.175,.116,.066,.061,.016,sea);
   box(.102,.351,-.054,.046,.168,.051,0x972435);
   tree(.235,.044,0,.7);
   for(const [x,y,z,s] of [[-.87,.27,.69,.95],[.56,.56,.78,.81],[.4,-.43,.85,.64],[-.72,-.1,.6,.46]]){site(x,y,z,s,1.1);cloud()}
 }else if(id===1){
   ridge(0x11b4ab,0x40ffcc);
   for(const [x,y,z,s] of [[-.45,.91,.07,1.26],[.66,.72,.36,.82],[-.91,-.38,.28,.74],[.11,-.54,.83,.57],[.86,-.42,.37,.66],[-.22,.41,.91,.68]]){
    site(x,y,z,s,.976);
    crystal(0,0,.49,.113,0x30ffee,-.11);crystal(-.134,.075,.29,.08,0x279fd6,.41);crystal(.151,.08,.32,.088,0x91f4fe,-.39);
   }
 }else if(id===2){
   ridge(0xd35242,0xff975d);
   site(-.09,.98,.10,1.02,.99);
   for(let i=-2;i<=2;i++){
     const h=[.14,.236,.492,.236,.14][i+2],x=i*.144;
     box(x,h*.44,0,.15,h,.185,0xffd187);
     box(x,h-.022,0,.157,.048,.198,0xdc394b);
     for(let j=.06;j<h-.05;j+=.091)box(x,j,.095,.079,.046,.014,metal)
   }
   tube(0,.545,0,0,.124,.214,0xe3344d,4).rotation.y=pi/4;
   tube(0,.673,0,.007,.012,.15,yellow);
   box(.071,.73,0,.146,.075,.024,coral);
   for(const [x,y,s] of [[.61,.824,.73],[-.62,.76,.61]]){
    site(x,y,.17,s,.97);box(0,.114,0,.16,.36,.18,0xffdc91);tube(0,.364,0,0,.162,.211,coral,4).rotation.y=pi/4
   }
 }else if(id===3){
   site(.26,.94,.23,.79);
   tube(0,.034,0,.241,.26,.093,metal,16);tube(0,.116,0,.199,.204,.124,snow);
   tube(0,.165,0,.217,.218,.04,orange);
   ball(0,.192,0,.172,.155,.174,0x2277b3);
   ball(-.061,.244,.134,.041,.028,.024,ice);beacon(.177,.133,0);
 }else if(id===4){
   for(const [x,y,z,s] of [[-.43,.91,.09,1.13],[.32,.88,.31,.79],[-.95,-.4,.23,.66]]){
    site(x,y,z,s,.98);
    tube(0,.003,0,.257,.23,.076,metal);
    for(let j=-1;j<=1;j++){
     const x=.149*j,h=j===0?.446:j<0?.276:.21;
     box(x,h*.51,0,.137,h,.135,j===0?0x7770cc:0xddd2ff);
     box(x,h+.011,0,.137,.045,.14,navy);
     for(let k=.082;k<h-.011;k+=.081)box(x,k,.072,.099,.033,.012,j===1?yellow:sky)
    }
    beacon(0,.419,0)
   }
   site(.95,.24,.45,.57);dish();
 }else if(id===5){
   // A little snowy mountain range, with a chequered race marshal's flag.
   for(const [x,y,z,h,r] of [[-.38,.94,.05,.46,.281],[.02,1,-.09,.61,.358],[.38,.88,.13,.33,.242],
                              [-.73,.48,-.51,.29,.24],[.37,-.83,-.48,.21,.18]]){
     site(x,y,z,1,.951);
     tube(0,h*.49,0,.01,r,h,0x6592dd,6);
     tube(0,h*.778,0,0,r*.515,h*.487,snow,6);
   }
   site(.15,.94,.03,1,1.29);
   tube(0,.225,0,.017,.017,.544,navy);
   ball(0,.5,0,.033,.033,.033,yellow);
   for(let j=0;j<3;j++)for(let i=0;i<5;i++){
     box(.052+i*.08,.437-j*.078,-.032*Math.sin(i*1.7),.084,.081,.024,(i+j)%2===0?navy:snow);
   }
   for(const [x,y,z,k] of [[-.78,.521,.34,.86],[.69,.57,.58,.87],[-.57,-.67,.63,.71],
       [.31,-.78,.579,.57],[.08,.55,.83,.45],[-.35,.68,-.63,.66]]){
     site(x,y,z,k,.987);
     ball(0,-.01,.02,.317,.057,.197,snow);tree(-.128,.04,0,.89);tree(.097,.042,.037,1.2);
   }
 }
 return finish()
}

export function floating(kind){
 const {tube,box,ball,rock,finish}=workshop();
 if(kind==='probe'){
   box(0,0,0,.61,.58,.61,orange);
   tube(0,0,0,.31,.31,.52,yellow,8).rotation.z=pi*.5;
   tube(0,.36,0,.19,.08,.22,snow);tube(0,.49,0,.025,.025,.18,navy);ball(0,.61,0,.073,.073,.073,coral);
   for(const d of [-1,1]){
     box(d*.47,0,0,.37,.08,.08,gray);
     box(d*.86,0,0,.68,.51,.086,ice);
     for(let i=-1;i<2;i++)for(let j=-1;j<2;j+=2)box(d*.86+i*.205,j*.113,0,.184,.206,.121,i===1?0x3450b0:0x296ad1);
   }
   tube(0,-.33,0,.12,.22,.18,metal);
 } else if(kind==='crate'){
   box(0,0,0,1.14,1.14,1.14,0xff921e);
   for(const x of [-.47,.47])for(const y of [-.47,.47]){
    box(x,y,0,.21,.21,1.21,metal);box(x,0,y,.21,1.21,.21,metal);box(0,x,y,1.21,.21,.21,metal);
   }
   for(const d of [-1,1]){
    box(0,0,d*.585,.76,.13,.036,ice).rotation.z=pi/4;
    box(0,0,d*.585,.76,.13,.039,ice).rotation.z=-pi/4;
    box(d*.578,0,0,.039,.21,.77,yellow)
   }
 } else if(kind==='bot'){
   ball(0,.08,0,.623,.545,.56,ice);ball(0,.077,.36,.551,.397,.301,navy);
   for(const x of [-1,1]){
     ball(x*.18,.103,.639,.069,.131,.045,sky);
     ball(x*.62,.001,0,.139,.251,.242,orange);ball(x*.388,-.49,0,.143,.233,.159,gray);
   }
   tube(0,.64,0,.023,.038,.35,gray);ball(0,.862,0,.122,.122,.122,yellow)
 } else {
   rock(0,0,0,.81,.74,.79,0x8986a9);rock(.34,-.17,.22,.535,.479,.433,0x635f88);
   rock(-.153,.23,.56,.25,.188,.12,0x514a72);
   rock(-.27,.546,-.036,.35,.208,.28,0xb4a7b6);
   for(const [x,y,z,s] of [[.42,.23,.54,.154],[-.43,.13,.58,.19],[.11,-.51,.53,.12],[.14,.61,-.38,.13],[-.66,-.15,-.07,.15],[-.09,.11,-.77,.126]]){
     rock(x,y,z,s,s*.71,s*.7,0x676485);
     rock(x-.02,y+.03,z+.019,s*.72,s*.58,s*.66,0x494364);
   }
   if(kind==='ore'){
     tube(-.18,.72,.13,.146,.196,.55,0x22d8e0,5).rotation.z=.26;
     tube(-.26,1.049,.13,0,.146,.188,sky,5).rotation.z=.26
   }
 }
 return finish()
}
// This little original open-wheel car follows the track on the ice world.
export function formulaCar(){
 const {box,tube,ball,finish}=workshop();
 box(0,.06,0,.331,.064,.159,orange);
 box(.136,.067,0,.176,.048,.076,coral);
 box(.211,.041,0,.067,.032,.271,navy);
 box(-.157,.146,0,.065,.028,.23,coral);
 box(-.154,.091,0,.03,.091,.142,navy);
 ball(-.045,.11,0,.088,.063,.072,snow);
 ball(-.026,.14,0,.052,.046,.052,0x164886);
 for(const x of [-.128,.117])for(const z of [-.108,.108]){
   tube(x,.048,z,.065,.065,.068,0x121634,10).rotation.x=pi*.5;
   tube(x,.048,z,.033,.033,.074,yellow,8).rotation.x=pi*.5;
 }
 return finish();
}
