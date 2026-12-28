'use strict';
const $ = selector => document.querySelector(selector);
const film = $('#film'), timeline = $('#seek'), lines = $('#lines');
// Rank within each language. A mixed interruption is one tag, not two.
function compareExamples(a,b){
  const mixed=c=>Number(c.overlap>0 && c.interruptionType==='mixed');
  return a.language.localeCompare(b.language)
    || interactions(b).length-interactions(a).length
    || Number(!!b.revisionRole)-Number(!!a.revisionRole)
    || mixed(b)-mixed(a)
    || Number(b.revisionRole==='assistant')-Number(a.revisionRole==='assistant')
    || Number(b.interruptionType==='visual')-Number(a.interruptionType==='visual')
    || a.id.localeCompare(b.id);
}
const clips=[...window.examples].sort(compareExamples);
const byId=new Map(clips.map(clip=>[clip.id,clip]));
function group(lang){
  return clips.filter(clip=>clip.language===lang);
}
const interactionNames={
  interruption:['User Interruption','用户打断'],
  userRevision:['User Self-Revision','用户自我修正'],
  assistantRevision:['Assistant Self-Revision','助手自我修正']
};
const interruptionTypes={
  visual:['Visual only','仅画面'],
  semantic:['Speech only','仅话语'],
  mixed:['Visual + speech','画面与话语']
};
function interactionLabel(clip,kind){
  const name=ui(...interactionNames[kind]);
  const type=interruptionTypes[clip.interruptionType];
  return kind==='interruption' && type ? name+ui(': ','：')+ui(...type) : name;
}
function revisionType(clip){
  if(clip.revisionRole) return clip.revisionRole+'Revision';
}
function interactions(clip){
  return [revisionType(clip),clip.overlap>0 && 'interruption'].filter(Boolean);
}
let activeFilter='all';
const matchesFilter=(clip,type)=>type==='all'||interactions(clip).includes(type)||
  (clip.overlap>0 && clip.interruptionType===type);
const currentGroup=()=>group(current.language).filter(clip=>matchesFilter(clip,activeFilter));
const pad = n => String(n).padStart(2,'0');
const clock = t => pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60);
let wordTracks=[], frameId;
let current, lastLine = -1;
const ui=pageLanguage.pick;
const roleName=role=>role==='user'?ui('User','用户'):ui('Assistant','助手');

const mp3=$('#solo'), trackButtons=document.querySelectorAll('[data-track]');
let solo=mp3, speaker=null, channelPlayer, requestedTime=0;
const soloMode=$('#solo-mode');
soloMode.onclick=()=>playMoment();
function updateTracks(){
  soloMode.hidden=!speaker;
  soloMode.className=speaker || '';
  if(speaker){
    soloMode.textContent=ui('Solo · ','单轨 · ')+roleName(speaker);
    soloMode.title=ui('Play both speakers','恢复双轨播放');
    soloMode.setAttribute('aria-label',soloMode.textContent+' · '+soloMode.title);
  }
  for(const button of trackButtons){
    const selected=button.dataset.track===speaker;
    const playing=selected && !solo.paused;
    const label=ui((playing?'Pause ':'Play ')+button.dataset.track+' audio only', (playing?'暂停':'单独收听')+roleName(button.dataset.track)+'语音');
    button.title=label;
    button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(selected));
    button.querySelector('use').setAttribute('href',playing?'#pause':'#play');
  }
}
function leaveSolo(){
  $('#solo-error').hidden=true;
  solo.pause();
  solo=mp3;
  speaker=null;
  updateTracks();
}
function soloError(){
  leaveSolo();
  $('#solo-error').hidden=false;
  position();
}
// Both MP3s use the original clip clock. Skip long gaps without shifting timestamps.
function nextTurn(t){
  return current.turns.find(turn=>turn.role===speaker && turn.end>t);
}
// A preview or media host may serve the videos but lack the standalone MP3s.
// Read just one channel from a separate audio element, keeping the video paused.
function createChannelPlayer(){
  const audio=new Audio();
  audio.crossOrigin='anonymous';
  const context=new AudioContext();
  const source=context.createMediaElementSource(audio);
  const splitter=context.createChannelSplitter(2);
  source.connect(splitter);
  bindTrack(audio);
  return {audio,context,splitter};
}
function trackFailed(track){
  if(!speaker || track!==solo) return;
  if(track!==mp3) return soloError();
  const t=mp3.currentTime || requestedTime;
  mp3.pause();
  try {
    channelPlayer ??= createChannelPlayer();
    const {audio,splitter}=channelPlayer;
    solo=audio;
    splitter.disconnect();
    splitter.connect(channelPlayer.context.destination,speaker==='assistant'?1:0);
    if(audio.src!==film.src || audio.error) audio.src=film.src;
    playTrack(t);
  } catch {
    soloError();
  }
}
function playTrack(t){
  const track=solo, src=track.src;
  const turn=nextTurn(t);
  requestedTime=turn ? Math.max(turn.start,t) : nextTurn(0).start;
  track.currentTime=requestedTime;
  if(track!==mp3) channelPlayer.context.resume().catch(()=>trackFailed(track));
  track.play().catch(error=>{
    if(error.name!=='AbortError' && track.src===src) trackFailed(track);
  });
  updateTracks();
  position();
}
function toggleTrack(role){
  if(role===speaker && !solo.paused){
    solo.pause();
    return;
  }
  const source=speaker ? solo : film;
  const t=source.ended ? 0 : source.currentTime;
  film.pause();
  $('#solo-error').hidden=true;
  if(role!==speaker){
    solo.pause();
    speaker=role;
    solo=mp3;
    mp3.src='./media/'+current.id+'-'+role+'.mp3';
  }
  whenVideoInView(()=>playTrack(t));
}
for(const button of trackButtons) button.onclick=()=>toggleTrack(button.dataset.track);
function bindTrack(track){
  track.onplay=track.onpause=()=>{
    updateTracks();
    if(speaker && track===solo) followPlayback();
  };
  track.onerror=()=>{if(track.error) trackFailed(track);};
  track.ontimeupdate=()=>{
    if(!speaker || solo!==track) return;
    const next=nextTurn(track.currentTime);
    if(!track.paused && !track.seeking){
      if(!next) track.pause();
      else if(next.start-track.currentTime>.5) track.currentTime=next.start;
    }
    position();
  };
  track.onseeked=position;
}
bindTrack(mp3);

function setupVideoWall(){
  const film=$('#mosaic'), canvas=$('.scene-wall'), poster=$('.video-wall img');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const portrait=matchMedia('(max-width: 800px)');
  // Each backdrop is one tiled video. Crop the tiles independently without extra decoders.
  function draw(){
    const source=film.readyState>=2?film:poster;
    const sw=source.videoWidth||source.naturalWidth, sh=source.videoHeight||source.naturalHeight;
    if(!sw || !sh)return;
    const narrow=sw<sh, cols=narrow?4:6;
    const cellW=(sw+4)/cols, cellH=(sh+4)/(24/cols);
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio,2);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    // Keep all 24 scenes visible, including those behind the title.
    const rows=24/cols, gap=Math.min(6,w*.0045);
    const width=(w+gap)/cols-gap, height=(h+gap)/rows-gap;
    const crop=Math.min((cellW-8)/width,(cellH-8)/height);
    const radius=Math.min(9,width*.04);
    for(let row=0;row<rows;row++){
      for(let col=0;col<cols;col++){
        const x=col*(width+gap),y=row*(height+gap);
        const cx=(col+.5)*cellW-2,cy=(row+.5)*cellH-2;
        ctx.save();
        ctx.beginPath();
        if(ctx.roundRect)ctx.roundRect(x,y,width,height,radius);
        else ctx.rect(x,y,width,height);
        ctx.clip();
        ctx.drawImage(source,cx-width*crop/2,cy-height*crop/2,width*crop,height*crop,x,y,width,height);
        ctx.restore();
      }
    }
  }
  function loadVideo(){
    film.src=portrait.matches?'./portrait.mp4':'./mosaic.mp4';
  }
  poster.onload=draw;
  new ResizeObserver(draw).observe(canvas);
  if(film.requestVideoFrameCallback){
    const next=()=>{draw();film.requestVideoFrameCallback(next);};
    film.requestVideoFrameCallback(next);
  }else film.ontimeupdate=draw;
  portrait.onchange=loadVideo;
  loadVideo();
}
setupVideoWall();

$('.watch').onclick=event=>{
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return;
  event.preventDefault();
  if(location.hash!=='#examples') history.pushState(null,'','#examples');
  playMoment(current.highlightStart, {alignPlayer:true});
};

function plot(){
  const canvas = $('.waveform canvas');
  const {width,height} = canvas.getBoundingClientRect();
  if(!width || !height) return;
  positionWaveEvents(width);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width*ratio);
  canvas.height = Math.round(height*ratio);
  const ctx=canvas.getContext('2d');
  ctx.setTransform(ratio,0,0,ratio,0,0);
  // Subtle horizontal divider between user (top) and assistant (bottom) channels
  ctx.fillStyle='rgba(15, 23, 42, 0.06)';
  ctx.fillRect(0, Math.round(height*0.5), width, 1);
  const palette=getComputedStyle(canvas);
  current.peaks.forEach((levels,channel)=>{
    const y=height*(.25+channel*.5);
    ctx.fillStyle=palette.getPropertyValue(channel?'--assistant':'--user').trim();
    ctx.globalAlpha=.14;
    ctx.fillRect(0, y-.5, width, 1);
    ctx.globalAlpha=1;
    const step=2.8, barW=1.7;
    const n=Math.max(1,Math.floor(width/step));
    for(let i=0;i<n;i++){
      const start=Math.round(levels.length*i/n), end=Math.round(levels.length*(i+1)/n);
      const peak=Math.max(0,...levels.slice(start,end));
      const amp=Math.max(1.2,peak*height*.0022);
      const x=(i+.5)*width/n-barW/2;
      if(ctx.roundRect && amp>2){
        ctx.beginPath();
        ctx.roundRect(x,y-amp,barW,amp*2,1);
        ctx.fill();
      }else{
        ctx.fillRect(x,y-amp,barW,amp*2);
      }
    }
  });
}
// MFA boundaries use clip seconds for each speaker, including overlapping speech.
// Keep punctuation, whitespace and the original correction mark outside word spans.
function renderWords(entry,turn,lang){
  const [before,revision]=turn[lang].split('|');
  const words=turn.words || [];
  const tokenPattern=/[A-Za-z]+(?:['’][A-Za-z]+)*|[\u3400-\u9fff]|\d+/g;
  const tokens=turn[lang].match(tokenPattern) || [];
  const aligned=words.length===tokens.length && words.every(([text],i)=>text===tokens[i]);
  const spans=[];
  function append(parent,text){
    if(!aligned){parent.append(text);return;}
    let offset=0;
    for(const match of text.matchAll(tokenPattern)){
      const [,start,end]=words[spans.length];
      const span=document.createElement('span');
      span.textContent=match[0];
      span.dataset.start=start;

      parent.append(text.slice(offset,match.index),span);
      spans.push({span,start,end});
      offset=match.index+match[0].length;
    }
    parent.append(text.slice(offset));
  }
  append(entry,before);
  if(revision){
    const mark=document.createElement('mark');
    append(mark,revision);
    entry.append(mark);
  }
  entry.onclick=event=>playMoment(Number(event.target.dataset.start ?? turn.start));
  return {spans,active:null};
}
// timeupdate alone can skip short words. Follow the playing media's clock.
// Reading earlier turns should not compete with automatic transcript scrolling.
const resumeFollow=$('#resume-follow');
function browseTranscript(event){
  if(event.type==='wheel' && (!event.deltaY || (event.deltaY<0 && lines.scrollTop===0)))return;
  if(lines.scrollHeight>lines.clientHeight) resumeFollow.hidden=false;
}
lines.addEventListener('wheel',browseTranscript,{passive:true});
lines.addEventListener('touchmove',browseTranscript,{passive:true});
lines.addEventListener('keydown',event=>{
  if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(event.key)) browseTranscript(event);
});
resumeFollow.onclick=()=>{
  resumeFollow.hidden=true;
  lastLine=-1;
  position();
  // During a pause, return to the next turn instead of leaving an old turn in view.
  if(lastLine<0){
    const t=speaker?solo.currentTime:film.currentTime;
    const next=current.turns.findIndex(turn=>turn.start>=t && (!speaker||turn.role===speaker));
    lines.scrollTop=next<0 ? lines.scrollHeight : Math.max(0,lines.children[next].offsetTop-12);
  }
  lines.focus({preventScroll:true});
};

function followPlayback(){
  cancelAnimationFrame(frameId);
  syncPlayhead(speaker ? solo.currentTime : film.currentTime);
  if(!(speaker ? solo : film).paused) frameId=requestAnimationFrame(followPlayback);
}
function position(){
  const t=speaker ? solo.currentTime : film.currentTime;
  timeline.value=t;
  timeline.setAttribute('aria-valuetext',clock(t)+ui(' of ',' / ')+clock(current.duration));
  syncPlayhead(t);
}
const momentLinks=[];
function highlightMoments(){
  // Both events can refer to the same turn.
  for(const {line} of momentLinks) line?.classList.remove('moment-highlight');
  for(const {button,marker,line} of momentLinks){
    const highlighted=button.classList.contains('is-active') ||
      button.classList.contains('previewing') || marker.classList.contains('previewing');
    marker.classList.toggle('moment-highlight',highlighted);
    button.classList.toggle('moment-highlight',highlighted);
    if(highlighted) line?.classList.add('moment-highlight');
  }
}
function syncPlayhead(t){
  const ratio=current.duration ? Math.min(1,Math.max(0,t/current.duration)) : 0;
  const pct=(ratio*100)+'%';
  $('#needle').style.left=pct;
  const fill=$('#played-fill');
  if(fill) fill.style.width=pct;
  const readout=$('#play-clock');
  if(readout) readout.textContent=clock(t)+' / '+clock(current.duration);
  for(const {button:btn} of momentLinks){
    const at=Number(btn.dataset.at);
    const active=Number.isFinite(at) && t>=Number(btn.dataset.replayStart) && t<=at+3.5 && (!(speaker?solo:film).paused || t>0);
    if(btn.classList.contains('is-active')!==active){
      btn.classList.toggle('is-active',active);
      highlightMoments();
      btn.querySelector('use').setAttribute('href',active?'#replay':'#play');
    }
  }
  updateWords(t);
}
function updateWords(t){
  let active=-1, moved=false;
  current.turns.forEach((turn,i)=>{
    const here=(!speaker || speaker===turn.role) && t>=turn.start && t<turn.end;
    lines.children[i].classList.toggle('active',here);
    const track=wordTracks[i];
    const word=here ? track.spans.find(w=>t>=w.start && t<w.end) : null;
    if(word!==track.active){
      track.active?.span.classList.remove('spoken');
      word?.span.classList.add('spoken');
      track.active=word;
      if(word) moved=true;
    }
    if(here) active=i;
  });
  if(resumeFollow.hidden && active>=0 && (active!==lastLine || moved)){
    const item=lines.children[active];
    // Keep the spoken word visible even when a long turn fills the panel.
    const target=item.offsetHeight>lines.clientHeight ? wordTracks[active].active?.span || item : item;
    if(target.offsetTop<lines.scrollTop || target.offsetTop+target.offsetHeight>lines.scrollTop+lines.clientHeight){
      const nextTop=Math.max(0,target.offsetTop-22);
      const smooth=!(speaker?solo:film).paused && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      lines.scrollTo({top:nextTop,behavior:smooth?'smooth':'auto'});
    }
  }
  lastLine=active;
}
function playFrom(t){
  cancelPendingPlayback();
  if(speaker && t===undefined) t=solo.ended ? 0 : solo.currentTime;
  leaveSolo();
  if(t!==undefined) {
    resumeFollow.hidden=true;
    lastLine=-1;
    film.currentTime=Math.max(0,t);
  }
  film.play().catch(e=>{if(e.name!=='AbortError') $('#error').hidden=false;});
}
// Preview the interval from the annotated cue onset to the user's first sound.
function previewCue(kind){
  const gap=$('#cue-gap');
  const cue=kind || (current.visualTrigger!=null ? 'visual' : 'semantic');
  const start=cue==='visual' ? current.visualTrigger : current.semanticTrigger?.start;
  gap.hidden=start==null;
  if(!gap.hidden){
    const label=cue==='visual' ? ui('Visual cue','画面变化') : ui('Spoken cue','话语起点');
    gap.textContent=label+' '+start.toFixed(3)+' s → '+ui('User','用户')+' '+current.at.toFixed(3)+' s · '+Math.round((current.at-start)*1000)+' ms';
  }
  for(const el of document.querySelectorAll('#triggers button, #trigger-track i')){
    el.classList.toggle('previewing',!!kind && el.classList.contains(kind));
  }
  for(const el of lines.querySelectorAll('.trigger-word')){
    el.classList.toggle('previewing',kind==='semantic');
  }
}
function cueAt(time,tolerance){
  const phrase=current.semanticTrigger;
  if(current.visualTrigger!=null && Math.abs(current.visualTrigger-time)<=tolerance &&
    (!phrase || Math.abs(current.visualTrigger-time)<Math.abs(phrase.start-time)))return 'visual';
  if(phrase && time>=phrase.start-tolerance && time<=phrase.end)return 'semantic';
}

function renderTriggers(){
  const links=$('#triggers'), track=$('#trigger-track');
  $('#cue-gap').hidden=true;
  links.replaceChildren();
  track.replaceChildren();
  links.hidden=current.visualTrigger==null && !current.semanticTrigger;
  $('#cue-details').hidden=links.hidden;
  if(links.hidden) return;
  const percent=t=>100*t/current.duration+'%';
  function add(kind,label,start,end){
    const link=document.createElement('button');
    link.className=kind;
    const time=document.createElement('time');
    time.textContent=(Math.round(start*100)/100).toFixed(2)+' s';
    link.append(label,time);
    link.onclick=()=>playMoment(start);
    if(kind!=='onset'){
      link.onpointerenter=link.onfocus=()=>previewCue(kind);
      link.onpointerleave=link.onblur=()=>previewCue();
    }
    links.append(link);
    const pin=document.createElement('i');
    pin.className=kind;
    pin.style.left=percent(start);
    if(end!=null)pin.style.width=percent(end-start);
    track.append(pin);
    return link;
  }
  if(current.visualTrigger!=null)
    add('visual',ui('Visual trigger','视觉触发'),current.visualTrigger);
  const phrase=current.semanticTrigger;
  if(phrase){
    const link=add('semantic',ui('Spoken trigger','语义触发'),phrase.start,phrase.end);
    link.title=phrase.text;
    for(const {span,start,end} of wordTracks[phrase.turn].spans){
      const mid=(start+end)/2;
      span.classList.toggle('trigger-word',mid>=phrase.start && mid<phrase.end);
    }
  }
  add('onset',ui('User starts','用户开口'),current.at);
  previewCue();
}
function renderEvents(lang){
  renderTriggers();
  const zh=lang==='zh', list=$('#events'), markers=$('#wave-events');
  for(const {line} of momentLinks) line?.classList.remove('moment-highlight');
  momentLinks.length=0;
  markers.replaceChildren();
  list.replaceChildren();
  $('#moments-title').textContent=zh?'关键交互片段':'Key moments';
  const events=[];
  const first=lines.querySelector('mark span[data-start]');
  if(first && current.revisionRole){
    const at=Number(first.dataset.start);
    const start=current.turns[Array.from(lines.children).indexOf(first.closest('button'))].start;
    const kind=revisionType(current);
    events.push({at,kind,label:ui(...interactionNames[kind]),play:Math.max(start-.3,at-4.5,0)});
  }
  $('#overlap').hidden=!(current.overlap>0);
  if(current.overlap>0){
    const label=ui('Interruption','用户打断');
    events.push({at:current.at,kind:'interruption',label,play:current.interruptionReplayStart ?? Math.max(0,current.at-3)});
  }
  events.sort((a,b)=>a.at-b.at);
  for(const [i,event] of events.entries()){
    const b=document.createElement('button');
    b.className=event.kind;
    b.id=i===0?'highlight':'jump';
    b.innerHTML='<svg aria-hidden="true"><use href="#play"/></svg><time></time><span></span>';
    b.querySelector('time').textContent=clock(event.at);
    b.querySelector('span').textContent=event.label;
    b.dataset.kind=event.kind;
    b.dataset.at=event.at;
    b.dataset.replayStart=event.play;
    if(event.kind==='interruption'){
      const detail=document.createElement('small');
      const type=interruptionTypes[current.interruptionType];
      detail.textContent=(type?ui(...type)+' · ':'')+(zh?'重叠 ':'Overlap ')+Math.round(current.overlap*1000)+' ms';
      b.append(detail);
    }
    if(event.kind!=='interruption'){
      const detail=document.createElement('small');
      const phrase=first.closest('mark').textContent.trim();
      detail.textContent='“'+phrase+'”';
      detail.lang=current.language;
      b.append(detail);
    }
    b.title=(zh?'从这里开始播放 ':'Play from ')+clock(event.play);
    if(event.kind!=='interruption') b.title+=' · '+first.closest('mark').textContent.trim();
    b.onclick=()=>playMoment(event.play);
    list.append(b);

    const marker=document.createElement('button');
    marker.type='button';
    marker.dataset.kind=event.kind;
    marker.dataset.role=event.kind==='interruption' ? 'user' : current.revisionRole;
    marker.dataset.at=event.at;
    const centiseconds=Math.round(event.at*100);
    const timestamp=clock(centiseconds/100)+'.'+pad(centiseconds%100);
    marker.innerHTML='<span><b></b><time></time></span>';
    marker.querySelector('b').textContent=event.kind==='interruption'
      ? ui('Interruption','打断') : ui('Self-Revision','自我修正');
    marker.querySelector('time').textContent=timestamp;
    marker.title=event.label+' '+timestamp;
    marker.setAttribute('aria-label',marker.title);
    marker.onclick=()=>playMoment(event.at);
    markers.append(marker);

    const line=event.kind==='interruption'
      ? lines.children[current.turns.findIndex(turn=>turn.role==='user' && turn.start===event.at)]
      : first.closest('button');
    momentLinks.push({button:b,marker,line});
    for(const control of [b,marker]){
      let previousTop;
      control.onpointerenter=control.onfocus=e=>{
        if(e.pointerType==='touch' || (e.type==='focus' && !control.matches(':focus-visible')))return;
        control.classList.add('previewing');
        highlightMoments();
        if(!line || !(speaker?solo:film).paused || !resumeFollow.hidden || !lines.clientHeight)return;
        if(line.offsetTop<lines.scrollTop || line.offsetTop+line.offsetHeight>lines.scrollTop+lines.clientHeight){
          previousTop ??= lines.scrollTop;
          lines.scrollTop=Math.max(0,line.offsetTop-12);
        }
      };
      control.addEventListener('click',()=>{previousTop=undefined;});
      control.onpointerleave=control.onblur=()=>{
        control.classList.remove('previewing');
        highlightMoments();
        if(previousTop!=null && (speaker?solo:film).paused && resumeFollow.hidden) lines.scrollTop=previousTop;
        previousTop=undefined;
      };
    }
  }
  $('.moment').hidden=false;
}
function positionWaveEvents(width){
  // Keep each dot at the exact onset. Only its caption shifts near an edge.
  const markers=[...$('#wave-events').children];
  function place(marker,compact){
    const x=width*Number(marker.dataset.at)/current.duration;
    marker.style.left=x+'px';
    marker.querySelector('time').hidden=compact;
    const label=marker.querySelector('span');
    const size=label.getBoundingClientRect().width;
    const left=Math.max(0,Math.min(x-size/2,width-size));
    label.style.left=(marker.offsetWidth/2+left-x)+'px';
    return {left,right:left+size};
  }
  const positions=markers.map(marker=>place(marker,false));
  if(markers.length===2 && markers[0].dataset.role===markers[1].dataset.role &&
     positions[0].right+6>positions[1].left){
    markers.forEach(marker=>place(marker,true));
  }
}
function transcript(lang){

  lines.lang=lang;
  lines.replaceChildren();
  wordTracks=[];
  resumeFollow.hidden=true;
  lines.scrollTop=0;
  lastLine=-1;
  for(const code of ['en','zh']) $('#'+code).setAttribute('aria-pressed',code===lang);
  for(const t of current.turns){
    const entry=document.createElement('button');
    const who=document.createElement('b'), when=document.createElement('time');
    entry.className=t.role;
    who.append(document.createTextNode(''));
    when.textContent=clock(t.start);
    who.append(when);
    entry.append(who);
    wordTracks.push(renderWords(entry,t,lang));
    lines.append(entry);
  }
  localizePlayer();
}
const lastExample=new Map();
function select(index,update=true){
  cancelPendingPlayback();
  leaveSolo();
  current=clips[index];
  $('#cue-details').open=false;
  if(!matchesFilter(current,activeFilter)) activeFilter='all';
  lastExample.set(current.language,index);
  film.pause();
  $('#error').hidden=true;
  $('#start').hidden=false;
  film.poster='./media/'+current.id+'.jpg';
  film.src='./media/'+current.id+'.mp4'+(current.videoEnd ? '?hold-frame' : '');
  timeline.max=current.duration;
  $('#overlap').style.left=(100*current.at/current.duration)+'%';
  $('#overlap').style.width=(100*current.overlap/current.duration)+'%';
  transcript(current.language);
  plot();
  if(update) history.replaceState(null,'','#'+current.id);
}
const filters=$('#interaction-filters');
for(const type of ['all',...Object.keys(interactionNames)]){
  const button=document.createElement('button');
  button.dataset.kind=type;
  button.setAttribute('aria-controls','choices');
  button.onclick=()=>applyFilter(type);
  filters.append(button);
}
const cueFilters=$('#cue-filters');
for(const button of cueFilters.children){
  button.onclick=()=>applyFilter(button.dataset.cue);
}
function applyFilter(type){
  if(activeFilter===type)return;
  const target=matchesFilter(current,type) ? current
    : group(current.language).find(clip=>matchesFilter(clip,type));
  if(!target)return;
  activeFilter=type;
  if(target===current)renderGallery();
  else select(clips.indexOf(target));
}
function renderGallery(){
  filters.setAttribute('aria-label',ui('Filter examples by interaction','按交互类型筛选样例'));
  const examples=group(current.language);
  const mainFilter=Object.hasOwn(interruptionTypes,activeFilter)?'interruption':activeFilter;
  for(const button of filters.children){
    const type=button.dataset.kind;
    const count=examples.filter(clip=>matchesFilter(clip,type)).length;
    button.disabled=!count;
    button.setAttribute('aria-pressed',String(mainFilter===type));
    button.textContent=type==='all'?ui('All','全部'):ui(...interactionNames[type]);
    const total=document.createElement('span');
    total.textContent=count;
    button.append(total);
  }
  cueFilters.hidden=mainFilter!=='interruption';
  for(const button of cueFilters.children){
    button.disabled=!examples.some(clip=>matchesFilter(clip,button.dataset.cue));
    button.setAttribute('aria-pressed',String(activeFilter===button.dataset.cue));
  }
  const bar=$('#choices'), visible=currentGroup();
  bar.classList.toggle('single-choice',visible.length===1);
  Array.from(bar.children).forEach((b,i)=>{
    b.hidden=!visible.includes(clips[i]);
    b.setAttribute('aria-current',clips[i]===current);
  });
  const selected=bar.querySelector('[aria-current=true]').getBoundingClientRect();
  const viewport=bar.getBoundingClientRect();
  if (selected.left<viewport.left || selected.right>viewport.right) {
    bar.scrollLeft+=(selected.left+selected.right-viewport.left-viewport.right)/2;
  }
  $('#counter').textContent=pad(visible.indexOf(current)+1)+' / '+pad(visible.length);
  $('.screen .step').hidden=visible.length===1;
  for(const control of [$('#prev'),$('#next')]) control.disabled=visible.length<2;
}
clips.forEach((s,i)=>{
  const button=document.createElement('button');
  const cover=document.createElement('span'),img=document.createElement('img'),time=document.createElement('time');
  cover.className='thumb';
  img.src='./media/'+s.id+'.jpg';
  img.alt='';
  time.textContent=clock(s.duration);
  cover.append(img,time);
  const title=document.createElement('span');
  title.className='choice-title';
  const summary=document.createElement('span');
  summary.className='choice-summary';
  const kind=document.createElement('span');
  kind.className='choice-kind';
  summary.append(title,kind);
  button.append(cover,summary);
  button.onkeydown=event=>{
    if(event.metaKey||event.altKey||event.ctrlKey)return;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    const options=[...$('#choices').children].filter(option=>!option.hidden);
    const delta=event.key==='ArrowLeft'?-1:1;
    const target=event.key==='Home'?options[0]:event.key==='End'?options.at(-1):
      options[(options.indexOf(button)+delta+options.length)%options.length];
    target?.focus();
  };
  button.onclick=()=>{
    const screen=film.closest('.screen');
    const before=screen.getBoundingClientRect();
    if(current===s){revealVideoIfNeeded();return;}
    select(i);
    // A different number of key moments can change the height above the video.
    if(videoInView(before)){
      const shift=screen.getBoundingClientRect().top-before.top;
      if(Math.abs(shift)>=1) window.scrollBy({top:shift,behavior:'instant'});
    }else revealVideoIfNeeded();
  };
  $('#choices').append(button);
});
// Switch complete examples: audio, video, transcript and waveform always travel together.
for(const button of document.querySelectorAll('.languages button')){
  const lang=button.id;
  const examples=group(lang);
  button.querySelector('span').textContent=examples.length;
  button.onclick=()=>{
    if(current.language===lang)return;
    const previous=clips[lastExample.get(lang)];
    const target=previous && matchesFilter(previous,activeFilter) ? previous
      : examples.find(clip=>matchesFilter(clip,activeFilter)) ?? examples[0];
    select(clips.indexOf(target));
  };
}
const theater=$('#theater');
function labelTheater(){
  theater.title=theater.getAttribute('aria-pressed')==='true'
    ?ui('Show transcript','显示转写'):ui('Theater mode','影院模式');
  theater.setAttribute('aria-label',theater.title);
}
function localizePlayer(){
  const lang=pageLanguage.code;
  $('#scene').textContent=current.title[lang];
  film.setAttribute('aria-label',current.title[lang]);
  const note=$('#edit-note');
  note.hidden=!current.editNote;
  note.open=false;
  note.querySelector('summary').textContent=ui('Edited audio','配音修改说明');
  note.querySelector('p').textContent=current.editNote?.[lang] || '';
  for(const [i,entry] of Array.from(lines.children).entries()){
    const who=entry.querySelector('b');
    who.lang=lang;
    const turn=current.turns[i];
    who.firstChild.data=roleName(turn.role);
    const interruption=turn.role==='user' && current.overlap>0 && Math.abs(current.at-turn.start)<0.05;
    if(interruption || entry.querySelector('mark')){
      who.dataset.event=interruption ? ui('Interruption','打断') : ui('Self-revision','自我修正');
      who.dataset.kind=interruption ? 'interruption' : revisionType(current);
    }
  }
  for(const span of lines.querySelectorAll('[data-start]')){
    span.title=ui('Play from ','从这里播放 ')+clock(Number(span.dataset.start));
  }
  Array.from($('#choices').children).forEach((button,i)=>{
    const clip=clips[i];
    button.querySelector('.choice-title').textContent=clip.title[lang];
    const kind=button.querySelector('.choice-kind');
    kind.dataset.kind=revisionType(clip)||'interruption';
    kind.textContent=clip.revisionRole==='assistant'?ui('Assistant revision','助手修正'):
      clip.revisionRole==='user'?ui('User revision','用户修正'):ui(...(interruptionTypes[clip.interruptionType] ?? interactionNames.interruption));
    const audioName=clip.language==='en'?ui('English','英文'):ui('Chinese','中文');
    const description=[clip.title[lang],...interactions(clip).map(kind=>interactionLabel(clip,kind))].join(', ');
    button.title=description;
    button.setAttribute('aria-label',audioName+ui(' dialogue: ','对话，')+description);
  });
  renderGallery();
  labelTheater();
  updateTracks();
  renderEvents(lang);
  position();
  plot();
}
function defaultExample(){
  return lastExample.get(pageLanguage.code) ?? clips.indexOf(group(pageLanguage.code)[0]);
}
document.addEventListener('page-language',()=>{
  // Keep a chosen clip or an ongoing conversation when translating the interface.
  if(!byId.has(location.hash.slice(1)) && current.language!==pageLanguage.code &&
     film.paused && !film.currentTime && !speaker && activeFilter==='all'){
    select(defaultExample(),false);
  }else localizePlayer();
});
function setTheater(enabled){
  $('#demo-player').classList.toggle('theater',enabled);
  theater.setAttribute('aria-pressed',String(enabled));
  labelTheater();
  if(!enabled){lastLine=-1;position();}
  $(enabled?'.player-frame':'#examples').scrollIntoView({block:'start'});
}
theater.onclick=()=>setTheater(theater.getAttribute('aria-pressed')!=='true');
window.addEventListener('keydown',event=>{
  if($('#figure-viewer').open) return;
  if(event.key==='Escape' && !document.fullscreenElement && theater.getAttribute('aria-pressed')==='true'){
    setTheater(false);
    return;
  }
  if(event.metaKey || event.ctrlKey || event.altKey) return;
  const tag=document.activeElement?.tagName;
  const inControl=tag==='BUTTON' || tag==='A' || tag==='SUMMARY' || tag==='TEXTAREA' || tag==='SELECT' ||
    (tag==='INPUT' && document.activeElement!==timeline);
  if(inControl) return;
  const playerRect=$('.player-frame')?.getBoundingClientRect();
  const playerVisible=playerRect && playerRect.bottom>80 && playerRect.top<innerHeight-80;
  if(!playerVisible) return;
  if(event.code==='Space'){
    event.preventDefault();
    const activeMedia=speaker ? solo : film;
    if(activeMedia.paused){
      if(speaker) whenVideoInView(()=>playTrack(solo.ended ? 0 : solo.currentTime));
      else playMoment();
    }else activeMedia.pause();
  }else if((event.key==='ArrowLeft' || event.key==='ArrowRight') && document.activeElement!==timeline){
    event.preventDefault();
    const delta=event.key==='ArrowRight' ? 3 : -3;
    const activeMedia=speaker ? solo : film;
    activeMedia.currentTime=Math.min(current.duration,Math.max(0,activeMedia.currentTime+delta));
    position();
  }else if((event.key==='t' || event.key==='T') && innerWidth>760){
    setTheater(theater.getAttribute('aria-pressed')!=='true');
  }
});
// Waveform hover cursor & timestamp preview
{
  const wave=$('.waveform'), hover=$('#hover-cursor'), hoverTime=hover?.querySelector('time');
  if(wave && hover && hoverTime){
    let lastCue;
    timeline.addEventListener('pointermove',event=>{
      if(!current?.duration) return;
      const rect=wave.getBoundingClientRect();
      const ratio=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));
      const x=ratio*rect.width;
      const cue=cueAt(ratio*current.duration,6*current.duration/rect.width);
      if(lastCue!==cue) previewCue(cue);
      lastCue=cue;
      hover.style.left=x+'px';
      hover.classList.add('visible');
      hoverTime.textContent=clock(ratio*current.duration);
      hover.dataset.edge=ratio<0.08?'left':ratio>0.92?'right':'';
    });
    timeline.addEventListener('pointerleave',()=>{hover.classList.remove('visible');lastCue=undefined;previewCue();});
  }
}
function stepExample(delta){
  const list=currentGroup();
  select(clips.indexOf(list[(list.indexOf(current)+delta+list.length)%list.length]));
}
$('#prev').onclick=()=>stepExample(-1);
$('#next').onclick=()=>stepExample(1);
$('#start').onclick=()=>playMoment();
// Keep the gallery in place while the viewer can still see most of the video.
function videoInView(bounds){
  const top=$('header').getBoundingClientRect().bottom;
  const visible=Math.min(innerHeight,bounds.bottom)-Math.max(top,bounds.top);
  return visible>=Math.min(bounds.height,innerHeight-top)/2;
}
function revealVideoIfNeeded(){
  const screen=film.closest('.screen');
  if(videoInView(screen.getBoundingClientRect()))return;
  screen.scrollIntoView({
    block:'nearest',inline:'nearest',
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  });
}
let pendingPlayback;
function cancelPendingPlayback(){
  cancelAnimationFrame(pendingPlayback);
}
function playMoment(start,options){
  whenVideoInView(()=>playFrom(start),options);
}
function whenVideoInView(play,{alignPlayer=false}={}){
  cancelPendingPlayback();
  const screen=film.closest('.screen');
  const frame=$('.player-frame');
  const top=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  const bounds=screen.getBoundingClientRect();
  const available=innerHeight-top;
  const visible=Math.min(innerHeight,bounds.bottom)-Math.max(header.getBoundingClientRect().bottom,bounds.top);
  // Local controls shouldn't move an already visible video. Feature links always align it.
  if(!alignPlayer && visible>=Math.min(bounds.height,available)-1) return play();

  film.pause();
  solo.pause();
  const fits=bounds.bottom-frame.getBoundingClientRect().top<=available;
  const target=fits ? frame : screen;
  target.scrollIntoView({block:'start'});

  // Wait for the destination itself to settle, including layout shifts after a clip switch.
  let lastTop=target.getBoundingClientRect().top, lastMove=performance.now();
  function checkPosition(){
    const y=target.getBoundingClientRect().top;
    if(y!==lastTop){
      lastTop=y;
      lastMove=performance.now();
    }
    if(performance.now()-lastMove<100){
      pendingPlayback=requestAnimationFrame(checkPosition);
    }else if(videoInView(screen.getBoundingClientRect())){
      play();
    }
  }
  pendingPlayback=requestAnimationFrame(checkPosition);
}
for(const event of ['pointerdown','keydown','wheel','popstate']){
  window.addEventListener(event,cancelPendingPlayback,{passive:true});
}
timeline.oninput=()=>{
  resumeFollow.hidden=true;
  lastLine=-1;
  (speaker?solo:film).currentTime=Number(timeline.value);
  position();
};
film.onplay=()=>{
  if(film.paused) return;
  if(speaker && !film.seeking) film.currentTime=solo.ended ? 0 : solo.currentTime;
  leaveSolo();
  film.classList.add('playing');
  followPlayback();
  $('#start').hidden=true;
  $('#error').hidden=true;
};
film.onpause=()=>{film.classList.remove('playing');followPlayback();};
film.onended=()=>$('#start').hidden=false;
film.onerror=()=>$('#error').hidden=false;
film.ontimeupdate=film.onseeked=position;
function route(){
  const index=clips.findIndex(s=>'#'+s.id===location.hash);
  if(index>=0){
    select(index,false);
    $('#examples').scrollIntoView();
  }else if(!current) select(defaultExample(),false);
}
route();
new ResizeObserver(plot).observe($('.waveform'));
window.addEventListener('hashchange',route);

// A sector takes focus to its example. Only the example link starts playback.
{
  const cues=document.querySelectorAll('.cue-distribution [data-cue]');
  function highlightCue(item){
    for(const cue of cues){
      cue.classList.toggle('is-highlighted',cue.dataset.cue===item?.dataset.cue);
    }
  }
  for(const cue of cues){
    cue.onpointerenter=cue.onfocus=()=>highlightCue(cue);
    cue.onpointerleave=()=>highlightCue(document.activeElement);
    cue.onblur=()=>highlightCue(null);
    if(cue.matches('g')){
      const example=document.getElementById(cue.getAttribute('aria-labelledby'));
      cue.onclick=()=>example.focus({preventScroll:true});
      cue.onkeydown=event=>{
        if(event.key==='Enter' || event.key===' '){
          event.preventDefault();
          example.focus();
        }
      };
    }
  }
}

for(const link of document.querySelectorAll('a[data-moment]')){
  link.onclick=event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0)return;
    const target=byId.get(link.hash.slice(1));
    if(!target)return;
    event.preventDefault();
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    activeFilter='all';
    if(current!==target)select(clips.indexOf(target),false);
    else renderGallery();
    // One dialogue may demonstrate different behaviors in separate turns.
    const moment=$('#events [data-kind="'+link.dataset.moment+'"]');
    playMoment(moment ? Number(moment.dataset.replayStart) : target.highlightStart, {alignPlayer:true});
  };
}

// Compute percentage-point differences from the two bars, excluding the overall rate.
{
  const comparison = $('.rate-comparison');
  const rates = [...document.querySelectorAll('.rate-bars > div')].map(row => {
    const label = row.querySelector('dt');
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...label.childNodes);
    label.append(button);
    const [zh, en] = [...row.querySelectorAll('i')].map(bar =>
      Math.round(Number(bar.style.getPropertyValue('--fraction')) * 1000));
    return { button, gapTenths: zh - en };
  });
  let selected = rates.reduce((a,b) => Math.abs(a.gapTenths) >= Math.abs(b.gapTenths) ? a : b);
  function compareRates(rate) {
    selected = rate;
    for (const item of rates) item.button.setAttribute('aria-pressed', item === rate);
    const amount = (Math.abs(rate.gapTenths) / 10).toFixed(1);
    const higher = rate.gapTenths > 0 ? ui('Chinese', '中文') : ui('English', '英文');
    comparison.textContent = rate.button.textContent + ' · ' + (rate.gapTenths === 0
      ? ui('Equal shares in both languages', '中英文占比相同')
      : ui(higher + ' is higher by ' + amount + ' percentage points', higher + '占比高 ' + amount + ' 个百分点'));
  }
  for (const rate of rates) {
    for (const event of ['pointerenter', 'focus', 'click']) {
      rate.button.addEventListener(event, () => compareRates(rate));
    }
  }
  document.addEventListener('page-language', () => compareRates(selected));
  compareRates(selected);
  comparison.hidden = false;
}

// Pause hidden examples and skip only the initial microphone silence.
const benchTrials = $('#bench-trials');
const benchAudio = benchTrials.querySelectorAll('audio');
function pauseTrials(except) {
  for (const track of benchAudio) if (track !== except) track.pause();
}
// Local static servers may lack byte-range support. A small in-memory copy
// makes seeking to the first utterance work on those servers as well.
async function prepareTrial(track) {
  if (track.dataset.ready || !track.offsetWidth) return;
  track.dataset.ready = 'loading';
  try {
    const response = await fetch(track.src);
    if (!response.ok) throw new Error('Audio unavailable');
    const blob = await response.blob();
    if (track.paused && !track.currentTime) {
      track.onloadedmetadata = () => { track.currentTime = Number(track.dataset.start); };
      track.preload = 'metadata';
      track.src = URL.createObjectURL(blob);
    }
    track.dataset.ready = 'yes';
  } catch {
    // Native playback from the original src still works for file:// previews.
    delete track.dataset.ready;
  }
}
function updateTrials() {
  pauseTrials();
  if (benchTrials.open) benchAudio.forEach(prepareTrial);
}
document.addEventListener('play', event => pauseTrials(event.target), true);
document.addEventListener('page-language', updateTrials);
benchTrials.addEventListener('toggle', updateTrials);

// Keep every table readable when JavaScript is unavailable.
const switches=document.querySelectorAll('.result-switch button');
function showPanel(buttons,selected){
  for(const button of buttons){
    button.setAttribute('aria-pressed',String(button===selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden=button!==selected;
  }
}
for(const [index,button] of switches.entries()){
  button.onclick=()=>{
    pauseTrials();
    showPanel(switches,button);
    // Keep the controls still unless the new results would start below the fold.
    if(button.parentElement.getBoundingClientRect().bottom > innerHeight - 160){
      $('#results').scrollIntoView({block:'start'});
    }
  };
  button.onkeydown=event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const offset=event.key==='ArrowLeft'?-1:1;
    const next=event.key==='Home'?0:event.key==='End'?switches.length-1:
      (index+offset+switches.length)%switches.length;
    switches[next].focus({preventScroll:true});
    switches[next].click();
  };
}
showPanel(switches,switches[0]);

// Without JS, the evaluation notes remain readable. Printing includes all notes.
for(const toggle of document.querySelectorAll('.protocol-toggle')){
  const notes=document.getElementById(toggle.getAttribute('aria-controls'));
  function setOpen(open){
    notes.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  setOpen(false);
  toggle.hidden=false;
  toggle.onclick=()=>setOpen(notes.hidden);
}

// Tokenize only the two examples. Preserve all source text for selection and copy.
function highlightRecord(code,python=false){
  const source=code.textContent;
  const fragment=document.createDocumentFragment();
  const tokens=python
    ? /f?"(?:\\.|[^"\\])*"|\b(?:import|from|with|as|assert)\b|\b\w+(?=\()|\b\d+\b/g
    : /"(?:\\.|[^"\\])*"|true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
  let offset=0;
  for(const match of source.matchAll(tokens)){
    const value=match[0];
    fragment.append(source.slice(offset,match.index));
    offset=match.index+value.length;
    const token=document.createElement('span');
    token.textContent=value;
    if(python){
      if(value.includes('"')) token.className='python-string';
      else if(/^\d/.test(value)) token.className='python-number';
      else token.className=source[offset]==='(' ? 'python-call' : 'python-keyword';
    }else if(value.startsWith('"')) token.className=source[offset]===':' ? 'json-key' : 'json-string';
    else token.className=/^[-\d]/.test(value) ? 'json-number' : 'json-literal';
    fragment.append(token);
  }
  fragment.append(source.slice(offset));
  code.replaceChildren(fragment);
}
highlightRecord($('#sample-record code'));
highlightRecord($('#read-record code'),true);

const recordTabs=document.querySelectorAll('.record-controls [aria-controls]');
for(const button of recordTabs) button.onclick=()=>showPanel(recordTabs,button);

// Native fragment links keep deep links and browser history working.
const sections=Array.from(document.querySelectorAll('header nav a'),link=>({
  link,section:document.querySelector(link.hash)
}));
const header=document.querySelector('header');
function updateNavigation(){
  const extent=document.documentElement.scrollHeight-innerHeight;
  const nearBottom=window.scrollY>=extent-2;
  const boundary=header.offsetHeight+24;
  let active;
  for(const item of sections){
    if(nearBottom || item.section.getBoundingClientRect().top<=boundary) active=item;
  }
  header.classList.toggle('scrolled', window.scrollY > 8);
  header.style.setProperty('--read-progress', Math.min(1,Math.max(0,scrollY/Math.max(extent,1))));
  for(const {link} of sections){
    if(link===active?.link){
      if(!link.hasAttribute('aria-current')) link.setAttribute('aria-current','location');
    }else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',updateNavigation,{passive:true});
new ResizeObserver(updateNavigation).observe(document.body);
updateNavigation();

function bindCopy(button,source,label){
  let timer;
  function reset(){
    clearTimeout(timer);
    button.textContent=ui(...label);
    button.classList.remove('copied');
  }
  document.addEventListener('page-language', reset);
  button.onclick=async()=>{
    const text=source();
    try{
      await navigator.clipboard.writeText(text.textContent);
      button.textContent=ui('✓ Copied','✓ 已复制');
      button.classList.add('copied');
    }catch{
      const range=document.createRange();
      range.selectNodeContents(text);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent=ui('Select and copy','请手动复制');
    }
    clearTimeout(timer);
    timer=setTimeout(reset,2200);
  };
  return reset;
}
bindCopy($('#copy-citation'),()=>$('#bibtex'),['Copy BibTeX','复制 BibTeX']);
const resetCopy=bindCopy($('#copy-record'),()=>$('.record-view div:not([hidden]) > pre code'),['Copy','复制']);
for(const button of recordTabs) button.addEventListener('click',resetCopy);

// One silent video keeps the nine scenes in sync with a single decoder.
{
  const wall = $('.topic-grid video');
  const buttons = [...document.querySelectorAll('.topic-grid button')];
  const perspectives = $('#perspectives');
  const panels = [...perspectives.children];
  const badge = $('#active-topic');
  let selected = Math.max(0, buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true'));
  const autoplay = $('#auto-topic');
  let rotation;
  let inView = false;

  function syncTopicBadge() {
    badge.textContent = buttons[selected].textContent.trim();
    $('#scene-position').textContent = (selected + 1) + ' / ' + buttons.length;
  }

  function showScene(index, animate = true) {
    selected = index;
    buttons.forEach((item, i) => item.setAttribute('aria-pressed', i === index));
    panels.forEach((item, i) => {
      item.hidden = i !== index;
      item.classList.remove('reveal');
      if (i === index && animate) {
        void item.offsetWidth;
        item.classList.add('reveal');
      }
    });
    syncTopicBadge();
  }

  function updateScenePlayback() {
    clearInterval(rotation);
    if (!inView || document.hidden) {
      wall.pause();
      return;
    }
    wall.play().catch(() => {});
    if (autoplay.getAttribute('aria-pressed') === 'true') {
      rotation = setInterval(() => showScene((selected + 1) % buttons.length), 1500);
    }
  }

  function setRotation(enabled) {
    autoplay.setAttribute('aria-pressed', String(enabled));
    autoplay.querySelector('use').setAttribute('href', enabled ? '#pause' : '#play');
    perspectives.setAttribute('aria-live', enabled ? 'off' : 'polite');
    updateScenePlayback();
  }

  autoplay.onclick = () => setRotation(autoplay.getAttribute('aria-pressed') !== 'true');
  $('#prev-topic').onclick = () => buttons[(selected + buttons.length - 1) % buttons.length].click();
  $('#next-topic').onclick = () => buttons[(selected + 1) % buttons.length].click();
  buttons.forEach((button, index) => {
    button.onclick = () => {
      setRotation(false);
      showScene(index);
    };
    button.onkeydown = event => {
      const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 };
      const next = index + moves[event.key];
      if (buttons[next]) {
        event.preventDefault();
        buttons[next].focus();
        buttons[next].click();
      }
    };
  });
  document.addEventListener('page-language', syncTopicBadge);
  syncTopicBadge();
  document.addEventListener('visibilitychange', updateScenePlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateScenePlayback();
  }).observe($('#viewers'));
}

// Both paper figures share a full-window viewer. Zoom relative to the fitted size.
{
  const viewer=$('#figure-viewer'), viewport=$('.figure-viewport');
  const image=$('.figure-viewport img');
  const levels=[1,1.5,2,3,4,6,8];
  let level=0, ratio=1;
  function resize(next){
    const centerX=(viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth;
    const centerY=(viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight;
    level=Math.max(0,Math.min(next,levels.length-1));
    const width=Math.min(viewport.clientWidth,viewport.clientHeight*ratio)*levels[level];
    image.style.width=width+'px';
    image.style.height=width/ratio+'px';
    viewport.scrollLeft=centerX*viewport.scrollWidth-viewport.clientWidth/2;
    viewport.scrollTop=centerY*viewport.scrollHeight-viewport.clientHeight/2;
    viewport.classList.toggle('zoomed',level>0);
    $('#zoom-value').textContent=Math.round(levels[level]*100)+'%';
    $('#zoom-out').disabled=level===0;
    $('#zoom-in').disabled=level===levels.length-1;
  }
  for(const button of document.querySelectorAll('.paper-figure button')){
    button.onclick=()=>{
      const source=button.querySelector('img');
      const caption=button.nextElementSibling;
      $('#figure-heading').textContent=caption.querySelector('b').textContent;
      image.alt=caption.querySelector('span').textContent;
      image.src=source.src;
      ratio=Number(source.getAttribute('width'))/Number(source.getAttribute('height'));
      viewer.showModal();
      resize(0);
    };
  }
  $('#zoom-in').onclick=()=>resize(level+1);
  $('#zoom-out').onclick=()=>resize(level-1);
  $('#zoom-fit').onclick=()=>resize(0);
  $('#close-figure').onclick=()=>viewer.close();
  viewer.onclick=event=>{if(event.target===viewer)viewer.close();};
  viewer.onkeydown=event=>{
    if(event.ctrlKey || event.metaKey || event.altKey)return;
    if(event.key==='+' || event.key==='=')resize(level+1);
    if(event.key==='-')resize(level-1);
    if(event.key==='0')resize(0);
  };
  new ResizeObserver(()=>{if(viewer.open)resize(level);}).observe(viewport);
  // Touch devices use native scrolling. Mouse dragging pans an enlarged figure.
  viewport.onpointerdown=event=>{
    if(!level || event.pointerType!=='mouse' || event.button!==0)return;
    viewport.setPointerCapture(event.pointerId);
  };
  viewport.onpointermove=event=>{
    if(event.pointerType==='mouse' && viewport.hasPointerCapture(event.pointerId)){
      viewport.scrollBy(-event.movementX,-event.movementY);
    }
  };
}

// Quickstart uses the same two turns as the JSON, with absolute dialogue times.
// FLAC mixes the original user track and the first assistant clip at 24 kHz.
// SVG bars are 20 ms peaks per unmixed track on a shared amplitude scale.
{
  const {turns:[{assistant},{user}]}=JSON.parse($('#sample-record code').textContent);
  const audio=$('#record-sound'), play=$('#record-play'), seek=$('#record-seek');
  const region=$('.record-region'), cursor=$('.record-wave i'), clockLabel=$('#record-clock');
  const start=assistant.start, end=user.end, overlap=assistant.end-user.start;
  const percent=seconds=>100*seconds/(end-start)+'%';
  const timestamp=t=>t.toFixed(3)+' s';
  seek.min=start;
  seek.max=end;
  region.style.left=percent(user.start-start);
  region.style.width=percent(overlap);
  region.firstElementChild.textContent=timestamp(user.start);
  region.lastElementChild.textContent=timestamp(assistant.end);
  $('.record-duration b').textContent=Math.round(overlap*1000)+' ms';

  // Whisper small.en alignment on each isolated utterance, in dialogue seconds.
  // Punctuation is attached to the preceding word. Gaps have no active word.
  const alignments={
    assistant:[[6.386,6.706],[6.706,7.026],[7.026,7.246],[7.246,7.406],[7.406,7.846],
      [8.546,8.766],[8.766,9.146],[9.146,9.446],[9.446,9.946]],
    user:[[9.36,10.06],[10.06,10.36],[11.1,11.36],[11.36,11.64],[11.64,12.1],
      [12.1,12.46],[12.46,12.98],[12.98,13.22],[13.22,13.42],[13.42,13.84],
      [14.6,14.82],[14.82,15],[15,15.22],[15.22,15.46]]
  };
  const rows=Object.entries({assistant,user}).map(([role,turn])=>{
    const row=$('.record-text .'+role);
    const words=turn.text.replace(' —','\u00a0—').split(' ');
    if(words.length!==alignments[role].length){
      row.textContent=turn.text;
      return {row,turn,buttons:[]};
    }
    const buttons=words.map((word,index)=>{
      const button=document.createElement('button');
      const [from,to]=alignments[role][index];
      button.textContent=word;
      button.onclick=()=>playAt(from);
      if(index)row.append(' ');
      row.append(button);
      return {button,from,to};
    });
    return {row,turn,buttons};
  });
  let frame;
  function render(){
    const t=Math.min(end,start+audio.currentTime);
    cursor.style.left=percent(t-start);
    clockLabel.textContent=timestamp(t);
    seek.value=t;
    seek.setAttribute('aria-valuetext',timestamp(t));
    region.classList.toggle('active',t>=user.start && t<assistant.end);
    for(const {row,turn,buttons} of rows){
      row.classList.toggle('speaking',t>=turn.start && t<turn.end && !audio.ended);
      for(const {button,from,to} of buttons){
        const active=t>=from && t<to;
        if(active===button.hasAttribute('aria-current'))continue;
        if(active)button.setAttribute('aria-current','true');
        else button.removeAttribute('aria-current');
      }
    }
  }
  function updateControl(){
    play.querySelector('use').setAttribute('href',audio.paused?'#play':'#pause');
    play.setAttribute('aria-label',audio.paused?ui('Play excerpt','播放片段'):ui('Pause excerpt','暂停片段'));
  }
  function tick(){
    render();
    if(!audio.paused)frame=requestAnimationFrame(tick);
  }
  function playAt(t){
    $('#record-error').hidden=true;
    if(audio.error)audio.load();
    if(t!==undefined)audio.currentTime=t-start;
    audio.play().catch(error=>{
      if(error.name!=='AbortError')$('#record-error').hidden=false;
    });
  }
  play.onclick=()=>audio.paused?playAt(audio.ended?start:undefined):audio.pause();
  const boundaries=[...document.querySelectorAll('#sample-record .json-number')].filter(token=>
    [user.start,assistant.end].includes(Number(token.textContent)));
  for(const token of boundaries) token.classList.add('record-boundary');
  function replayBoundary(seconds){
    playAt(seconds);
    const pane=$('#sample-record pre');
    const token=boundaries.find(el=>Number(el.textContent)===seconds);
    if(pane.clientHeight && token){
      pane.scrollTop+=token.getBoundingClientRect().top-pane.getBoundingClientRect().top-32;
    }
  }
  $('.record-duration').onclick=()=>replayBoundary(user.start);
  const [onset,cutoff]=document.querySelectorAll('.record-times button');
  onset.onclick=()=>replayBoundary(user.start);
  cutoff.onclick=()=>replayBoundary(assistant.end);
  seek.oninput=()=>{audio.currentTime=Number(seek.value)-start;render();};
  audio.onseeked=audio.onended=render;
  audio.onplay=()=>{
    film.pause();
    leaveSolo();
    updateControl();
    cancelAnimationFrame(frame);
    tick();
  };
  audio.onpause=()=>{cancelAnimationFrame(frame);updateControl();render();};
  document.addEventListener('play',event=>{
    if(event.target===film || event.target===mp3)audio.pause();
  },true);
  document.addEventListener('page-language',updateControl);
  render();
  updateControl();
}
