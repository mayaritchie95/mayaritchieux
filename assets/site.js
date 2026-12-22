(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=window.matchMedia('(pointer:fine)').matches;
  var $=function(s,c){return (c||document).querySelector(s)}, $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  var fmt=function(n){return '$'+Math.round(n).toLocaleString('en-CA')};
  var esc=function(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML;};
  var store={get:function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}};

  /* header shadow */
  var top=$('#top');
  if(top){var onS=function(){top.classList.toggle('scrolled',scrollY>8)};addEventListener('scroll',onS,{passive:true});onS();}

  /* mobile menu */
  var mb=$('#menu-btn'),mm=$('#mobile-menu');
  if(mb&&mm){
    mb.addEventListener('click',function(){var o=mb.getAttribute('aria-expanded')!=='true';mb.setAttribute('aria-expanded',o);mm.classList.toggle('open',o);});
    $$('a',mm).forEach(function(a){a.addEventListener('click',function(){mb.setAttribute('aria-expanded','false');mm.classList.remove('open');})});
    addEventListener('keydown',function(e){if(e.key==='Escape'){mb.setAttribute('aria-expanded','false');mm.classList.remove('open');}});
  }

  /* hero glow follows the pointer */
  var hero=$('#hero');
  if(hero&&!reduce&&fine){hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();hero.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');hero.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');});}

  /* "Send me an edit" console */
  var thread=$('#thread');
  if(thread){
    var toEnd=function(){var b=thread.style.scrollBehavior;thread.style.scrollBehavior='auto';thread.scrollTop=thread.scrollHeight;thread.style.scrollBehavior=b;};
    toEnd();addEventListener('load',toEnd);addEventListener('resize',toEnd);
    var input=$('#c-in'),busy=false,fi=0,qi=0;
    var preset={
      hours:['We’re closed Dec 24 to Jan 2. Can you post that?','Done, and enjoy the break! The closure notice is up across the site until January 2.','free'],
      menu:['Our new winter menu is ready. Can you swap out the old one?','All set, the new menu is up! It looks delicious.','free'],
      banner:['Can we add a banner for our Boxing Day sale?','Your Boxing Day banner is live, and I’ve set it to come down on its own after the sale.','free'],
      photos:['Here are some new photos of the shop. Can they go in the gallery?','These turned out beautifully. They’re in your gallery now.','free'],
      page:['Can we add a page for our new catering service?','Love that! A brand-new page is something new, so I’ll send you a fixed quote first. No surprises.','quote'],
      store:['We want to start selling online. Can you add a store?','How exciting! An online store is a new feature, so I’ll put together a fixed quote and walk you through it.','quote']
    };
    var quoteRx=/\b(new page|add a page|pages? for|store|shop\b|e-?commerce|sell online|booking|book online|appointment system|redesign|rebuild|new site|new website|language|french|translate|feature|portal|log ?in|members?hip|app\b|integrat|sign-?up form|calculator|chatbot)/i;
    var freeR=['Happy to! I’ll take care of it right away.','Easy, consider it done. I’ll let you know as soon as it’s live.','Great idea! I’ll have that updated for you shortly.'];
    var quoteR=['Love that idea! That’s something new, so I’ll send you a fixed quote first. No surprises.','That sounds great! Since it’s a new addition, I’ll put together a fixed quote before I start.'];
    var add=function(cls,html){var li=document.createElement('li');li.className='msg '+cls;li.innerHTML=html;thread.appendChild(li);while(thread.children.length>6)thread.removeChild(thread.firstChild);thread.scrollTop=thread.scrollHeight;return li;};
    var send=function(text,reply,kind){
      if(busy)return;busy=true;add('you',esc(text));
      var t=add('maya','<span class="typing" aria-label="Maya is typing"><i></i><i></i><i></i></span>');
      setTimeout(function(){t.innerHTML=esc(reply)+'<br>'+(kind==='free'?'<span class="tag free">✓ Included on Every Plan</span>':'<span class="tag quote">Quoted First · Fixed Price</span>');thread.scrollTop=thread.scrollHeight;busy=false;},reduce?0:1200);
    };
    $$('#chips .chip').forEach(function(b){b.addEventListener('click',function(){var p=preset[b.dataset.k];send(p[0],p[1],p[2]);});});
    $('#c-form').addEventListener('submit',function(e){e.preventDefault();var v=input.value.trim();if(!v)return;var q=quoteRx.test(v);send(v,q?quoteR[qi++%quoteR.length]:freeR[fi++%freeR.length],q?'quote':'free');input.value='';});
  }

  /* value calculator */
  var cVal=$('#c-val');
  if(cVal){
    var shown=18000,anim,total=$('#o-total');
    var tween=function(to){
      if(reduce){total.textContent=fmt(to);shown=to;return;}
      cancelAnimationFrame(anim);var from=shown,t0=performance.now();
      (function step(t){var k=Math.min(1,(t-t0)/450);k=1-Math.pow(1-k,3);shown=from+(to-from)*k;total.textContent=fmt(shown);if(k<1)anim=requestAnimationFrame(step);})(t0);
    };
    var calc=function(){
      var v=+cVal.value,n=+$('#c-n').value,y=v*n*12;
      $('#o-val').textContent=fmt(v);$('#o-n').textContent=n;tween(y);
      var max=Math.max(y,14400);
      $$('.bar i').forEach(function(i){i.style.width=Math.max(2,(+i.dataset.cost/max)*100)+'%'});
      var care=y/3600,g=y/14400,f=function(x){return x.toFixed(1).replace('.0','')},m;
      if(g>=1.5)m='Even the Growth plan pays for itself <strong>'+f(g)+' times over</strong>.';
      else if(care>=1.5)m='The Care plan pays for itself <strong>'+f(care)+' times over</strong>.';
      else if(care>=1)m='The Care plan <strong>pays for itself</strong>, with room to spare.';
      else m='Essentials pays for itself <strong>'+f(y/300)+' times over</strong>.';
      $('#verdict').innerHTML=m;
    };
    cVal.addEventListener('input',calc);$('#c-n').addEventListener('input',calc);calc();
  }

  /* work showcase (home) */
  var tabs=$$('.proj');
  if(tabs.length){
    var P=[
      {u:'https://harbourside-dental-five.vercel.app',d:'harbourside-dental-five.vercel.app',img:'img/dental.jpg',alt:'Harbourside Dental homepage',f:['30+ Service Pages','Patient Tutorials','Appointment Requests']},
      {u:'https://sellwithsorrell.com',d:'sellwithsorrell.com',img:'img/sorrell.jpg',alt:'Sell With Sorrell homepage',f:['Live MLS Listings','Map Search','Home Evaluations']},
      {u:'https://northpark-worship-centre.vercel.app',d:'northpark-worship-centre.vercel.app',img:'img/np-after.jpg',alt:'NorthPark Worship Centre homepage',f:['Live-Streamed Services','Sermon Archive','Online Registration']},
      {u:'https://youbelonghere.studio',d:'youbelonghere.studio',img:'img/ybh.jpg',alt:'You Belong Here Studio online shop',f:['Custom T-Shirt Builder','Group Orders','School Storefront']}
    ];
    P.forEach(function(p){var i=new Image();i.src=p.img;});
    var shot=$('#shot');
    var pick=function(i,focus){
      tabs.forEach(function(t,k){t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;});
      if(focus)tabs[i].focus();
      var p=P[i];$('#frame').href=p.u;$('#visit').href=p.u;$('#url').textContent=p.d;
      $('#feats').innerHTML=p.f.map(function(x){return '<span>'+x+'</span>'}).join('');
      if(reduce){shot.src=p.img;shot.alt=p.alt;return;}
      shot.classList.add('out');setTimeout(function(){shot.src=p.img;shot.alt=p.alt;shot.classList.remove('out');},220);
    };
    tabs.forEach(function(t,k){
      t.addEventListener('click',function(){pick(k)});
      t.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();pick((k+1)%tabs.length,true)}if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();pick((k+tabs.length-1)%tabs.length,true)}});
    });
  }
  $$('.frame.tilt').forEach(function(frame){
    if(reduce||!fine)return;
    frame.addEventListener('pointermove',function(e){var r=frame.getBoundingClientRect();frame.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*6+'deg');frame.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*6+'deg');});
    frame.addEventListener('pointerleave',function(){frame.style.setProperty('--ry','0deg');frame.style.setProperty('--rx','0deg');});
  });

  /* process progress */
  var sw=$('#steps-wrap');
  if(sw){
    var steps=$$('.steps li',sw);
    var prog=function(){var r=sw.getBoundingClientRect(),vh=innerHeight;var p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));sw.style.setProperty('--p',p.toFixed(3));steps.forEach(function(li,k){li.classList.toggle('on',p>=k/steps.length+.02)});};
    addEventListener('scroll',prog,{passive:true});addEventListener('resize',prog);prog();
  }

  /* plan picker + yearly toggle */
  if($('.picker')){
    var ans={freq:'often',grow:'no'};
    var fit=function(){
      var plan=ans.grow==='yes'?'growth':(ans.freq==='often'?'care':'essentials');
      $$('.plan').forEach(function(el){var on=el.dataset.plan===plan;el.classList.toggle('fit',on);var b=$('.btn',el);b.classList.toggle('btn-royal',on);b.classList.toggle('btn-ghost',!on);});
    };
    $$('.seg').forEach(function(seg){$$('button',seg).forEach(function(b){b.addEventListener('click',function(){$$('button',seg).forEach(function(x){x.setAttribute('aria-pressed',x===b)});ans[seg.dataset.q]=b.dataset.v;fit();});});});
    var an=$('#annual');
    an.addEventListener('click',function(){
      var y=an.getAttribute('aria-checked')!=='true';an.setAttribute('aria-checked',y);
      $$('.price b').forEach(function(b){b.textContent='$'+(y?b.dataset.y:b.dataset.m)});
      $$('[data-unit]').forEach(function(s){s.textContent=y?'/ year':'/ month'});
      $$('.price-sub').forEach(function(p){p.textContent=y?p.dataset.y:(p.dataset.m||'\u00a0')});
    });
    var bm=$('#bill-m'),by=$('#bill-y'),mark=function(){var y=an.getAttribute('aria-checked')==='true';if(bm)bm.classList.toggle('on',!y);if(by)by.classList.toggle('on',y);};
    an.addEventListener('click',mark);mark();
    if(bm)bm.addEventListener('click',function(){if(an.getAttribute('aria-checked')==='true')an.click();});
    if(by)by.addEventListener('click',function(){if(an.getAttribute('aria-checked')!=='true')an.click();});
  }
  var PICK={Launch:'A brand new website',Signature:'A brand new website',Bespoke:'A brand new website',Hosting:'Keeping my website online, on a budget','Hosting Only':'Keeping my website online, on a budget',Essentials:'Keeping my website online, on a budget',Care:'Keeping my website up to date',Growth:'Getting more customers online',Custom:'Adding something new, like booking or a shop'};
  $$('[data-pick]').forEach(function(a){a.addEventListener('click',function(){store.set('mr-plan',a.dataset.pick);});});
  var fp=$('#f-plan');if(fp&&store.get('mr-plan')&&PICK[store.get('mr-plan')])fp.value=PICK[store.get('mr-plan')];

  /* count-ups, reveals, mobile button */
  var countUp=function(el){var to=+el.dataset.count,s=el.dataset.suffix||'',t0=performance.now();(function st(t){var k=Math.min(1,(t-t0)/900);k=1-Math.pow(1-k,3);el.textContent=Math.round(to*k)+s;if(k<1)requestAnimationFrame(st);})(t0);};
  var sticky=$('#sticky');
  if(!reduce&&'IntersectionObserver' in window){
    var vh=innerHeight;
    $$('.rv').forEach(function(el){if(el.getBoundingClientRect().top>vh)el.classList.add('pre');});
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px'});
    $$('.rv.pre').forEach(function(el){io.observe(el)});
    var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){countUp(e.target);io2.unobserve(e.target);}})},{threshold:.6});
    $$('[data-count]').forEach(function(el){if(el.getBoundingClientRect().top>vh)io2.observe(el);});
    if(sticky){
      var heroBtns=$('.hero .ctas, .page-hero .ctas'),endEl=$('#contact, #audit-app'),past=!heroBtns,at=false,upd=function(){sticky.classList.toggle('show',past&&!at)};
      if(heroBtns)new IntersectionObserver(function(e){past=!e[0].isIntersecting&&e[0].boundingClientRect.top<0;upd()}).observe(heroBtns);
      if(endEl)new IntersectionObserver(function(e){at=e[0].isIntersecting;upd()}).observe(endEl);
      upd();
    }
  }else if(sticky){sticky.classList.add('show');}

  /* quick website entry (home) hands off to the audit page */
  $$('.quick-audit').forEach(function(f){
    f.addEventListener('submit',function(e){
      var v=$('input',f).value.trim();
      if(v){store.set('mr-audit-url',v);}
    });
  });

  /* contact form: sends through the site's own server, never claims success unless it worked */
  var form=$('#form');
  if(form){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var g=function(id){var el=$('#'+id);return el?el.value.trim():''},msg=$('#form-msg'),btn=$('button[type=submit]',form);
      if(!g('f-name')||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('f-email'))){msg.textContent='Please add your name and a valid email so I can reply.';return;}
      btn.disabled=true;msg.textContent='Sending…';
      var payload={name:g('f-name'),email:g('f-email'),phone:g('f-phone'),site:g('f-site'),business:g('f-biz'),plan:g('f-plan')+(store.get('mr-plan')?' (clicked: '+store.get('mr-plan')+')':''),message:g('f-msg'),company:g('f-company'),source:store.get('mr-src')||'',landing:store.get('mr-landing')||''};
      fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
        .then(function(r){return r.json().then(function(j){if(!r.ok)throw Object.assign(new Error('x'),{friendly:j.error});return j;});})
        .then(function(){form.reset();msg.textContent='Thank you! Your message is on its way, and I’ll reply within one business day.';})
        .catch(function(er){msg.textContent=er.friendly||'Your message didn’t send. Messages go through once the site is live; in the meantime, please try again later.';})
        .then(function(){btn.disabled=false;});
    });
  }


  /* ===== interaction layers ===== */
  var root=document.documentElement;
  /* reading progress, back-to-top ring, tucking header */
  var toTop=$('#to-top'),lastY=scrollY,ticking=false;
  var onScrollLayers=function(){
    var max=Math.max(1,document.documentElement.scrollHeight-innerHeight),p=Math.min(1,scrollY/max);
    root.style.setProperty('--sp',p.toFixed(4));
    if(toTop)toTop.classList.toggle('show',scrollY>innerHeight*1.2);
    if(top&&!reduce){var dy=scrollY-lastY;if(scrollY>220&&dy>6&&!(mm&&mm.classList.contains('open')))top.classList.add('tuck');else if(dy<-6||scrollY<220)top.classList.remove('tuck');}
    lastY=scrollY;
    if(!reduce)parallax();
    ticking=false;
  };
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScrollLayers);}},{passive:true});

  /* background marks drift gently with scroll for depth */
  var marks=$$('.mark');
  var parallax=function(){var vh=innerHeight;marks.forEach(function(m){var r=m.parentElement.getBoundingClientRect();if(r.bottom<0||r.top>vh)return;var k=(r.top+r.height/2-vh/2)/vh;m.style.setProperty('--py',(k*-60).toFixed(1)+'px');});};
  onScrollLayers();

  /* cursor-following light on cards */
  if(fine&&!reduce){
    $$('.pain,.tile,.plan,.res,.offer-card,.proj,.bucket,.cat-card,.hub-card,.gl-item').forEach(function(c){
      c.classList.add('spot');
      c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect();c.style.setProperty('--cx',(e.clientX-r.left)+'px');c.style.setProperty('--cy',(e.clientY-r.top)+'px');});
    });
    /* magnetic pull on primary buttons */
    $$('.btn-gold,.hero .btn-royal,.cta-band .btn,.nav .btn-royal').forEach(function(b){
      b.classList.add('mag');
      b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();var x=(e.clientX-r.left-r.width/2)/r.width,y=(e.clientY-r.top-r.height/2)/r.height;b.style.transform='translate('+(x*8).toFixed(1)+'px,'+(y*6).toFixed(1)+'px)';});
      b.addEventListener('pointerleave',function(){b.style.transform='';});
    });
  }

  /* calculator presets */
  $$('.preset').forEach(function(btn){
    btn.addEventListener('click',function(){
      $$('.preset').forEach(function(x){x.setAttribute('aria-pressed',x===btn)});
      var v=$('#c-val'),n=$('#c-n');if(!v)return;
      v.value=btn.dataset.v;n.value=btn.dataset.n;v.dispatchEvent(new Event('input'));
    });
  });
  $$('#c-val,#c-n').forEach(function(i){i.addEventListener('input',function(e){if(e.isTrusted)$$('.preset').forEach(function(x){x.setAttribute('aria-pressed','false')});});});

  /* comparison table follows the plan picker, and highlights the column under the pointer */
  var table=$('.compare');
  if(table){
    var setCol=function(c){$$('[data-col]',table).forEach(function(el){el.classList.toggle('col-on',el.dataset.col===String(c))});};
    var fromPlans=function(){var f=$('.plan.fit');setCol(f?{essentials:1,care:2,growth:3}[f.dataset.plan]:2);};
    fromPlans();
    $$('.seg button').forEach(function(b){b.addEventListener('click',function(){setTimeout(fromPlans,0)})});
    $$('[data-col]',table).forEach(function(el){el.addEventListener('pointerenter',function(){setCol(el.dataset.col)});});
    table.addEventListener('pointerleave',fromPlans);
  }

  /* FAQ: smooth open and close, one open at a time per list */
  $$('.faq').forEach(function(list){
    $$('details',list).forEach(function(d){
      var sum=$('summary',d),body=$('p',d);
      sum.addEventListener('click',function(e){
        if(reduce)return;e.preventDefault();
        if(d.open){body.style.height=body.scrollHeight+'px';d.classList.add('anim');requestAnimationFrame(function(){body.style.height='0px';body.style.opacity='0';});setTimeout(function(){d.open=false;d.classList.remove('anim');body.style.height='';body.style.opacity='';},300);}
        else{
          $$('details[open]',list).forEach(function(o){if(o!==d){var ob=$('p',o);ob.style.height=ob.scrollHeight+'px';o.classList.add('anim');requestAnimationFrame(function(){ob.style.height='0px';ob.style.opacity='0';});setTimeout(function(){o.open=false;o.classList.remove('anim');ob.style.height='';ob.style.opacity='';},300);}});
          d.open=true;var h=body.scrollHeight;body.style.height='0px';body.style.opacity='0';d.classList.add('anim');requestAnimationFrame(function(){body.style.height=h+'px';body.style.opacity='1';});setTimeout(function(){d.classList.remove('anim');body.style.height='';body.style.opacity='';},320);
        }
      });
    });
  });


  /* ===== resource hub: search + topic filters ===== */
  var hubGrid=$('#hub-grid');
  if(hubGrid){
    var q=$('#hub-q'),f='All',cardsH=$$('.hub-card',hubGrid);
    var applyHub=function(){
      var t=(q.value||'').trim().toLowerCase(),n=0;
      cardsH.forEach(function(c){var ok=(f==='All'||c.dataset.cat===f)&&(!t||c.dataset.text.indexOf(t)>-1);c.hidden=!ok;if(ok)n++;});
      $('#hub-count').textContent=n+(n===1?' resource':' resources');$('#hub-empty').hidden=n>0;
    };
    q.addEventListener('input',applyHub);
    $$('.hub-filters .chip').forEach(function(b){b.addEventListener('click',function(){f=b.dataset.f;$$('.hub-filters .chip').forEach(function(x){x.setAttribute('aria-pressed',x===b)});applyHub();});});
    var hq=new URLSearchParams(location.search).get('topic');if(hq){var hb=$('.hub-filters .chip[data-f="'+hq+'"]');if(hb)hb.click();}
  }

  /* glossary search */
  var glq=$('#gl-q');
  if(glq){
    glq.addEventListener('input',function(){
      var t=glq.value.trim().toLowerCase(),n=0;
      $$('.gl-item').forEach(function(i){var ok=!t||i.dataset.text.indexOf(t)>-1;i.hidden=!ok;if(ok)n++;});
      $$('.gl-letter').forEach(function(L){var el=L.nextElementSibling,any=false;while(el&&!el.classList.contains('gl-letter')){if(!el.hidden)any=true;el=el.nextElementSibling;}L.hidden=!any;});
      $('#gl-empty').hidden=n>0;
    });
  }

  /* guide pages: highlight the section being read */
  var tocLinks=$$('.toc ol a');
  if(tocLinks.length&&'IntersectionObserver' in window){
    var secs=tocLinks.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))}).filter(Boolean);
    var io3=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){tocLinks.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)});}})},{rootMargin:'-20% 0px -70% 0px'});
    secs.forEach(function(s){io3.observe(s)});
  }

  /* tool: Google search preview */
  var st=$('#serp-title');
  if(st){
    var sd=$('#serp-desc'),su=$('#serp-url');
    var clip=function(s,n){return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+' …':s;};
    var rate=function(el,len,lo,hi){el.textContent=len+' characters';el.className='count '+(len===0?'bad':len<lo?'warn':len<=hi?'good':'warn');};
    var serp=function(){
      var t=st.value.trim(),d=sd.value.trim(),u=su.value.trim().replace(/^https?:\/\//,'').replace(/\/$/,'')||'yourbusiness.ca';
      $('#p-title').textContent=clip(t||'Your page title',60);$('#p-desc').textContent=clip(d||'Your search description appears here.',158);
      $('#p-name').textContent=u.replace(/^www\./,'');$('#p-url').textContent='https://'+u;
      rate($('#c-title'),t.length,30,60);rate($('#c-desc'),d.length,70,158);
      var tips=[];
      tips.push([t.length>=30&&t.length<=60,t.length>60?'Your title will be cut off. Aim for 60 characters or fewer.':t.length<30?'Your title is short. Add your main service and location.':'Your title is a good length.']);
      tips.push([d.length>=70&&d.length<=158,d.length>158?'Your description will be cut off. Aim for about 155 characters.':d.length<70?'Your description is short. Give people a reason to click.':'Your description is a good length.']);
      tips.push([/\b(niagara|toronto|ontario|st\.? catharines|hamilton|welland|burlington|oakville|[a-z]+ ?on\b)/i.test(t+' '+d),'Mentioning your town or region helps you appear in local searches.']);
      tips.push([/\b(book|call|visit|get|request|start|order|schedule|contact)\b/i.test(d),'Including an action word like “book” or “call” encourages clicks.']);
      $('#serp-tips').innerHTML=tips.map(function(x){return '<li class="'+(x[0]?'':'warn')+'">'+esc(x[1])+'</li>'}).join('');
    };
    [st,sd,su].forEach(function(el){el.addEventListener('input',serp)});serp();
  }

  /* tool: social media checklist */
  var gbpBoxes=$$('.gbp-list input');
  if(gbpBoxes.length){
    var tipsG=['Pick the one or two platforms your customers use most and focus there.','Use your logo as your profile photo so people recognise you.','Use the exact same business name on every platform.','Write a one-line bio that says what you do and where.','Add your website link to your bio.','Turn on contact or booking buttons so people can reach you in one tap.','Use branded templates so every post looks consistent.','Share real photos or short videos of your team and work.','Aim for at least one post a week, every week.','Plan a month of posts at a time and schedule them ahead.','Reply to comments and messages within a day.','Link each post to the matching page on your website.'];
    var gbp=function(){
      var done=gbpBoxes.filter(function(b){return b.checked}).length,pct=Math.round(done/gbpBoxes.length*100);
      $('#gbp-num').textContent=pct;$('#gbp-ring').style.strokeDashoffset=String(326.7*(1-pct/100));
      $('#gbp-msg').textContent=done===0?'Start ticking to see your score.':pct===100?'Excellent. Your social media is in great shape. Keep it up.':pct>=70?'Strong presence. A few tweaks will help you stand out.':pct>=40?'A good start, with some easy wins left.':'Lots of room to grow, and every step helps.';
      var todo=gbpBoxes.filter(function(b){return !b.checked}).slice(0,3).map(function(b){return tipsG[+b.value]});
      $('#gbp-next').innerHTML=todo.length?'<b>Your Next Best Steps</b><ol>'+todo.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ol>':'';
    };
    gbpBoxes.forEach(function(b){b.addEventListener('change',gbp)});gbp();
  }

  /* tool: readiness quiz */
  var qf=$('#quiz-form');
  if(qf){
    qf.addEventListener('submit',function(e){
      e.preventDefault();
      var items=$$('.q-item',qf),total=0,missing=0;
      items.forEach(function(it){var c=$('input:checked',it);if(c)total+=+c.value;else missing++;});
      if(missing){$('#quiz-err').textContent='Please answer all five questions to see your result.';return;}
      $('#quiz-err').textContent='';
      var pct=Math.round(total/15*100),title,msg,plan;
      if(pct>=80){title='Your Website Is Working for You';msg='You’re ahead of most local businesses. The next step is growth: more content, local SEO and tracking what brings customers in.';plan='Growth';}
      else if(pct>=55){title='Solid, With Room to Grow';msg='Your site does the basics, but slow updates or a clunky phone experience are likely costing you customers.';plan='Care';}
      else if(pct>=30){title='Your Website Is Holding You Back';msg='Visitors are probably leaving before they contact you. A refresh with easy contact and fast updates would make a real difference.';plan='Care';}
      else{title='Time for a Fresh Start';msg='Your website may be costing you more customers than you realise. A simple site that’s easy to update would change that quickly.';plan='a new website';}
      var r=$('#quiz-result');
      r.innerHTML='<div class="qr-score">'+pct+'%</div><h3>'+title+'</h3><p>'+msg+'</p><p>A good fit: <strong style="color:#fff">'+(plan==='a new website'?'a new website':'the '+plan+' plan')+'</strong>.</p><a class="btn btn-gold" href="free-audit.html">Get My Free Website Audit <span class="arr" aria-hidden="true">→</span></a><button type="button" class="again">Retake the Quiz</button>';
      r.hidden=false;qf.hidden=true;r.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
      $('.again',r).addEventListener('click',function(){qf.reset();qf.hidden=false;r.hidden=true;});
    });
  }

  /* tools page: sticky tab highlight */
  var tabsT=$$('.tool-tabs a[href^="#"]');
  if(tabsT.length&&'IntersectionObserver' in window){
    var io4=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)tabsT.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id)});})},{rootMargin:'-40% 0px -55% 0px'});
    tabsT.forEach(function(a){var s=document.getElementById(a.getAttribute('href').slice(1));if(s)io4.observe(s)});
  }

  /* newsletter sign-up (explicit consent required) */
  $$('#sub-form').forEach(function(sf){
    sf.addEventListener('submit',function(e){
      e.preventDefault();
      var em=$('#s-email',sf).value.trim(),ok=$('#s-ok',sf).checked,msg=$('#s-msg',sf),btn=$('button',sf);
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)){msg.textContent='Please enter a valid email.';return;}
      if(!ok){msg.textContent='Please tick the box to confirm you’d like the emails.';return;}
      btn.disabled=true;msg.textContent='Subscribing…';
      fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:em,consent:true,company:$('#s-company',sf).value,page:location.pathname,source:store.get('mr-src')||''})})
        .then(function(r){return r.json().then(function(j){if(!r.ok)throw Object.assign(new Error('x'),{friendly:j.error});return j;});})
        .then(function(){sf.reset();msg.textContent='You’re in! Look out for your first tip soon.';})
        .catch(function(er){msg.textContent=er.friendly||'That didn’t go through. Sign-ups work once the site is live; please try again later.';})
        .then(function(){btn.disabled=false;});
    });
  });


  /* preselect the contact form from ?interest= links, in plain words */
  var fPlan=$('#f-plan'),wantI=new URLSearchParams(location.search).get('interest');
  if(fPlan&&wantI&&PICK[wantI]){fPlan.value=PICK[wantI];store.set('mr-plan',wantI);}


  /* Work page: swap a screenshot for a scrollable live preview of the real site */
  $$('.frame.live').forEach(function(fr){
    var btn=$('.live-btn',fr.parentNode),wrap=$('.shot-wrap',fr);
    if(!btn)return;
    btn.addEventListener('click',function(){
      if(fr.classList.contains('on')){wrap.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return;}
      var ld=document.createElement('div');ld.className='loading';ld.textContent='Loading the live site…';wrap.appendChild(ld);
      var f=document.createElement('iframe');
      f.src=fr.dataset.src;f.title=fr.dataset.name+' live website';f.setAttribute('loading','lazy');
      f.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups');
      var fit=function(){
        var w=wrap.clientWidth,h=wrap.clientHeight,desk=window.innerWidth>700,base=desk?1280:w,sc=w/base;
        f.style.width=base+'px';f.style.height=(h/sc)+'px';f.style.transform='scale('+sc+')';
      };
      fit();window.addEventListener('resize',fit);
      f.addEventListener('load',function(){ld.remove();});
      wrap.appendChild(f);fr.classList.add('on');btn.classList.add('on');btn.lastChild.textContent=' Scroll Inside the Window Above';f.focus&&setTimeout(function(){f.focus()},600);
    });
  });

  /* remember which campaign or link brought the visitor (shared with the audit lead) */
  (function(){var q=new URLSearchParams(location.search),keep={};['utm_source','utm_medium','utm_campaign','ref'].forEach(function(k){if(q.get(k))keep[k]=q.get(k)});
    if(Object.keys(keep).length)store.set('mr-src',JSON.stringify(keep));
    if(!store.get('mr-landing'))store.set('mr-landing',location.pathname+(document.referrer?' from '+document.referrer:''));})();

  /* one gentle pop-up per visit */
  var nudge=$('#nudge');
  if(nudge&&!$('#audit-app')&&!store.get('mr-nudged')){
    var close=function(){nudge.hidden=true;document.removeEventListener('keydown',onEsc)};
    var onEsc=function(e){if(e.key==='Escape')close()};
    var show=function(){
      if(store.get('mr-nudged'))return;
      /* never interrupt someone who is typing in a form */
      var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){setTimeout(show,5000);return;}
      store.set('mr-nudged','1');nudge.hidden=false;document.addEventListener('keydown',onEsc);var b=$('.btn',nudge);if(b)b.focus({preventScroll:true});
    };
    /* once per visit: 15 seconds in, or sooner on desktop if someone heads for the address bar */
    setTimeout(show,15000);
    if(fine){var armed=false;setTimeout(function(){armed=true},6000);
      document.addEventListener('mouseout',function(e){if(armed&&!e.relatedTarget&&e.clientY<=8)show();});}
    $$('[data-close]',nudge).forEach(function(b){b.addEventListener('click',close)});
  }

  /* ===== free audit funnel ===== */
  var app=$('#audit-app');
  if(app){
    var stepEls=$$('[data-step]',app),dots=$$('.steps-dots i',app),state={};
    var show=function(n){stepEls.forEach(function(s){s.hidden=s.dataset.step!==String(n)});dots.forEach(function(d,k){d.classList.toggle('on',k<Math.min(n,3))});var f=$('[data-step="'+n+'"] input:not(.hp)',app);if(f&&n<3)setTimeout(function(){f.focus({preventScroll:true})},50);};
    var norm=function(u){u=u.trim().replace(/\s+/g,'');if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;try{var x=new URL(u);if(x.hostname.indexOf('.')<1)return '';return x.origin+x.pathname.replace(/\/$/,'');}catch(e){return ''}};
    var qs=new URLSearchParams(location.search).get('url')||store.get('mr-audit-url');
    if(qs)$('#a-url').value=qs;

    $('#a-step1').addEventListener('submit',function(e){
      e.preventDefault();var u=norm($('#a-url').value);
      if(!u){$('#a-err1').textContent='Please enter a website address, like yourbusiness.ca';return;}
      $('#a-err1').textContent='';state.url=u;$('#a-site-label').textContent=u.replace(/^https?:\/\//,'');show(2);
    });
    $('#a-back').addEventListener('click',function(){show(1)});

    var loadTimer;
    var startLoading=function(){
      show(3);var items=$$('.load-list li',app),k=0;items.forEach(function(i){i.classList.remove('done')});
      clearInterval(loadTimer);loadTimer=setInterval(function(){if(k<items.length-1){items[k].classList.add('done');k++;}},reduce?400:5200);
    };
    var stopLoading=function(){clearInterval(loadTimer);$$('.load-list li',app).forEach(function(i){i.classList.add('done')});};

    var verdict=function(s){return s>=90?'Your Site Is in Great Shape':s>=70?'A Solid Start, With Room to Grow':s>=50?'Your Site Is Likely Costing You Customers':'Your Site Needs Attention';};
    var band=function(s){return s>=90?'good':s>=50?'warn':'bad';};
    var bandLabel={good:'Good',warn:'Needs Work',bad:'Poor'};

    var render=function(d,sample){
      stopLoading();
      var sc=d.scores,overall=Math.round((sc.performance+sc.accessibility+sc.bestPractices+sc.seo)/4);
      var r=$('#report');
      r.innerHTML=(sample?'<span class="sample-flag">Sample report · the live audit runs once the site is on Vercel</span>':'')+
        '<div class="r-top"><div class="dial"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="goldg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8C6A26"/><stop offset=".5" stop-color="#D8B865"/><stop offset="1" stop-color="#A57F33"/></linearGradient></defs><circle class="track" cx="60" cy="60" r="52"/><circle class="val" cx="60" cy="60" r="52" stroke-dasharray="326.7" stroke-dashoffset="326.7"/></svg><b>'+overall+'</b></div>'+
        '<div><p class="site">'+esc(d.url.replace(/^https?:\/\//,''))+'</p><h2>'+verdict(overall)+'</h2><p>Your overall score is '+overall+' out of 100, tested the way most of your visitors see you: on a phone.</p></div></div>'+
        '<div class="cats">'+[['Speed',sc.performance],['Accessibility',sc.accessibility],['Best Practices',sc.bestPractices],['Search Basics',sc.seo]].map(function(c){return '<div class="cat-card"><b>'+c[1]+'</b><span>'+c[0]+'</span></div>'}).join('')+'</div>'+
        '<p class="r-h">How Fast It Feels</p><ul class="metrics">'+d.metrics.map(function(m){var b=band(m.score);return '<li><div><b>'+esc(m.label)+'</b><small>'+esc(m.help)+'</small></div><em>'+esc(m.value)+'</em><span class="pillg '+b+'">'+bandLabel[b]+'</span></li>'}).join('')+'</ul>'+
        (d.screenshot?'<p class="r-h">How You Look on a Phone</p><div class="phone"><img src="'+d.screenshot+'" alt="Your homepage on a phone"></div>':'')+
        (d.checks&&d.checks.length?groups(d.checks):'')+
        (d.fixes.length?'<p class="r-h">What I’d Fix First</p><ol class="fixes">'+d.fixes.slice(0,5).map(function(f){return '<li><div><b>'+esc(f.title)+'</b><span>'+esc(f.detail)+'</span></div></li>'}).join('')+'</ol>':'')+
        '<div class="r-cta"><b>Want These Fixed for You?</b><p>'+(d.emailed?'A copy of this report is on its way to your inbox. ':'')+'Reply to me with any questions, or ask for a personal video walkthrough of your site. It’s free, and there’s no obligation.</p><a class="btn btn-gold" href="contact.html">Talk to Maya <span class="arr" aria-hidden="true">→</span></a></div>';
      show(4);
      requestAnimationFrame(function(){var v=$('.dial .val',r);if(v)v.style.strokeDashoffset=String(326.7*(1-overall/100));});
      r.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    };

    var groups=function(list){
      var order=['Security','Search Basics','Domain'],out='';
      order.forEach(function(g){
        var items=list.filter(function(c){return c.group===g});if(!items.length)return;
        out+='<p class="r-h">'+g+'</p><ul class="checks">'+items.map(function(c){var st=c.status||'warn';return '<li class="'+st+'"><span class="ic" aria-hidden="true">'+(st==='good'?'✓':st==='bad'?'✕':'!')+'</span><div><b>'+esc(c.label)+'</b><span>'+esc(c.detail)+'</span></div></li>'}).join('')+'</ul>';
      });
      return out;
    };
    var SAMPLE={url:'https://www.example-dental.ca',emailed:false,scores:{performance:58,accessibility:81,bestPractices:92,seo:85},
      metrics:[{label:'First Impression',help:'When visitors first see something on screen',value:'2.9 s',score:42},{label:'Main Content Loaded',help:'When the biggest part of the page appears',value:'5.6 s',score:18},{label:'Responsiveness',help:'How long the page freezes while loading',value:'410 ms',score:55},{label:'Visual Stability',help:'How much the layout jumps around',value:'0.02',score:100}],
      checks:[{group:'Security',label:'Secure connection (HTTPS)',status:'good',detail:'Visitors see the padlock in their browser.'},{group:'Security',label:'Insecure visits are redirected',status:'bad',detail:'Typing http:// still loads an unsecured version of your site.'},{group:'Security',label:'Protective security settings',status:'warn',detail:'2 of 5 recommended protections are switched on.'},
        {group:'Search Basics',label:'Page title',status:'good',detail:'“Example Dental | Family Dentist in St. Catharines” (51 characters)'},{group:'Search Basics',label:'Search description',status:'bad',detail:'Missing, so Google writes its own snippet for you.'},{group:'Search Basics',label:'One clear main heading',status:'good',detail:'Your homepage has a single main heading.'},{group:'Search Basics',label:'Social share preview',status:'warn',detail:'Links shared on Facebook or LinkedIn show no image.'},{group:'Search Basics',label:'Business details for Google',status:'bad',detail:'No structured data telling Google your hours, address and services.'},{group:'Search Basics',label:'Sitemap',status:'good',detail:'Found, so Google can find all your pages.'},
        {group:'Domain',label:'Domain renewal',status:'warn',detail:'Your domain expires in 41 days. Make sure auto-renew is on.'}],
      fixes:[{title:'Shrink and modernise your images',detail:'Large photos are the main reason your pages load slowly on phones.'},{title:'Load less code up front',detail:'Scripts that aren’t needed right away are delaying your page.'},{title:'Make buttons and text easier to read',detail:'Some text and buttons don’t have enough contrast for every visitor.'},{title:'Add descriptions to your images',detail:'Search engines and screen readers can’t tell what some images show.'}]};

    $('#a-step2').addEventListener('submit',function(e){
      e.preventDefault();
      var email=$('#a-email').value.trim(),err=$('#a-err2');
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){err.textContent='Please enter a valid email so I can send your audit.';return;}
      err.textContent='';
      var payload={url:state.url,email:email,name:$('#a-name').value.trim(),phone:$('#a-phone').value.trim(),business:$('#a-biz').value.trim(),tips:$('#a-tips').checked,company:$('#a-company').value,source:store.get('mr-src')||'',landing:store.get('mr-landing')||''};
      startLoading();
      var preview=location.protocol==='file:'||/claude|anthropic|artifact|localhost/.test(location.hostname)&&!/vercel\.app$/.test(location.hostname);
      fetch('/api/audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
        .then(function(res){return res.json().then(function(j){if(!res.ok)throw Object.assign(new Error(j.error||'failed'),{friendly:j.error});return j;});})
        .then(function(d){render(d,false)})
        .catch(function(er){
          if(preview&&!er.friendly){setTimeout(function(){render(Object.assign({},SAMPLE,{url:state.url}),true)},reduce?0:2500);return;}
          stopLoading();show(2);
          err.textContent=er.friendly||'Something went wrong running your audit. Please try again, or send me a message on the contact page and I’ll run it for you.';
        });
    });
    show(1);
  }
})();
