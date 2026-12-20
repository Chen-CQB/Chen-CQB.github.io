// Motion is rigged in the cover's original drawing coordinates (1123 x 794).
// Each moving part uses the same source image. Nothing is fetched from Figma.
(() => {
  const wrap = document.querySelector('.cover');
  const stage = document.getElementById('stage');
  const art = document.querySelector('.art');
  const play = document.querySelector('.replay');
  const paper = document.createElement('canvas');
  const background = paper.getContext('2d', {alpha:false});
  const c = stage.getContext('2d', {alpha:false});
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('.motion-control');
  let still = pref.matches;
  function updateToggle(){
    toggle.hidden=false;
    toggle.setAttribute('aria-label',still?'播放插画动画':'暂停插画动画');
    toggle.title=toggle.getAttribute('aria-label');
    wrap.classList.toggle('still',still);
    toggle.classList.toggle('stopped',still);
  }
  const W=1123, H=794, {sin,cos,PI}=Math;
  let sx, sy, ox, oy, z, w, h, dpi, compact, raf, active=true, last=0;
  let pointerX=0, pointerY=0, lookX=0, lookY=0, tap=-9999;
  const start=performance.now();
  const path = d => new Path2D(d);
  const head = path(`M640 297 Q639 322 652 340 Q642 351 648 376 Q651 391 664 390
    L671 388 Q680 397 692 414 Q709 446 750 436 L771 419 L792 402
    L794 407 L806 400 Q824 399 827 381 Q835 349 823 348 Q851 318 835 268
    L846 255 Q846 232 784 213 L771 207 L743 199 Q719 206 669 197 L667 206 L624 220
    Q628 244 644 248 L622 265 L613 291 L628 281 L622 328 L633 327 L642 300 Z`);
  const coat = path(`M318 794 Q330 720 394 647 L398 635 L405 597 L410 550
    L446 515 L475 487 L491 465 L513 447 Q533 421 544 430 Q549 415 579 383
    Q598 364 639 381 L663 392 L679 400 L697 422 L722 441 L750 439 L772 418
    L789 432 L824 452 L861 502 L858 514 L822 530 L863 560 L883 610
    Q920 733 913 794 Z`);
  const lock = path('M648 245 Q630 245 629 229 Q648 245 674 220 L684 220 L670 232 Z');
  const notes = [
    ['M789 170L816 164Q819 146 838 160L876 153L878 234L839 241L789 210Z',825,163,-2.6],
    ['M887 151L916 145Q921 127 941 140L977 132L979 214L888 232Z',929,144,3.3],
    ['M995 129L1027 122Q1031 101 1056 115L1096 110L1098 193L998 211Z',1040,122,-4.2]
  ].map(([p,x,y,a])=>[path(p),x,y,a]);

  function stamp(ctx, shape) {
    ctx.save(); ctx.clip(shape); ctx.drawImage(art,0,0,W,H); ctx.restore();
  }
  function turn(ctx,x,y,angle) {
    ctx.translate(x,y); ctx.rotate(angle); ctx.translate(-x,-y);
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
    if(!still) {
      clear(b,head,5); clear(b,coat,6);
      b.fillRect(784,211,54,48);
      for(const [cut] of notes) clear(b,cut,1.3);
      // Complete the small areas revealed by the moving silhouette.
      b.fillStyle='#292622';
      b.fill(path('M582 361L624 350L624 400L545 412L553 401Z'));
      line(b,'M847 279L869 274M885 608H850','#353231',2.4);
      line(b,'M463 503L493 478 M389 652L430 652 M385 642L426 642 M405 558L432 554 M411 567L432 564 M346 714H374 M338 735H370 M880 642H905 M886 655H916','#666',1.35);
    }
    b.restore();
  }
  function layout(){
    w=wrap.clientWidth; h=wrap.clientHeight;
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
    const tw=compact?Math.min(w*.99,h*.55):Math.min(w,h*1.62);
    wrap.style.setProperty('--tw',tw+'px');
    wrap.style.setProperty('--inset',compact?(ratio<.75?(w-tw)/2:w*.04)+'px':(w-tw)*.13+'px');
    paintRoom();
    draw(performance.now());
  }
  function curve(x){ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }
  function pulse(t,a,b,d){ return curve((t-a)/d)*curve((b-t)/d); }
  function ellipse(x,y,rx,ry,color) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,PI*2); c.fill();
  }
  // Inked eyelids and highlights follow the gaze even while the head turns.
  function eye(x,y,angle,open){
    c.save(); c.translate(x,y); c.rotate(angle);
    ellipse(0,0,22.1,9,'#fff');
    const lid=path('M-18 2Q-2 '+(-3-12*open)+' 18 2');
    c.save(); c.clip(path('M-18 2Q-2 '+(-3-12*open)+' 18 2Q0 '+(1+10*open)+' -18 2Z'));
    const dx=lookX*4,dy=lookY*2;
    ellipse(dx,dy-1,8.5,8.6,'#201e1d');
    ellipse(dx-3,dy-3,1.65,1.6,'white'); ellipse(dx+3.3,dy-.2,1.2,1.1,'#eee');
    c.restore();
    line(c,lid,'#211f1f',2.5);
    line(c,'M-16 0Q-4 '+(-6-12*open)+' 12 -1','#383635',1.1);
    line(c,'M-9 '+(2+3*open)+'q7 '+open+' 16 0','#272625',1.3);
    c.restore();
  }
  function portrait(t,bump,breeze,blink,wink,grin) {
    c.save();
    c.translate(3.6*sin(t*1.35)+4*lookX, -2.2+3.8*cos(t*1.56)+2*lookY-8*bump);
    turn(c,728,422,.055*sin(t*1.29)+.025*sin(t*.59)+.056*lookX-.095*grin);
    stamp(c,head);
    clear(c,lock,2);
    c.save();turn(c,675,223,.085*sin(t*2.84)+.075*breeze);stamp(c,lock);c.restore();
    if(wink<.995) eye(690,327,.13,1-wink);
    if(blink>.001 || Math.abs(lookX)+Math.abs(lookY)>.06) eye(764,330,.05,1-blink);
    if(grin>.01){
      ellipse(726,380,40,10,'white');
      const smile=path('M694 377 Q713 373 757 383 Q725 '+(381+26*grin)+' 694 377Z');
      c.fillStyle='#2b2523';c.fill(smile);line(c,smile,'#26211f',1.7);
      c.save(); c.clip(smile);
      ellipse(727,372,36,6+3*grin,'#fff');
      ellipse(727,397,17,7,'#8f8784');
      c.restore();
      line(c,smile,'#26211f',1.65);
      ellipse(696,377,2.6,2,'#201e1e');ellipse(757,383,2.1,2,'#201e1e');
    }
    c.restore();
  }
  function frame(t,elapsed){
    const wave=t*PI/2.35, phase=t%7.9;
    const nod=elapsed<1.85 ? sin(elapsed*7.3)*Math.exp(-1.9*elapsed)*2.1 : 0;
    const grin=Math.max(.55*pulse(phase,4.65,5.95,.33),pulse(elapsed,0,1.55,.23));
    const blink=Math.max(pulse(phase,2,2.22,.09),pulse(phase,6.64,6.86,.095));
    const wink=Math.max(1-pulse(phase,.6,4.96,.15)-pulse(phase,6.1,7.63,.12),blink,grin);
    const air=.6*sin(t*1.5)+.28*cos(t*3.3)+nod;
    // The paper cards rotate around their individual pins.
    notes.forEach(([shape,x,y,a],i)=>{
      c.save();turn(c,x,y,a*.018*(.72*sin(t*1.9-i*.95)+.24*cos(t*3.7-i*.36)+nod));
      stamp(c,shape);
      if(i===0)line(c,'M792 211L793 249L835 240','#33302e',1.65);
      c.restore();
    });
    c.save();
    const roll=.014*sin(wave-.55)+.009*lookX+.012*nod;
    c.translate(0,Math.max(310*Math.abs(roll)+2.5,6.4+3.6*cos(wave)-3.5*nod));
    turn(c,628,788,roll);
    c.save();
    c.clip(coat);c.drawImage(art,0,0,W,H); c.restore();
    clear(c,path('M668 394L754 374L780 412L762 427L749 443L724 449L707 434Z'));
    line(c,'M778 410Q763 438 721 457','#494542',1.25);
    line(c,'M781 407L755 462','#292625',1.9);
    portrait(t,nod,air,blink,wink,grin);
    // The front of the hood occludes the neck while the head tilts.
    stamp(c,path('M602 382L636 385L662 393L677 402Q699 420 713 465L722 493L685 504L635 455Z'));
    // Two drawstring ends lag behind the shoulders like short pendulums.
    for(const [x,y,angle] of [[737,719,.14],[813,625,.17]]){
      const tip=path(x===737?'M729 718L744 719L751 763L731 763Z':'M804 624L825 622L821 669L805 669Z');
      clear(c,tip,.5);
      c.save();turn(c,x,y,angle*(.6*sin(wave*1.9-x)+nod+.34*air));stamp(c,tip);c.restore();
    }
    c.restore();
  }
  function draw(now){
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(paper,0,0);
    if(still)return;
    c.setTransform(z*dpi,0,0,z*dpi,ox*dpi,oy*dpi);
    c.lineCap='round'; c.lineJoin='round';
    lookX+=(pointerX-lookX)*.12;lookY+=(pointerY-lookY)*.12;
    frame((now-start)/1000,(now-tap)/1000);
  }
  function tick(now){
    if(!active||document.hidden||still){raf=null;return}
    if(now-last>=1000/30-1){draw(now);last=now}
    raf=requestAnimationFrame(tick);
  }
  function resume(){
    if(!raf && active && !still && !document.hidden) raf=requestAnimationFrame(tick);
  }
  function init(){
    sx=art.naturalWidth/W; sy=art.naturalHeight/H;
    layout();
    wrap.classList.add('ready');
    new ResizeObserver(layout).observe(wrap);
    new IntersectionObserver(([e])=>{active=e.isIntersecting;resume()}).observe(wrap);
    document.addEventListener('visibilitychange',resume);
    updateToggle();
    pref.addEventListener('change',()=>{still=pref.matches;updateToggle();layout();resume()});
    toggle.addEventListener('click',()=>{
      still=!still;updateToggle();
      if(!still){layout();resume()}
    });
    play.addEventListener('click',()=>{tap=performance.now();resume()});
    wrap.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||still)return;
      const b=wrap.getBoundingClientRect();
      pointerX=Math.tanh((e.clientX-b.left-ox-731*z)/(230*z));
      pointerY=Math.tanh((e.clientY-b.top-oy-321*z)/(210*z));
    });
    wrap.addEventListener('pointerleave',()=>{pointerX=pointerY=0});
    resume();
  }
  if(art.complete&&art.naturalWidth)init();else art.addEventListener('load',init,{once:true});
})();
