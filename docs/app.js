'use strict';
const $ = selector => document.querySelector(selector);
const film = $('#film'), timeline = $('#seek'), lines = $('#lines');
const clips = window.examples;
const group = lang => clips.filter(clip => clip.language === lang);
const currentGroup = () => group(current.language);
const pad = n => String(n).padStart(2,'0');
const clock = t => pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60);
let current, language = 'en', lastLine = -1;
const mp3=$('#solo'), trackButtons=document.querySelectorAll('[data-track]');
let solo=mp3, speaker=null, channelPlayer, requestedTime=0;
function updateTracks(){
  for(const button of trackButtons){
    const selected=button.dataset.track===speaker;
    const playing=selected && !solo.paused;
    const label=(playing?'Pause ':'Play ')+button.dataset.track+' audio only';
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
  playTrack(t);
}
for(const button of trackButtons) button.onclick=()=>toggleTrack(button.dataset.track);
function bindTrack(track){
  track.onplay=track.onpause=updateTracks;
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

function setupWall(){
  const wall=$('#mosaic');
  const narrow=matchMedia('(max-width: 700px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function update(){
    if(reduced.matches || navigator.connection?.saveData){
      wall.pause();
      wall.hidden=true;
      return;
    }
    const src=narrow.matches?'./portrait.mp4':'./mosaic.mp4';
    if(wall.getAttribute('src')!==src) wall.src=src;
    wall.hidden=false;
    wall.muted=true;
    wall.play().catch(error=>{
      if(error.name!=='AbortError') wall.hidden=true;
    });
  }
  narrow.addEventListener('change',update);
  reduced.addEventListener('change',update);
  update();
}
setupWall();
function plot(){
  const canvas = $('.waveform canvas');
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width*ratio;
  canvas.height = height*ratio;
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  current.peaks.forEach((levels,channel)=>{
    const y=height*(.25+channel*.5);
    ctx.fillStyle=channel?'#7062ed':'#11ac9b';
    const n=Math.max(1,Math.floor(width/3));
    for(let i=0;i<n;i++){
      const start=Math.floor(levels.length*i/n), end=Math.ceil(levels.length*(i+1)/n);
      const amp=Math.max(1,Math.max(...levels.slice(start,end))*height*.0024);
      ctx.fillRect(i*width/n,y-amp,2,amp*2);
    }
  });
}
function position(){
  const t=speaker ? solo.currentTime : film.currentTime;
  timeline.value=t;
  timeline.setAttribute('aria-valuetext',clock(t)+' of '+clock(current.duration));
  $('#needle').style.left=Math.min(100,100*t/current.duration)+'%';
  let active=-1;
  current.turns.forEach((turn,i)=>{
    const here=(!speaker || speaker===turn.role) && t>=turn.start && t<turn.end;
    lines.children[i].classList.toggle('active',here);
    if(here) active=i;
  });
  if(active!==lastLine && active>=0){
    const item=lines.children[active];
    if(item.offsetTop<lines.scrollTop || item.offsetTop+item.offsetHeight>lines.scrollTop+lines.clientHeight)
      lines.scrollTop=Math.max(0,item.offsetTop-20);
  }
  lastLine=active;
}
function playFrom(t){
  if(speaker && t===undefined) t=solo.ended ? 0 : solo.currentTime;
  leaveSolo();
  if(t!==undefined) film.currentTime=Math.max(0,t);
  film.play().catch(e=>{if(e.name!=='AbortError') $('#error').hidden=false;});
}
function transcript(lang){
  $('#cue').lang=lang;
  $('#cue').textContent=current.cue[lang];
  $('.moment').lang=lang;
  $('.revision span').textContent=lang==='zh'?'助手自我修正':'User self-revision';
  $('.interruption span').textContent=lang==='zh'?'用户打断':'User interruption';
  $('#highlight time').textContent=clock(current.highlightStart);
  $('#highlight span').textContent=lang==='zh'?'播放精彩片段':'Play highlight';
  $('.moment').hidden=false;
  language=lang;
  lines.lang=lang;
  lines.replaceChildren();
  lines.scrollTop=0;
  lastLine=-1;
  for(const code of ['en','zh']) $('#'+code).setAttribute('aria-pressed',code===lang);
  for(const t of current.turns){
    const entry=document.createElement('button');
    const who=document.createElement('b'), when=document.createElement('time');
    entry.className=t.role;
    who.textContent=t.role==='user'?(lang==='en'?'User':'用户'):(lang==='en'?'Assistant':'助手');
    when.textContent=clock(t.start);
    who.append(when);
    const [before,revision]=t[lang].split('|');
    entry.append(who,before);
    if(revision){
      const mark=document.createElement('mark');
      mark.textContent=revision;
      entry.append(mark);
    }
    entry.onclick=()=>playFrom(t.start);
    lines.append(entry);
  }
  position();
}
function select(index,update=true){
  leaveSolo();
  current=clips[index];
  film.pause();
  $('#error').hidden=true;
  $('#start').hidden=false;
  film.poster='./media/'+current.id+'.jpg';
  film.src='./media/'+current.id+'.mp4';
  film.setAttribute('aria-label',current.title);
  $('#scene').textContent=current.title;
  $('#counter').textContent=pad(currentGroup().indexOf(current)+1)+' / '+pad(currentGroup().length);
  $('#description').textContent=(current.language==='en'?'English':'Mandarin Chinese')+' speech · Select User or Assistant to hear just that speaker. Play the video to hear both.';
  $('#when').textContent=clock(current.at)+' · '+Math.round(current.overlap*1000)+' ms';
  timeline.max=current.duration;
  $('#overlap').style.left=(100*current.at/current.duration)+'%';
  $('#overlap').style.width=(100*current.overlap/current.duration)+'%';
  transcript(current.language);
  plot();
  const bar=$('#choices');
  bar.style.gridTemplateColumns='repeat('+currentGroup().length+',minmax(0,1fr))';
  Array.from(bar.children).forEach((b,i)=>{
    b.hidden=clips[i].language!==current.language;
    b.setAttribute('aria-current',clips[i]===current);
    if(clips[i]===current && bar.scrollWidth>bar.clientWidth)
      bar.scrollLeft=b.offsetLeft-bar.offsetLeft-(bar.clientWidth-b.offsetWidth)/2;
  });
  if(update) history.replaceState(null,'','#'+current.id);
}
clips.forEach((s,i)=>{
  const button=document.createElement('button');
  const cover=document.createElement('span'),img=document.createElement('img'),time=document.createElement('time');
  cover.className='thumb';
  img.src='./media/'+s.id+'.jpg';
  img.alt='';
  time.textContent=clock(s.duration);
  cover.append(img,time);
  button.append(cover,s.title);
  button.setAttribute('aria-label',(s.language==='en'?'English':'Chinese')+' dialogue: '+s.title);
  button.onclick=()=>{
    select(i);
    if($('#examples').getBoundingClientRect().top<0) $('#examples').scrollIntoView();
  };
  $('#choices').append(button);
});
// Switch complete examples: audio, video, transcript and waveform always travel together.
function selectLanguage(lang){
  if(current.language===lang) return;
  select(clips.indexOf(group(lang)[0]));
}
$('#en').onclick=()=>selectLanguage('en');
$('#zh').onclick=()=>selectLanguage('zh');
const theater=$('#theater');
function setTheater(enabled){
  $('#examples').classList.toggle('theater',enabled);
  theater.setAttribute('aria-pressed',String(enabled));
  theater.title=enabled?'Show transcript':'Theater mode';
  if(!enabled){lastLine=-1;position();}
  $(enabled?'.player-frame':'#examples').scrollIntoView({block:'start'});
}
theater.onclick=()=>setTheater(theater.getAttribute('aria-pressed')!=='true');
window.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !document.fullscreenElement && theater.getAttribute('aria-pressed')==='true') setTheater(false);
});
function stepExample(delta){
  const list=currentGroup();
  select(clips.indexOf(list[(list.indexOf(current)+delta+list.length)%list.length]));
}
$('#prev').onclick=()=>stepExample(-1);
$('#next').onclick=()=>stepExample(1);
$('#start').onclick=()=>playFrom();
function playMoment(start){
  const frame=$('.player-frame');
  const bounds=frame.getBoundingClientRect();
  if(bounds.top<0 || bounds.bottom>innerHeight) frame.scrollIntoView({block:'start'});
  playFrom(start);
}
$('#highlight').onclick=()=>playMoment(current.highlightStart);
$('.watch').addEventListener('click',event=>{
  if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0) return;
  playFrom(current.highlightStart);
});
$('#jump').onclick=()=>playMoment(current.at-3);
timeline.oninput=()=>{(speaker?solo:film).currentTime=Number(timeline.value);position();};
film.onplay=()=>{
  if(film.paused) return;
  if(speaker && !film.seeking) film.currentTime=solo.ended ? 0 : solo.currentTime;
  leaveSolo();
  film.classList.add('playing');
  $('#start').hidden=true;
  $('#error').hidden=true;
};
film.onpause=()=>film.classList.remove('playing');
film.onended=()=>$('#start').hidden=false;
film.onerror=()=>$('#error').hidden=false;
film.ontimeupdate=film.onseeked=position;
function route(){
  const index=clips.findIndex(s=>'#'+s.id===location.hash);
  if(index>=0){
    select(index,false);
    $('#examples').scrollIntoView();
  }else if(!current) select(0,false);
}
route();
new ResizeObserver(plot).observe($('.waveform'));
window.addEventListener('hashchange',route);

// Zoom in on the key-fob exchange. Both the waveform and overlap use clip time.
function drawInterruption(){
  const clip = clips.find(item=>item.id==='case-16');
  const canvas = $('#detail-plot');
  const ctx = canvas.getContext('2d');
  const {width:w,height:h} = canvas;
  const from = clip.at-1.8, span = 3.8;
  const x = (clip.at-from)/span*w;
  canvas.parentElement.style.setProperty('--cut',x/w);
  ctx.fillStyle='#ffedd2';
  ctx.fillRect(x,0,w*clip.overlap/span,h);
  clip.peaks.forEach((samples,channel)=>{
    const center = (channel+.5)*h/2;
    ctx.fillStyle=channel?'#7563eb':'#139b8e';
    samples.forEach((level,i)=>{
      const pos = (clip.duration*i/samples.length-from)*w/span;
      const amp = Math.max(1.5,level*.395);
      ctx.fillRect(pos,center-amp,4,amp*2);
    });
  });
  ctx.fillStyle='#cb6d21';
  ctx.fillRect(x-1.5,0,3,h);
}
drawInterruption();
for(const button of document.querySelectorAll('[data-demo]')){
  button.onclick=()=>{
    const index=clips.findIndex(item=>item.id===button.dataset.demo);
    if (theater.getAttribute('aria-pressed')==='true') setTheater(false);
    if (current!==clips[index]) select(index);
    $('#examples').scrollIntoView({block:'start'});
    film.focus({preventScroll:true});
    playFrom(Number(button.dataset.time));
  };
}
