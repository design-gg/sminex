(() => {
  const $ = id => document.getElementById(id);
  const area = $('scrollArea'), frame = $('bannerFrame'), workspace = $('workspace');
  let format = 'desktop', lastScroll = 0, ready = false;
  // Условный контент страницы — без заимствованных новостных материалов.
  function story(i, side=false) {
    return `<div class="story">${side ? '<div class="mock-photo"></div>' : ''}${Array.from({length: side?4:7},(_,j)=>`<div class="line${j===3?' short':''}" style="width:${j===0? 60+(i*13)%30 : j===6? 56+(i*7)%35 : 83+(i+j*5)%18}%"></div>`).join('')}</div>`;
  }
  $('articles').innerHTML = Array.from({length:55},(_,i)=>story(i)).join('');
  $('sideArticles').innerHTML = Array.from({length:18},(_,i)=>story(i,true)).join('');
  function send(type, values={}) { frame.contentWindow?.postMessage({type,...values},'*'); }
  function select(next, force=false) {
    if (!force && format===next) return;
    format=next; ready=false;
    workspace.classList.toggle('mobile',format==='mobile');
    for (const id of ['desktop','mobile']) {
      $(id).classList.toggle('active',id===format);
      $(id).setAttribute('aria-pressed',String(id===format));
    }
    $('size').textContent = format==='mobile' ? '340 × 120 px' : '800 × 120 px';
    area.scrollTop=0; lastScroll=0;
    frame.src=`banner/index.html?format=${format}&driver=parent`;
  }
  frame.addEventListener('load',()=>{ ready=true; lastScroll=area.scrollTop; });
  area.addEventListener('scroll',()=>{
    const y=area.scrollTop, delta=y-lastScroll;
    lastScroll=y;
    if (ready && delta) send('sminex:scroll',{delta});
  },{passive:true});
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow || !event.data) return;
    if(event.data.type==='sminex:ready') { ready=true; return; }
    if(event.data.type==='sminex:gesture') {
      const delta=Number(event.data.delta);
      if(!Number.isFinite(delta)) return;
      const old=area.scrollTop;
      area.scrollTop+=delta;
      // Скролл по самому баннеру работает даже на границе демо-страницы.
      if(area.scrollTop===old && delta) send('sminex:scroll',{delta});
    }
  });
  $('desktop').addEventListener('click',()=>select('desktop'));
  $('mobile').addEventListener('click',()=>select('mobile'));
  $('restart').addEventListener('click',()=>select(format,true));
  // Колесо за пределами экрана телефона тоже прокручивает демо.
  workspace.addEventListener('wheel',event=>{
    if(area.contains(event.target)) return;
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?area.clientHeight:1);
    area.scrollTop+=delta;
  },{passive:true});
  // Ссылка на демо с сразу открытой мобильной версией: ?format=mobile.
  if(new URLSearchParams(location.search).get('format')==='mobile') select('mobile');
})();
