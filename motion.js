// A small articulated portrait for this cover. Units are in the drawing's
// 1123 x 794 coordinate system. The print and the navigation stay stationary.
(() => {
  'use strict';
  const wrap = document.querySelector('.cover');
  const stage = document.getElementById('stage');
  const art = document.querySelector('.art');
  const play = document.querySelector('.replay');
  const toggle = document.querySelector('.motion-control');
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  const W=1123, H=794;
  const {PI}=Math;
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const paper=canvas(1,1), background=paper.getContext('2d',{alpha:false});
  const path = d => new Path2D(d);
  const smooth = n => {n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
  const ramp = (t,a,b)=>smooth((t-a)/(b-a));
  const range = (lo,hi)=>lo+(hi-lo)*Math.random();
  let sx,sy,w,h,ox,oy,z,dpi,compact,renderer;
  let still=pref.matches, visible=true, last=null, raf=null;
  // One continuous contour through the jaw, hood and torso. There is no
  // moving cut across the neck. Three texels per unit retain the ink edges.
  const outline=path(`M319 796 Q334 729 353 704 Q365 679 397 641 L405 600
    Q403 581 408 553 Q410 538 446 513 L476 488 L489 465 L506 451
    Q528 425 544 429 C544 421 566 395 580 381 Q594 366 621 376
    L648 385 Q638 369 648 342 L637 339 L635 320 L633 326
    L622 325 Q618 314 630 282 L613 296 Q612 272 642 248
    Q626 245 627 226 L648 232 L669 206 L662 197
    Q696 192 717 204 Q740 193 763 208 Q778 209 790 215.3
    Q815 224 831 239 L847 260 L823 254 Q845 280 843 314
    L840 321 L828 349 Q835 364 826 389 L815 399 L795 407 L778 420 Q797 442 824 452
    L861 502 L860 512 L825 531 L863 559 L884 613
    Q919 726 915 796 Z`);
  const tx=306, ty=174, tw=624, th=620, resolution=3;
  const skin=canvas(tw*resolution,th*resolution);
  const face=canvas(132*resolution,32*resolution);
  const fx=662, fy=312;
  const layers=skin.getContext('2d'), ink=face.getContext('2d');
  function source(ctx,x,y) {
    ctx.setTransform(resolution,0,0,resolution,-x*resolution,-y*resolution);
  }
  function prepare(){
    source(layers,tx,ty);
    layers.save();
    layers.clip(outline);
    layers.drawImage(art,0,0,W,H);
    layers.restore();
    source(ink,fx,fy);
  }
  function line(ctx,d,color='#262423',width=1.7) {
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.stroke(typeof d==='string'?path(d):d);
  }
  function clear(ctx,shape,pad=0) {
    ctx.fillStyle='white'; ctx.fill(shape);
    if(pad) line(ctx,shape,'white',pad);
  }
  function dots(ctx,x0,y0,x1,y1) {
    ctx.fillStyle='#747474';
    ctx.beginPath();
    for(let i=0;i<(y1-y0)/5.2;i++){
      const y=y0+i*5.2;
      for(let x=x1-(i%2)*5.2;x>=x0;x-=10.4){
        if(y<y0+Math.min(68,(x1-x)*.125)) continue;
        ctx.moveTo(x+1.14,y);ctx.arc(x,y,1.14,0,2*PI);
      }
    }
    ctx.fill();
  }
  function paintRoom(){
    const b=background;
    b.setTransform(dpi,0,0,dpi,0,0);
    b.fillStyle='white'; b.fillRect(0,0,w,h);
    b.save(); b.translate(ox,oy); b.scale(z,z);
    b.drawImage(art,0,0,W,H);
    // The printed title bracket moves with the live type on the web.
    b.fillStyle='white'; b.fillRect(0,0,176,440);
    const extra=ox/z, gap=oy/z;
    if(!compact && extra>1){
      b.fillRect(-extra-2,447,extra+157,346);
      dots(b,-extra-1,466,153,709);
      const left=76-extra;
      line(b,'M'+left+' 714H177 M'+left+' 735H177','#464545',1.5);
      dots(b,left+12,738,152,793);
      line(b,'M'+(-extra)+' 793H162','#222',1.9);
    }
    if(!compact && gap>1) {
      // Keep the upper edge of the room flush with a taller browser.
      b.fillStyle='white'; b.fillRect(0,-gap,1123,106+gap);
      b.drawImage(art,860*sx,0,263*sx,106*sy,860,-gap,263,106);
    }
    if(compact) {
      b.fillStyle='white'; b.fillRect(-1,-1,W+2,110);
      if(w/h>=.75) {
        b.drawImage(art,861*sx,0,262*sx,105*sy,(w-ox)/z-236,-oy/z,236,95);
      }
    }
    // Extend only the short background strokes that can be revealed by
    // shifting a shoulder. The rest of the room stays exactly as drawn.
    clear(b,outline,1.8);
    b.fillStyle='#292622';
    b.fill(path('M576 362 L624 353 L624 400 L551 411 L556 401Z'));
    line(b,'M792.4 211L792.5 223 M829 241L836 240 M885 608H861','#393735',1.9);
    line(b,'M463 501L489 481 M389 651L421 651 M382 642H414 M405 558L425 556 M409 567L433 565 M345 714H371 M337 735H362 M880 642H906 M886 655H916','#666',1.3);
    b.restore();
  }
  function layout(){
    w=wrap.clientWidth; h=wrap.clientHeight;
    if(!w||!h)return;
    const ratio=w/h;
    compact=ratio<=1.10;
    dpi=Math.min(window.devicePixelRatio||1,2.3,Math.sqrt(5400000/(w*h)));
    for(const buf of [stage,paper]){
      buf.width=Math.round(w*dpi); buf.height=Math.round(h*dpi);
    }
    z=compact ? (ratio<.75 ? .90*h : Math.max(.88*h,1.10*w))/W : Math.min(w/W,h/H);
    ox=compact ? w/2-W*z*(ratio<.75?.58:.50) : w-W*z;
    oy=h-H*z;
    Object.assign(play.style,{left:(ox+606*z)+'px',top:(oy+189*z)+'px',width:249*z+'px',height:263*z+'px'});
    const width=compact?Math.min(w*.99,h*.55):Math.min(w,h*1.62);
    wrap.style.setProperty('--tw',width+'px');
    wrap.style.setProperty('--inset',compact?(ratio<.75?(w-width)/2:w*.04)+'px':(w-width)*.13+'px');
    paintRoom();
    renderer.resize();
    draw();
  }
  // Separate lid, iris and lash using only original ink. The illuminated
  // side of the pupil stays the same in both eyes, even in three-quarter view.
  const eyeL=path('M668 317L678 315.6L698 315.6L712 323L711 337L674 338L667 332Z');
  const eyeR=path('M742 325L751 319L773 319L791 330L791 342L742 342Z');
  const upper=path('M742 320H790V337 Q787 335 777 330 C769 326 756 325 746 333 L742 334Z');
  const aperture=path('M745 333 Q764 318.8 788 335 L787 339 L745 339Z');
  const iris=path('M754 325 Q763 321 773 325 L773.4 338.8 L752.2 339.4Z');
  function patch(ctx,x,y,width,height){
    ctx.drawImage(art,x*sx,y*sy,width*sx,height*sy,x,y,width,height);
  }
  function eye(left,u,gazeX,gazeY,winking){
    // The wink lifts the lower lid. An ordinary blink mostly lowers the upper one.
    const lift=winking ? 1-u : 0;
    const shut=1-u;
    ink.save();
    ink.clip(left?eyeL:eyeR);
    ink.fillStyle='white'; ink.fillRect(664,314,130,30);
    if(lift<.95){
      ink.save();
      if(left){
        ink.translate(690.2,326.4);
        ink.rotate(.148);
        ink.scale(-.895,.95);
        ink.translate(-765.5,-330);
      }
      if(u>.01){
        // Hide the iris from the top down. Keep its proportions and light direction.
        ink.save();
        ink.clip(aperture);
        ink.beginPath();
        const edge=325.7+9.1*shut-5.8*lift;
        ink.rect(742,edge,48,14.2*u);
        ink.clip();
        ink.translate(763.2+gazeX*(left?-2.65:2.65),331+gazeY*.94);
        if(left){
          ink.rotate(.135);
          ink.scale(-1,1);
        }
        ink.translate(-763.2,-331);
        ink.clip(iris);
        patch(ink,750,324,27,16);
        ink.restore();
      }
      // A single lash travels through the entire blink, including the contact frame.
      ink.translate(765,326+8.1*shut-5.35*lift);
      ink.scale(1,1-.43*shut+.16*lift);
      ink.translate(-765,-326);
      ink.clip(upper);
      patch(ink,741,320,50,18);
      ink.restore();
    }
    // At full squeeze use the original wink, with its two little expression lines.
    if(lift>=.95)patch(ink,667,315.5,44,21);
    ink.restore();
  }
  let inkKey='';
  function paintEyes(p){
    const key=[p.left,p.right,p.eyeX,p.eyeY,+p.winking].map(n=>Math.round(n*150)).join(',');
    if(key===inkKey)return false;
    inkKey=key;
    patch(ink,fx,fy,132,32);
    eye(true,p.left,p.eyeX,p.eyeY,p.winking);
    eye(false,p.right,p.eyeX,p.eyeY);
    return true;
  }

  // Face-local rotations are projected from a rounded cranium. The nose sits
  // ahead of the eyes, ears behind them. Weights meet at the collar bones.
  // Vertices at the hem are pinned, so the printed edge never leaves the page.
  const vertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec2 uv;
    uniform vec2 viewport;
    uniform vec3 placement;
    uniform vec4 bounds;
    uniform bool portrait;
    uniform vec4 face;
    uniform vec4 torso;
    uniform vec4 detail;
    out vec2 tex;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float local(vec2 q,vec2 centre,vec2 radius){
      vec2 a=(q-centre)/radius;
      return exp(-dot(a,a));
    }
    void main(){
      tex=uv;
      if(!portrait){
        gl_Position=vec4(uv.x*2.-1.,1.-2.*uv.y,0.,1.);
        return;
      }
      vec2 q=bounds.xy+bounds.zw*uv;
      float x=q.x,y=q.y;
      float yaw=face.x, pitch=face.y, tilt=face.z, smile=face.w;
      float breath=torso.x, lean=torso.y, lift=torso.z, follow=torso.w;
      vec2 result=q;
      float shoulder=1.-smoothstep(422.,791.,y);
      float inhale=breath*shoulder;
      float rib=local(q,vec2(659,544),vec2(179,140));
      result.y-=inhale*(1.55+1.5*rib)+lift*shoulder;
      result.x+=shoulder*lean+(x-643.)*.006*inhale*rib;
      result.y+=(x-681.)*.008*follow*shoulder;
      float neck=smoothstep(614.,708.,x);
      float boundary=370.+neck*58.;
      float blend=1.-smoothstep(boundary-37.,boundary+34.,y);
      float cheek=local(q,vec2(726,348),vec2(74,86));
      float nose=local(q,vec2(719,356),vec2(16,24));
      vec2 radius=(q-vec2(728,314))/vec2(111,124);
      float shell=1.-dot(radius,radius);
      float depth=71.*sqrt(.5*(shell+sqrt(shell*shell+.0144)))+11.*cheek+13.*nose;
      vec3 rel=vec3(q-vec2(730,332),depth);
      rel.xz=rot(-yaw)*rel.xz;
      rel.yz=rot(-pitch)*rel.yz;
      vec2 turned=rot(tilt)*(rel.xy-vec2(0.,76.))+vec2(730.,408.);
      result+=blend*(turned-q+vec2(yaw*33.,pitch*33.));
      float brow=local(q,vec2(701,306),vec2(23,7))+local(q,vec2(760,309),vec2(23,7));
      result.y-=brow*detail.z;
      float corner=local(q,vec2(696,379),vec2(17,10))+local(q,vec2(757,383),vec2(17,10));
      result.y-=corner*2.85*smile;
      result.x+=(x-726.)*.030*smile*corner;
      result.y-=smile*local(q,vec2(779,348),vec2(21,15))*1.4;
      float bang=local(q,vec2(725,281),vec2(58,28));
      float ends=local(q,vec2(631,247),vec2(28,25))+local(q,vec2(827,277),vec2(18,44));
      result.x+=detail.x*bang+detail.y*ends;
      result.y+=.5*detail.y*local(q,vec2(635,240),vec2(28,17));
      result.x+=detail.w*(local(q,vec2(740,755),vec2(17,70))+.73*local(q,vec2(814,654),vec2(15,52)));
      vec2 xy=(placement.xy+placement.z*result)/viewport;
      gl_Position=vec4(xy.x*2.-1.,1.-2.*xy.y,0.,1.);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec2 tex;
    uniform sampler2D pixels;
    out vec4 colour;
    uniform bool portrait;
    void main(){
      if(!portrait){colour=texture(pixels,tex);return;}
      vec2 dx=dFdx(tex)*.26,dy=dFdy(tex)*.26;
      colour=.25*(texture(pixels,tex-dx-dy)+texture(pixels,tex+dx-dy)
                 +texture(pixels,tex-dx+dy)+texture(pixels,tex+dx+dy));
    }`;
  function surface(gl){
    const prog=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,code);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog,sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const u={};
    for(const k of ['viewport','placement','bounds','portrait','face','torso','detail']){
      u[k]=gl.getUniformLocation(prog,k);
    }
    function geometry(cols,rows){
      const data=[], triangles=[];
      for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
        data.push(x/cols,y/rows);
        if(x<cols && y<rows){
          const a=y*(cols+1)+x,b=a+cols+1;
          triangles.push(a,b,a+1,b,b+1,a+1);
        }
      }
      const mesh=gl.createVertexArray();
      gl.bindVertexArray(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
      return {mesh,count:triangles.length};
    }
    function material(geo){
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
      return {
        bind(){gl.bindTexture(gl.TEXTURE_2D,tex)},
        upload(img){
          gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
        },
        draw(isCharacter){
          gl.uniform1i(u.portrait,isCharacter);
          gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.bindVertexArray(geo.mesh);
          gl.drawElements(gl.TRIANGLES,geo.count,gl.UNSIGNED_SHORT,0);
        }
      };
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const room=material(geometry(1,1)), model=material(geometry(130,144));
    model.upload(skin);
    gl.uniform4f(u.bounds,tx,ty,tw,th);
    return {
      resize(){
        room.upload(paper);
        gl.viewport(0,0,stage.width,stage.height);
        gl.uniform2f(u.viewport,w,h);
        gl.uniform3f(u.placement,ox,oy,z);
      },
      render(p,eyes){
        room.draw(0);
        gl.uniform4f(u.face,p.yaw,p.pitch,p.tilt,p.smile);
        gl.uniform4f(u.torso,p.breath,p.lean,p.lift,p.body);
        gl.uniform4f(u.detail,p.fringe,p.ends,p.brow,p.tie);
        if(eyes){
          // Only the eyelid texture changes. Leave the rest of the ink on the GPU.
          model.bind();
          gl.texSubImage2D(gl.TEXTURE_2D,0,(fx-tx)*resolution,(fy-ty)*resolution,gl.RGBA,gl.UNSIGNED_BYTE,face);
        }
        model.draw(1);
      }
    };
  }
  // Without WebGL the shoulder and jaw share a much smaller motion,
  // anchored at the hem. The original eyelids and gaze still animate.
  function simple(canvas){
    const ctx=canvas.getContext('2d',{alpha:false});
    return {
      resize(){},
      render(p,eyes){
        if(eyes) layers.drawImage(face,fx,fy,132,32);
        ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(paper,0,0);
        ctx.setTransform(z*dpi,0,0,z*dpi,ox*dpi,oy*dpi);
        ctx.translate(0,H);
        const dx=p.lean+p.yaw*42+p.tilt*87;
        const dy=p.pitch*44-p.breath*1.55-p.lift;
        ctx.transform(1,0,-dx/(H-332),1-dy/(H-332),0,0);
        ctx.drawImage(skin,tx,ty-H,tw,th);
      }
    };
  }
  // The clock advances only for visible, unpaused frames. Steering a
  // second time changes the spring target without restarting its movement.
  let clock=0, breathCycle=0, period=4.5, nextLook=2.7, nextBlink=3.72;
  let focusX=0,focusY=0,pointer=false, idleX=0,idleY=0;
  let greeting=-20, blinkStart=-20, blinkLength=.195, secondBlink=false;
  const pose={winking:true,eyeX:0,eyeY:0,left:0,right:1,smile:0,brow:0,yaw:0,pitch:0,tilt:0,breath:0,
    lean:0,lift:0,body:0,fringe:0,ends:0,tie:0};
  const speed={};
  function blink(){
    blinkStart=clock;
    blinkLength=range(.17,.24);
    secondBlink=!secondBlink && Math.random()<.11;
    nextBlink=clock+(secondBlink?range(.31,.4):range(2.9,5.8));
  }
  function integrate(dt){
    clock+=dt;
    breathCycle+=dt/period;
    if(breathCycle>=1){breathCycle-=1;period=range(3.95,5.25)}
    function follow(name,goal,frequency,damping=1) {
      const v=speed[name]||0;
      speed[name]=v+(frequency*frequency*(goal-pose[name])-2*damping*frequency*v)*dt;
      pose[name]+=speed[name]*dt;
    }
    const t=clock-greeting;
    if(clock>=nextLook) {
      if(Math.abs(idleX)>.1){idleX=idleY=0}
      else {idleX=range(.22,.5)*(Math.random()>.4?-1:1); idleY=range(-.22,.34)}
      nextLook=clock+range(2,4.8);
      if(!pointer && t>1.5 && clock-blinkStart>2.8 && Math.random()<.68)blink();
    }
    if(clock>=nextBlink && t>1.32)blink();
    const phase=(clock-blinkStart)/blinkLength;
    const shut=ramp(phase,0,.32)*(1-ramp(phase,.43,1));
    const smile=ramp(t,0,.32)*(1-ramp(t,.72,1.43));
    const wink=ramp(t,.065,.19)*(1-ramp(t,.54,.745));
    pose.winking=clock<.91 || wink>shut;
    pose.left=1-Math.max(shut,1-ramp(clock,.67,.91),wink);
    pose.right=1-Math.max(shut,.085*smile);
    pose.smile=smile;
    const x=(pointer?focusX:idleX)*(1-.86*smile);
    const y=(pointer?focusY:idleY)*(1-.8*smile);
    const bow=.78*ramp(t,.03,.25)*(1-ramp(t,.29,.67))-.22*ramp(t,.36,.65)*(1-ramp(t,.68,1.08));
    // Look first, then orient the head. The shoulders settle last.
    follow('eyeX',x,34,.97);
    follow('eyeY',y,34,.97);
    follow('yaw',pose.eyeX*.081,9.4,.98);
    follow('pitch',pose.eyeY*.060+bow*.061,10.6,.96);
    follow('tilt',-.011*pose.eyeX-.031*smile+.0035*idleY,9.5,.96);
    follow('brow',smile*1.2-.7*shut-.85*pose.eyeY,19);
    const u=breathCycle;
    pose.breath=(ramp(u,0,.396)*(1-ramp(u,.396,.974))-.42);
    follow('body',pose.yaw*6,7);
    follow('lean',pose.body*3.6,8.5);
    follow('lift',.62*pose.breath-1.4*bow,8.8);
    follow('fringe',-speed.yaw*6.2+speed.tilt*8+.14*pose.breath,14.7,.67);
    follow('ends',-speed.yaw*8.5-speed.pitch*4,12.5,.61);
    follow('tie',-speed.lean*.25+.17*pose.breath,9,.59);
  }
  function draw(){renderer.render(pose,paintEyes(pose))}
  function tick(now){
    raf=null;
    if(!visible||document.hidden||still)return;
    let remaining=last===null?0:Math.min(.0625,Math.max(0,(now-last)/1000));
    last=now;
    while(remaining>0){
      const sub=Math.min(1/120,remaining);integrate(sub);remaining-=sub;
    }
    draw();
    raf=requestAnimationFrame(tick);
  }
  function run(){
    if(!visible||document.hidden||still){
      if(raf!==null)cancelAnimationFrame(raf);
      last=raf=null;
    }else if(raf===null){
      last=null;raf=requestAnimationFrame(tick);
    }
    toggle.hidden=false;
    toggle.title=still?'播放插画动画':'暂停插画动画';
    toggle.setAttribute('aria-label',toggle.title);
    wrap.classList.toggle('still',still);
    toggle.classList.toggle('stopped',still);
  }
  function init(){
    sx=art.naturalWidth/W;sy=art.naturalHeight/H;
    play.style.webkitTapHighlightColor='transparent';
    prepare();
    const gl=location.protocol==='file:'?null:stage.getContext('webgl2',{
      alpha:false,depth:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'
    });
    renderer=gl?surface(gl):simple(stage);
    layout();wrap.classList.add('ready');
    if(gl){
      stage.addEventListener('webglcontextlost',e=>{e.preventDefault();wrap.classList.remove('ready')});
      stage.addEventListener('webglcontextrestored',()=>{
        renderer=surface(gl);inkKey='';layout();wrap.classList.add('ready');
      });
    }
    new ResizeObserver(layout).observe(wrap);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible)pointer=false;
      run();
    }).observe(wrap);
    document.addEventListener('visibilitychange',run);
    pref.addEventListener('change',()=>{still=pref.matches;run()});
    toggle.addEventListener('click',()=>{still=!still;run()});
    play.addEventListener('click',()=>{
      if(!still && clock-greeting>1.52 && clock-blinkStart>.23){
        greeting=clock;
        nextBlink=Math.max(nextBlink,clock+1.94);
      }
    });
    wrap.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||still)return;
      const b=wrap.getBoundingClientRect();
      const x=Math.tanh(((e.clientX-b.left-ox)/z-731)/312);
      const y=Math.tanh(((e.clientY-b.top-oy)/z-321)/282);
      if(pointer && Math.abs(x-focusX)>1.28 && clock-blinkStart>2.1 && clock-greeting>1.5)blink();
      focusX=x;focusY=y;pointer=true;
    });
    wrap.addEventListener('pointerleave',()=>{pointer=false});
    run();
  }
  if(art.complete&&art.naturalWidth)init();
  else art.addEventListener('load',init,{once:true});
})();
