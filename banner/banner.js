/* Фрунзенский. Premium Scroller Bar — GSAP 3.
   GSAP timeline: интро автоматически, фото управляется скроллом.
   Кнопка анимируется независимо, каждый переход доигрывает до конца.
   Если CDN недоступен, локальный интерполятор использует те же параметры.
   Фото неподвижны. Клеймы меняются отдельно, без остановки на полупрозрачном кадре. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), logo = $('logo'), photo = $('photo'), night = $('night');
  const sminex = $('sminex'), disclaimer = $('disclaimer'), claim = $('claim');
  const tx1 = $('tx1'), tx2 = $('tx2'), cta = $('cta');
  const params = new URLSearchParams(location.search);
  const config = {
    // Переход на лендинг: укажите URL здесь или передайте ?clickTag=...
    clickTag: '',
    revealScrollDesktop: 18,
    revealScrollMobile: 12,
    photoScrollDesktop: 180,  // расстояние для полной смены фото
    photoScrollMobile: 120,
    buttonColorSeconds: 0.65, // полная смена цвета за один переход
    dayHoldSeconds: 2,
    nightHoldSeconds: 2,
    snapIdleSeconds: 0.45,   // после остановки доводим до ближайшего кадра
    scrollSmoothing: 6.5,
    desktopBreakpoint: 700,
    introEnd: 0.95,
    dayTime: 2.05,
    nightTime: 3.40,
    loopEnd: 4.75,
    snowGestureGapMs: 150, // пауза между отдельными жестами прокрутки
    snowDesktop: 25,
    snowMobile: 14
  };
  const initial = { logoAlpha: 0, logoMove: 0, reveal: 0, leftIn: 0, rightIn: 0, buttonIn: 0, evening: 0 };
  const state = { ...initial };
  const track = [];
  // Каждый элемент списка — один tween общей GSAP timeline.
  const add = (at, duration, props, ease = 'sine.inOut') => track.push({ at, duration, props, ease });
  // 1. Автоматическое появление логотипа.
  add(0.08, 0.80, { logoAlpha: 1 }, 'power2.out');
  // 2. Первые движения пользователя: логотип, фото, тексты, CTA.
  add(1.00, 0.92, { logoMove: 1 }, 'power2.inOut');
  add(1.08, 0.88, { reveal: 1 }, 'power2.inOut');
  add(1.34, 0.62, { leftIn: 1 }, 'power2.out');
  add(1.34, 0.62, { rightIn: 1 }, 'power2.out');
  add(1.43, 0.60, { buttonIn: 1 }, 'power2.out');
  // 3. Фото: день → вечер → день. Кнопка больше не занимает отдельную сцену.
  add(2.05, 1.35, { evening: 1 });
  add(3.40, 1.35, { evening: 0 });

  let tl = null, currentTime = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (name, t) => {
    if (name === 'linear') return t;
    if (name === 'power2.out') return 1 - (1 - t) ** 3;
    if (name === 'power2.inOut') return t < 0.5 ? 4*t*t*t : 1 - (-2*t+2)**3/2;
    return (1 - Math.cos(t * Math.PI)) / 2;
  };
  // Запасной локальный интерполятор, не требует подключения к интернету.
  function localSeek(time) {
    Object.assign(state, initial);
    for (const item of track) {
      if (time < item.at) continue;
      const p = ease(item.ease, clamp((time - item.at) / item.duration, 0, 1));
      for (const key in item.props) state[key] = mix(state[key], item.props[key], p);
    }
  }
  function initGSAP() {
    if (!window.gsap || tl) return;
    Object.assign(state, initial);
    tl = gsap.timeline({ paused: true, defaults: { overwrite: false } });
    for (const item of track) {
      tl.to(state, { ...item.props, duration: item.duration, ease: item.ease }, item.at);
    }
    tl.to({}, { duration: 0.1 }, config.loopEnd - 0.1);
    tl.time(currentTime, true);
    document.documentElement.dataset.engine = 'gsap';
  }
  document.documentElement.dataset.engine = 'local';
  initGSAP();
  $('gsap-cdn').addEventListener('load', initGSAP);

  let mobile = false, stageWidth = 800, stageScale = 1;
  let initialized = false;
  const preload = ['img1-1.jpg','img2-1.jpg','img1-2.jpg','img2-2.jpg','but1.svg','but2.svg','but1-filled.svg','but2-filled.svg'].map(name => {
    const img = new Image(); img.src = 'images/' + name; return img;
  });
  function layout() {
    const nextMobile = params.get('format') === 'mobile' || (params.get('format') !== 'desktop' && innerWidth < config.desktopBreakpoint);
    if (!initialized || mobile !== nextMobile) {
      mobile = nextMobile;
      stageWidth = mobile ? 340 : 800;
      stage.classList.toggle('mobile', mobile);
      $('day').src = `images/img1-${mobile ? 2 : 1}.jpg`;
      night.src = `images/img2-${mobile ? 2 : 1}.jpg`;
      $('buttonImage').src = `images/but${mobile ? 2 : 1}.svg`;
      $('buttonFilled').src = `images/but${mobile ? 2 : 1}-filled.svg`;
      initialized = true;
      setupSnow();
    }
    stageScale = Math.min(1, innerWidth / stageWidth);
    stage.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
    render();
  }
  function render() {
    const startX = (stageWidth - 247) / 2;
    const endX = mobile ? 10 : 20;
    const endY = mobile ? 12 : 20;
    const finalWidth = mobile ? 120 : 205;
    const m = state.logoMove;
    logo.style.left = `${startX}px`;
    logo.style.transform = `translate(${(endX-startX)*m}px, ${(endY-46)*m}px) scale(${mix(1, finalWidth/247, m)})`;
    logo.style.opacity = state.logoAlpha;
    const clip = (1 - state.reveal) * 50;
    photo.style.clipPath = `inset(0 ${clip}% 0 ${clip}% round ${mobile ? 15 : 20}px)`;
    photo.style.opacity = Math.min(1, state.reveal * 4);
    night.style.opacity = state.evening;
    for (const element of [sminex, disclaimer]) {
      element.style.opacity = state.leftIn;
      element.style.transform = `translateY(${(1-state.leftIn)*-8}px)`;
    }
    claim.style.opacity = state.rightIn;
    claim.style.transform = `translateY(${(1-state.rightIn)*-9}px)`;
    const a1 = activeClaim === 1 ? claimAlpha : 0;
    const a2 = activeClaim === 2 ? claimAlpha : 0;
    tx1.style.opacity = a1;
    tx2.style.opacity = a2;
    tx1.style.visibility = a1 > 0 ? 'visible' : 'hidden';
    tx2.style.visibility = a2 > 0 ? 'visible' : 'hidden';
    cta.style.opacity = state.buttonIn;
    cta.style.transform = `translateY(${(1-state.buttonIn)*-8}px)`;
    $('buttonFilled').style.clipPath = `inset(0 ${(1-clamp(buttonFill,0,1))*100}% 0 0)`;
    cta.disabled = state.buttonIn < 0.9;
  }
  function seek(time) {
    currentTime = time;
    if (tl) tl.time(time, true); else localSeek(time);
    render();
  }

  // Снег — независимая от скролла непрерывная анимация, только внутри фото.
  const canvas = $('snow'), ctx = canvas.getContext('2d');
  let flakes = [], snowWidth = 364, snowHeight = 116;
  let snowImpulse = 0, snowTarget = 0;
  // Каждый новый жест меняет наклон, независимо от направления прокрутки.
  // Вертикальная составляющая всегда направлена вниз.
  let snowDirection = 1, snowDirectionTarget = 1;
  let lastSnowScroll = -Infinity;
  function updateSnowGesture(now) {
    if (now - lastSnowScroll >= config.snowGestureGapMs) snowDirectionTarget *= -1;
    lastSnowScroll = now;
  }
  const random = (a,b) => a + Math.random() * (b-a);
  function makeFlake(initialPosition, layer = Math.floor(random(0, 3))) {
    // Три группы, общий диапазон диаметра 1–3 px и прежняя плотность.
    const diameter = random(1 + layer * 2/3, 1 + (layer+1)*2/3);
    return {
      x: random(0, snowWidth),
      y: initialPosition ? random(0, snowHeight) : random(-20, -5),
      r: diameter / 2, layer,
      speed: random(22, 42),
      drift: random(12, 28),
      phase: random(0, Math.PI * 2)
    };
  }
  function setupSnow() {
    snowWidth = mobile ? 194 : 364;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(snowWidth * dpr);
    canvas.height = Math.round(snowHeight * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    flakes = Array.from({ length: mobile ? config.snowMobile : config.snowDesktop }, () => makeFlake(true));
  }
  function drawSnow(dt, now) {
    ctx.clearRect(0,0,snowWidth,snowHeight);
    for (let i=0; i<flakes.length; i++) {
      let f=flakes[i];
      const response = [0, 0.55, 1.25][f.layer] * snowImpulse;
      f.y += f.speed * (1 + response) * dt;
      f.x += (f.drift * snowDirection * (1 + response * 0.8) + Math.sin(now * 0.0012 + f.phase) * 2.5) * dt;
      if (f.x < -8) f.x = snowWidth + 8;
      if (f.x > snowWidth + 8) f.x = -8;
      if (f.y > snowHeight + 8) f = flakes[i] = makeFlake(false, f.layer);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  // Независимая анимация кнопки. Новый скролл запускает смену цвета,
  // только если предыдущий переход закончен. События не ставятся в очередь.
  let buttonFill = 0, buttonTransition = null;
  function triggerButton() {
    if (buttonTransition || state.buttonIn < 0.999) return;
    buttonTransition = { from: buttonFill, to: buttonFill === 0 ? 1 : 0, elapsed: 0 };
  }
  function updateButton(dt) {
    if (!buttonTransition) return;
    const a = buttonTransition;
    a.elapsed += dt;
    const p = clamp(a.elapsed / config.buttonColorSeconds, 0, 1);
    buttonFill = mix(a.from, a.to, ease('sine.inOut', p));
    if (p === 1) { buttonFill = a.to; buttonTransition = null; }
  }

  // Состояния сцены. Чтение защищено таймером; скролл всегда оживляет снег.
  let phase = 'intro', phaseElapsed = 0, scrollDistance = 0;
  let last = performance.now(), segment = null, scrub = null;
  let external = params.get('driver') === 'parent';
  let lastY = window.scrollY;
  // Клейм переключается только один раз за переход и доигрывает сам.
  let activeClaim = 1, claimAlpha = 1, claimChange = null;
  function switchClaim(to) {
    if (activeClaim === to || claimChange) return;
    claimChange = { to, elapsed: 0 };
  }
  function updateClaim(dt) {
    if (!claimChange) return;
    claimChange.elapsed += dt;
    const t = claimChange.elapsed;
    if (t < 0.24) claimAlpha = 1 - ease('sine.inOut', t / 0.24);
    else {
      activeClaim = claimChange.to;
      claimAlpha = ease('sine.inOut', clamp((t-0.24)/0.30, 0, 1));
      if (t >= 0.54) { claimAlpha = 1; claimChange = null; }
    }
  }
  function setPhase(next) {
    phase = next; phaseElapsed = 0; scrollDistance = 0;
    stage.dataset.phase = next;
  }
  function playSegment(name, from, to, next) {
    setPhase(name); segment = { from, to, next }; seek(from);
  }
  function reset() {
    scrub = null; claimChange = null; activeClaim = 1; claimAlpha = 1;
    snowImpulse = snowTarget = 0;
    snowDirection = snowDirectionTarget = 1;
    lastSnowScroll = -Infinity;
    buttonFill = 0; buttonTransition = null;
    playSegment('intro', 0, config.introEnd, 'waiting');
  }
  function startScrub(name, from, to, next, distance, claimTo) {
    const previous = phase;
    setPhase(name);
    scrub = { from, to, next, previous, distance, claimTo, progress: 0, target: 0, idle: 0, snapped: false };
  }
  function scrollByPixels(delta) {
    if (!Number.isFinite(delta) || Math.abs(delta) < 0.1) return;
    const amount = Math.abs(delta);
    // Ближние снежинки быстрее откликаются на движение, затем плавно успокаиваются.
    snowTarget = Math.min(1, snowTarget + amount / 85);
    updateSnowGesture(performance.now());
    triggerButton();
    if (segment) return;
    if (!scrub) {
      if (phase === 'waiting') {
        scrollDistance += amount;
        if (scrollDistance >= (mobile ? config.revealScrollMobile : config.revealScrollDesktop))
          playSegment('reveal', config.introEnd, config.dayTime, 'day');
        return;
      }
      if (phase === 'day' && phaseElapsed >= config.dayHoldSeconds)
        startScrub('toNight', config.dayTime, config.nightTime, 'night', mobile ? config.photoScrollMobile : config.photoScrollDesktop, 2);
      else if (phase === 'night' && phaseElapsed >= config.nightHoldSeconds)
        startScrub('toDay', config.nightTime, config.loopEnd, 'day', mobile ? config.photoScrollMobile : config.photoScrollDesktop, 1);
    }
    if (scrub) {
      // Пока скролл идет, положение зависит от пройденных пикселей.
      scrub.target = clamp(scrub.target + amount / scrub.distance, 0, 1);
      scrub.idle = 0; scrub.snapped = false;
    }
  }
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now-last)/1000));
    last = now; phaseElapsed += dt;
    updateClaim(dt);
    updateButton(dt);
    if (segment) {
      const duration = segment.to - segment.from;
      seek(segment.from + Math.min(phaseElapsed, duration));
      if (phaseElapsed >= duration) {
        const next = segment.next; segment = null; setPhase(next);
      }
    } else if (scrub) {
      const a = scrub;
      a.idle += dt;
      if (a.idle >= config.snapIdleSeconds && !a.snapped) {
        // После паузы — ближайшее законченное состояние, а не полупрозрачный кадр.
        a.target = a.target >= 0.5 || (a.claimTo && (activeClaim === a.claimTo || claimChange)) ? 1 : 0;
        a.snapped = true;
      }
      a.progress += (a.target - a.progress) * (1 - Math.exp(-dt * config.scrollSmoothing));
      if (Math.abs(a.progress - a.target) < 0.003) a.progress = a.target;
      if (a.claimTo && a.progress >= 0.5) switchClaim(a.claimTo);
      seek(mix(a.from, a.to, a.progress));
      if ((a.target === 1 || (a.snapped && a.target === 0)) && a.progress === a.target && !claimChange) {
        const next = a.target === 1 ? a.next : a.previous;
        scrub = null;
        if (next === 'day') seek(config.dayTime);
        setPhase(next);
        // Если переход не состоялся, повторно ждать уже прочитанный кадр не нужно.
        if (a.target === 0) phaseElapsed = next === 'day' ? config.dayHoldSeconds : config.nightHoldSeconds;
      }
    } else render();
    snowImpulse += (snowTarget - snowImpulse) * (1 - Math.exp(-dt * 9));
    snowTarget *= Math.exp(-dt * 3.5);
    // Плавный разворот траекторий, без скачка позиции снежинок.
    snowDirection += (snowDirectionTarget - snowDirection) * (1 - Math.exp(-dt * 6));
    drawSnow(dt,now);
    requestAnimationFrame(frame);
  }
  function canPageScroll() { return document.documentElement.scrollHeight > innerHeight + 1; }
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!external) scrollByPixels(y-lastY);
    lastY = y;
  }, { passive: true });
  function wheelDelta(event) { return event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1); }
  function sendGesture(delta) {
    if (external && parent !== window) parent.postMessage({ type:'sminex:gesture', delta }, '*');
    else if (!canPageScroll()) scrollByPixels(delta);
  }
  window.addEventListener('wheel', event => sendGesture(wheelDelta(event)), { passive: true });
  let touchY = null;
  window.addEventListener('touchstart', event => { touchY = event.touches[0]?.clientY ?? null; }, { passive: true });
  window.addEventListener('touchmove', event => {
    const y = event.touches[0]?.clientY;
    if (touchY !== null && y !== undefined) sendGesture(touchY-y);
    touchY = y ?? null;
  }, { passive: true });
  window.addEventListener('touchend', () => { touchY = null; }, { passive: true });
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data || typeof event.data !== 'object') return;
    if (event.data.type === 'sminex:scroll') { external = true; scrollByPixels(Number(event.data.delta)); }
    if (event.data.type === 'sminex:reset') reset();
  });
  // Для интеграции без iframe: window.SminexBanner.scroll(deltaY).
  window.SminexBanner = { scroll: scrollByPixels, reset };
  cta.addEventListener('click', () => {
    const url = params.get('clickTag') || window.clickTag || config.clickTag;
    if (url && /^https?:\/\//i.test(url)) window.open(url,'_blank','noopener');
    else if (parent !== window) parent.postMessage({ type:'sminex:click' }, '*');
  });
  window.addEventListener('resize', layout, { passive: true });
  layout();
  reset();
  if (parent !== window) parent.postMessage({ type: "sminex:ready" }, "*");
  requestAnimationFrame(frame);
})();
