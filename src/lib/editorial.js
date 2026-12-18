// The native routes, anchor links and disclosure controls still work without JavaScript.
export function setupNavigation(document) {
  const view = document.defaultView;
  const toggle = document.querySelector('.sitehead .toggle');
  const nav = document.getElementById('nav');
  if (!toggle || !nav || nav.dataset.ready) return;
  nav.dataset.ready = 'true';
  toggle.hidden = false;
  function menu(open) {
    nav.classList.toggle('expanded',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', () => menu(!nav.classList.contains('expanded')));
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click',e => {
    if (!e.target.closest('.sitehead') || e.target.closest('a')) menu(false);
  });
  document.addEventListener('focusin',e => {
    if (!nav.contains(e.target) && e.target!==toggle) menu(false);
  });
  view.matchMedia('(max-width:909px)').addEventListener?.('change', () => menu(false));
  view.addEventListener('pageshow', () => menu(false));
  function openSection() {
    const target = document.getElementById(view.location.hash.slice(1));
    const details = target?.closest('details') || target?.parentElement?.querySelector(':scope > [data-offer]');
    if (!target || !details || !details.matches('[data-offer], #credentials')) return;
    if (details.hasAttribute('data-offer')) {
      document.querySelectorAll('details[data-offer]').forEach(item => {item.open = item === details;});
    } else details.open = true;
    details.scrollIntoView({ block: 'start' });
  }
  openSection();
  view.addEventListener('hashchange',openSection);
}

export function setupWriting(document) {
  const filters = document.querySelector('[data-writing-filters]');
  if (!filters || filters.dataset.ready) return;
  const topics = [...filters.querySelectorAll('[data-filter]')];
  const stories = [...document.querySelectorAll('[data-kind]')];
  const select = choice => {
    topics.forEach(button=>button.setAttribute('aria-pressed', String(choice === button.dataset.filter)));
    stories.forEach(row => {
      const categories = [row.dataset.kind, ...(row.dataset.topics || '').split(/\s+/)];
      row.hidden = choice !== 'all' && !categories.includes(choice);
    });
    const count = stories.filter(row=>!row.hidden).length;
    document.getElementById('filtercount').textContent = count+' '+(count === 1?'article':'articles')+' shown';
  };
  topics.forEach(button=>button.addEventListener('click',()=>select(button.dataset.filter)));
  const restore = () => {
    const hash = document.defaultView.location.hash;
    if (['#walkthroughs','#resources','#essays'].includes(hash)) select('all');
  };
  document.defaultView.addEventListener('hashchange', restore);
  filters.dataset.ready='true';
  filters.hidden=false;
}

export function setupCalculators(document) {
  const id = key => document.getElementById(key);
  if (!id('saved') || id('saved').dataset.ready) return;
  id('saved').dataset.ready = 'true';
  const sliders=['saved','time','rate'].map(id);
  const dollars=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
  function update(){
    const [s,h,r]=sliders.map(el=>Number(el.value));
    const timeVal=h+(h===1?' hr':' hrs');
    id('savedValue').textContent=dollars(s);
    id('timeValue').textContent=timeVal;
    id('rateValue').textContent=dollars(r)+'/hr';
    sliders.forEach((el,i)=>el.setAttribute('aria-valuetext',[dollars(s)+' a month',timeVal+' a month',dollars(r)+' per hour'][i]));
    id('calcLead').textContent=s?'You saved '+dollars(s)+'.':'Same price.';
    id('calcTime').textContent=h?'It cost you '+(h===5?'five':h===1?'one':h===.5?'half an':h)+(h===1||h===.5?' hour.':' hours.'):'No extra editing.';
    const delta=r*h-s;
    id('direction').textContent=delta>0?'Net extra cost':delta<0?'Net savings':'Break-even';
    id('net').textContent=dollars(Math.abs(delta));
    id('detail').textContent=dollars(h*r)+' of time less '+dollars(s)+' saved this month.';
  }
  for(const el of sliders)el.addEventListener('input',update);
  id('reset').addEventListener('click',()=>{sliders.forEach(el=>el.value=el.defaultValue);update()});
  update();
// All amounts are fictional US dollars, using the article's rounded assumptions.
  const assumptions=['cleanup','move','extra'].map(id);
  function recalculate(){
    const [cleanup,move,extra]=assumptions.map(el=>Number(el.value));
    for(const el of assumptions){
      const value=dollars(Number(el.value));
      id(el.id+'Value').textContent=value;
      el.setAttribute('aria-valuetext',value+(el.id==='move'?' once':' a month'));
    }
    const stay=100000-cleanup;
    const switched=35000+extra;
    const monthly=stay-switched;
    const year=monthly*12-move;
    id('deduct').textContent=(cleanup?'−':'')+dollars(cleanup);
    id('stayCost').textContent=dollars(stay);
    id('running').textContent=dollars(extra);
    id('switchCost').textContent=dollars(switched);
    id('savingsLabel').textContent=monthly>0?'Switching saves':monthly<0?'Staying saves':'Monthly difference';
    id('savings').textContent=dollars(Math.abs(monthly))+'/mo';
    let payback;
    if(monthly>0){
      const months=move/monthly;
      const time=Math.round(months*10)===10?(months===1?'one month':'about a month'):months<.1?'less than a tenth of a month':'about '+months.toLocaleString('en-US',{maximumFractionDigits:1})+' months';
      payback=!move?'With no moving cost, you save from day one.':'The move pays for itself '+time+' after the switch.';
    }else if(!monthly){
      payback=move?'The bills are equal. You never earn back the cost of moving.':'Both options cost the same from day one.';
    }else{
      payback=move?'There’s no payback. Switching also raises the monthly bill.':'Switching costs more each month, even with a free move.';
    }
    id('quickResult').textContent=id('savingsLabel').textContent+' '+id('savings').textContent;
    id('payback').textContent=payback;
    const cost=move?'Including the '+dollars(move)+' move, ':'With no moving cost, ';
    id('year').textContent=cost+(year?'switching costs '+dollars(Math.abs(year))+(year>0?' less':' more')+' over the first 12 months.':'the two options break even at 12 months.');
  }
  for(const el of assumptions)el.addEventListener('input',recalculate);
  id('caseReset').addEventListener('click',()=>{assumptions.forEach(el=>el.value=el.defaultValue);recalculate()});
  recalculate();
  document.defaultView.addEventListener('pageshow',()=>{ update(); recalculate(); });
  document.querySelectorAll('[data-calculator]').forEach(node=>node.removeAttribute('disabled'));
}
