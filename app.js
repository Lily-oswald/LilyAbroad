// Basic tab routing
function showTab(tab){
  if(tab==='edit'){
    ensureFlightEditAuth().then(ok=>{
      if(ok) activateTab(tab);
    }).catch(()=>{});
    return;
  }
  activateTab(tab);
}

const FLIGHT_EDIT_PASSWORD_HASH = '993df50f952eb0d47f236ac8aa886d795ba6e161026a011c144c98ed27ef95ae';
const FLIGHT_EDIT_AUTH_KEY = 'flightEditAuthenticated';

async function hashString(value){
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte=>byte.toString(16).padStart(2, '0')).join('');
}

function requestFlightEditPassword(message='Enter password to edit flight details'){
  return new Promise(resolve=>{
    const modal = document.getElementById('pwModal');
    const messageEl = document.getElementById('pwMessage');
    const input = document.getElementById('pwInput');
    const confirmInput = document.getElementById('pwConfirm');
    const submit = document.getElementById('pwSubmit');
    const cancel = document.getElementById('pwCancel');

    messageEl.textContent = message;
    input.value = '';
    confirmInput.style.display = 'none';
    modal.style.display = 'flex';
    setTimeout(()=>input.focus(), 0);

    function cleanup(){
      modal.style.display = 'none';
      submit.removeEventListener('click', onSubmit);
      cancel.removeEventListener('click', onCancel);
      input.removeEventListener('keydown', onKeydown);
    }
    function onSubmit(){ cleanup(); resolve(input.value); }
    function onCancel(){ cleanup(); resolve(null); }
    function onKeydown(event){
      if(event.key==='Enter') onSubmit();
      if(event.key==='Escape') onCancel();
    }

    submit.addEventListener('click', onSubmit);
    cancel.addEventListener('click', onCancel);
    input.addEventListener('keydown', onKeydown);
  });
}

async function ensureFlightEditAuth(){
  if(sessionStorage.getItem(FLIGHT_EDIT_AUTH_KEY)==='1') return true;
  let message = 'Enter password to edit flight details';
  while(true){
    const password = await requestFlightEditPassword(message);
    if(password===null) return false;
    if(await hashString(password)===FLIGHT_EDIT_PASSWORD_HASH){
      sessionStorage.setItem(FLIGHT_EDIT_AUTH_KEY, '1');
      return true;
    }
    message = 'Incorrect password. Try again.';
  }
}

function activateTab(tab){
  document.querySelectorAll('.tab-link').forEach(l=>l.classList.remove('active'));
  const navLink = document.querySelector('.tab-link[data-tab="'+tab+'"]');
  if(navLink) navLink.classList.add('active');
  const mobileNav = document.getElementById('mobileNav');
  if(mobileNav && mobileNav.value !== tab) mobileNav.value = tab;
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  const panel = document.getElementById(tab);
  if(panel) panel.classList.add('active');
  if(tab==='map') setTimeout(()=>{initMapIfNeeded()},50);
}

document.querySelectorAll('.tab-link').forEach(link=>{
  link.addEventListener('click', e=>{
    e.preventDefault();
      showTab(link.dataset.tab);
  });
});

const mobileNav = document.getElementById('mobileNav');
if(mobileNav){
  mobileNav.addEventListener('change', ()=>{
    showTab(mobileNav.value);
  });
}

document.querySelectorAll('[data-tab-target]').forEach(element=>{
  const openTarget = ()=>showTab(element.dataset.tabTarget);
  element.addEventListener('click', openTarget);
  element.addEventListener('keydown', event=>{
    if(event.key==='Enter' || event.key===' '){
      event.preventDefault();
      openTarget();
    }
  });
});

document.querySelectorAll('[data-more-section]').forEach(button=>{
  button.addEventListener('click', ()=>{
    const section = button.dataset.moreSection;
    document.querySelectorAll('[data-more-section]').forEach(item=>item.classList.toggle('active', item===button));
    document.querySelectorAll('[data-more-panel]').forEach(panel=>panel.classList.toggle('active', panel.dataset.morePanel===section));
  });
});

// Travel games. Add an image path to any city entry when personal photos are ready.
const DESTINATION_CITIES = [
  {city:'Barcelona', country:'Spain', emoji:'🌴', clue:'This seaside city is known for Gaudí, a still-growing basilica, and streets where Catalan is spoken.', fact:'Barcelona’s Sagrada Família has been under construction since 1882.', image:'assets/images/barcelona-skyline.jpg', colors:['#c8765b','#3b7181']},
  {city:'Athens', country:'Greece', emoji:'🏛️', clue:'An ancient hilltop citadel watches over this capital, where mythology and modern neighborhoods meet.', fact:'The Acropolis has overlooked Athens for more than 2,400 years.', image:'assets/images/athens-acropolis-wide.jpg', colors:['#ba8a59','#496f88']},
  {city:'Paris', country:'France', emoji:'🗼', clue:'A wrought-iron tower, café terraces, and the River Seine define this city of arrondissements.', fact:'Paris is divided into 20 numbered arrondissements that spiral outward.', colors:['#8d6e77','#35465d']},
  {city:'London', country:'United Kingdom', emoji:'🎡', clue:'Red buses, black cabs, royal palaces, and a famous clock tower line the Thames here.', fact:'More than 300 languages are spoken in London.', colors:['#8d4450','#344d64']},
  {city:'Rome', country:'Italy', emoji:'🏟️', clue:'Ancient ruins, fountains, and plates of cacio e pepe fill this city built on seven hills.', fact:'Rome contains another country entirely within it: Vatican City.', colors:['#a96945','#6e513a']},
  {city:'Amsterdam', country:'Netherlands', emoji:'🚲', clue:'Canals, narrow gabled houses, and more bicycles than residents make this capital easy to recognize.', fact:'Amsterdam has more than 1,200 bridges.', colors:['#a65d3f','#386f78']},
  {city:'Lisbon', country:'Portugal', emoji:'🚋', clue:'Yellow trams climb steep tiled streets in this sunny capital beside the Tagus River.', fact:'Lisbon is one of the oldest capitals in Western Europe.', colors:['#c68a3f','#347784']},
  {city:'Prague', country:'Czechia', emoji:'🏰', clue:'A medieval astronomical clock and a statue-lined bridge star in this storybook capital.', fact:'Prague’s astronomical clock was installed in 1410.', colors:['#7f594d','#475a71']},
  {city:'Vienna', country:'Austria', emoji:'🎻', clue:'Imperial palaces, classical music, and elegant coffeehouses shape daily life in this capital.', fact:'Vienna’s coffeehouse culture is recognized by UNESCO.', colors:['#865b61','#4f6571']},
  {city:'Dublin', country:'Ireland', emoji:'☘️', clue:'Colorful doors, literary history, and pubs filled with live music mark this capital on the River Liffey.', fact:'Dublin became a UNESCO City of Literature in 2010.', colors:['#40705b','#9a7041']},
  {city:'Berlin', country:'Germany', emoji:'🐻', clue:'A famous Brandenburg gate and remnants of a once-dividing wall tell the story of this creative capital.', fact:'Berlin has more museums than rainy days in an average year.', colors:['#775f55','#3e5962']},
  {city:'Copenhagen', country:'Denmark', emoji:'🧜‍♀️', clue:'Colorful harbor houses, bicycles, and a little mermaid welcome visitors to this Nordic capital.', fact:'Copenhagen’s Strøget is one of Europe’s longest pedestrian streets.', colors:['#b75f58','#397184']}
];

const PACKING_ITEMS = [
  {id:'passport', name:'Passport & documents', icon:'🛂', weight:.2},
  {id:'phone', name:'Phone & charger', icon:'📱', weight:.4},
  {id:'medication', name:'Medication', icon:'💊', weight:.2},
  {id:'shoes', name:'Walking shoes', icon:'👟', weight:1.1},
  {id:'outfits', name:'Five outfits', icon:'👗', weight:4.5},
  {id:'basics', name:'Socks & underwear', icon:'🧦', weight:.8},
  {id:'pajamas', name:'Pajamas', icon:'🌙', weight:.7},
  {id:'toiletries', name:'Toiletries', icon:'🧴', weight:1.3},
  {id:'jacket', name:'Light jacket', icon:'🧥', weight:1.2},
  {id:'raincoat', name:'Raincoat', icon:'🌧️', weight:.8},
  {id:'swimsuit', name:'Swimsuit', icon:'👙', weight:.3},
  {id:'sunscreen', name:'Sunscreen', icon:'☀️', weight:.3},
  {id:'sunglasses', name:'Sunglasses', icon:'🕶️', weight:.2},
  {id:'sunhat', name:'Sun hat', icon:'👒', weight:.2},
  {id:'umbrella', name:'Compact umbrella', icon:'☂️', weight:.5},
  {id:'scarf', name:'Warm scarf', icon:'🧣', weight:.4},
  {id:'boots', name:'Winter boots', icon:'🥾', weight:1.8},
  {id:'adapter', name:'Travel adapter', icon:'🔌', weight:.2},
  {id:'camera', name:'Camera', icon:'📷', weight:1.4},
  {id:'laptop', name:'Laptop', icon:'💻', weight:1.8},
  {id:'battery', name:'Portable battery', icon:'🔋', weight:.3},
  {id:'headphones', name:'Headphones', icon:'🎧', weight:.3},
  {id:'books', name:'Three books', icon:'📚', weight:2.1},
  {id:'journal', name:'Travel journal', icon:'📓', weight:.4},
  {id:'daypack', name:'Small daypack', icon:'🎒', weight:.6},
  {id:'bottle', name:'Reusable water bottle', icon:'💧', weight:.4},
  {id:'sandals', name:'Sandals', icon:'🩴', weight:.7},
  {id:'laundrybag', name:'Laundry bag', icon:'🧺', weight:.1},
  {id:'hairdryer', name:'Hair dryer', icon:'💨', weight:1.5},
  {id:'heels', name:'Two pairs of heels', icon:'👠', weight:1.7},
  {id:'pillow', name:'Full-size pillow', icon:'🛏️', weight:2.4},
  {id:'snacks', name:'Travel snacks', icon:'🍫', weight:.7}
];

const PACKING_SCENARIOS = [
  {city:'Barcelona', detail:'7 sunny spring days · 64–72°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['jacket','sunscreen','sunglasses','swimsuit','daypack']},
  {city:'Athens', detail:'6 warm days with lots of walking · 68–78°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['sunscreen','sunhat','bottle','sandals','daypack']},
  {city:'London', detail:'5 cool, rainy days · 45–55°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['raincoat','jacket','umbrella','scarf','battery']},
  {city:'Reykjavík', detail:'5 winter days with wind and snow · 28–38°F', required:['passport','phone','medication','outfits','basics','pajamas','toiletries','adapter'], helpful:['boots','scarf','jacket','raincoat','battery']},
  {city:'Lisbon', detail:'4 bright weekend days · 62–70°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['jacket','sunscreen','camera','sunglasses','daypack']},
  {city:'Paris', detail:'5 stylish spring days · 52–65°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['jacket','umbrella','camera','journal','daypack']},
  {city:'Rome', detail:'6 hot summer days · 75–88°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['sunscreen','sunhat','bottle','sandals','sunglasses']},
  {city:'Amsterdam', detail:'4 breezy days with possible rain · 50–62°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['raincoat','umbrella','jacket','daypack','camera']},
  {city:'Marrakech', detail:'5 warm, dry days · 72–86°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['sunscreen','sunhat','bottle','sunglasses','daypack']},
  {city:'Dublin', detail:'5 cool days with quick rain showers · 46–57°F', required:['passport','phone','medication','shoes','outfits','basics','pajamas','toiletries','adapter'], helpful:['raincoat','umbrella','jacket','scarf','journal']}
];

function shuffled(items){
  const copy = [...items];
  for(let i=copy.length-1;i>0;i--){
    const j = Math.floor(Math.random() * (i+1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let destinationQuestions = [];
let destinationIndex = 0;
let destinationPoints = 0;
let destinationAnswered = false;
let destinationFinished = false;

function startDestinationGame(){
  destinationQuestions = shuffled(DESTINATION_CITIES).slice(0, 10);
  destinationIndex = 0;
  destinationPoints = 0;
  destinationFinished = false;
  showDestinationQuestion();
}

function showDestinationQuestion(){
  const question = destinationQuestions[destinationIndex];
  const visual = document.getElementById('destinationVisual');
  const nextButton = document.getElementById('nextDestination');
  if(!question || !visual) return;
  destinationAnswered = false;
  visual.style.backgroundImage = question.image
    ? `linear-gradient(180deg,rgba(43,31,24,.08),rgba(43,31,24,.5)), url("${question.image}")`
    : `linear-gradient(145deg,${question.colors[0]},${question.colors[1]})`;
  document.getElementById('destinationEmoji').textContent = question.emoji;
  document.getElementById('destinationRound').textContent = `Round ${destinationIndex + 1} of ${destinationQuestions.length}`;
  document.getElementById('destinationScore').textContent = `${destinationPoints} point${destinationPoints===1 ? '' : 's'}`;
  document.getElementById('destinationClue').textContent = question.clue;
  document.getElementById('destinationFeedback').textContent = '';
  nextButton.hidden = true;
  nextButton.textContent = destinationIndex===destinationQuestions.length-1 ? 'See final score' : 'Next city';
  const alternatives = shuffled(DESTINATION_CITIES.filter(item=>item.city!==question.city)).slice(0, 3);
  const options = shuffled([question, ...alternatives]);
  const optionsContainer = document.getElementById('destinationOptions');
  optionsContainer.innerHTML = '';
  options.forEach(option=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'destination-option';
    button.textContent = `${option.city}, ${option.country}`;
    button.addEventListener('click', ()=>answerDestination(button, option.city));
    optionsContainer.appendChild(button);
  });
}

function answerDestination(selectedButton, city){
  if(destinationAnswered) return;
  destinationAnswered = true;
  const question = destinationQuestions[destinationIndex];
  const correct = city===question.city;
  if(correct) destinationPoints++;
  document.querySelectorAll('.destination-option').forEach(button=>{
    button.disabled = true;
    if(button.textContent.startsWith(`${question.city},`)) button.classList.add('correct');
  });
  if(!correct) selectedButton.classList.add('incorrect');
  document.getElementById('destinationScore').textContent = `${destinationPoints} point${destinationPoints===1 ? '' : 's'}`;
  document.getElementById('destinationFeedback').textContent = `${correct ? 'Correct!' : `That was ${question.city}.`} ${question.fact}`;
  document.getElementById('nextDestination').hidden = false;
}

const nextDestinationButton = document.getElementById('nextDestination');
if(nextDestinationButton){
  nextDestinationButton.addEventListener('click', ()=>{
    if(destinationFinished){
      startDestinationGame();
      return;
    }
    if(destinationIndex < destinationQuestions.length-1){
      destinationIndex++;
      showDestinationQuestion();
      return;
    }
    const feedback = document.getElementById('destinationFeedback');
    feedback.textContent = `Final score: ${destinationPoints} out of ${destinationQuestions.length}. ${destinationPoints>=8 ? 'European city expert!' : destinationPoints>=5 ? 'Great travel instincts!' : 'Time for another trip around Europe!'}`;
    nextDestinationButton.textContent = 'Play again';
    destinationFinished = true;
  });
}

let packingScenarioIndex = 0;
let packedItems = new Set();

function startPackingGame(useNext=false){
  packingScenarioIndex = useNext ? (packingScenarioIndex + 1) % PACKING_SCENARIOS.length : Math.floor(Math.random() * PACKING_SCENARIOS.length);
  packedItems = new Set();
  const scenario = PACKING_SCENARIOS[packingScenarioIndex];
  document.getElementById('packingDestination').textContent = scenario.city;
  document.getElementById('packingScenario').textContent = scenario.detail;
  document.getElementById('packingFeedback').textContent = '';
  const container = document.getElementById('packingItems');
  if(!container) return;
  container.innerHTML = '';
  PACKING_ITEMS.forEach(item=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'packing-item';
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<span class="packing-item-icon">${item.icon}</span><span class="packing-item-copy">${item.name}</span><span class="packing-item-weight">${item.weight.toFixed(1)} kg</span>`;
    button.addEventListener('click', ()=>{
      if(packedItems.has(item.id)) packedItems.delete(item.id);
      else packedItems.add(item.id);
      button.classList.toggle('selected', packedItems.has(item.id));
      button.setAttribute('aria-pressed', String(packedItems.has(item.id)));
      updatePackingSummary();
    });
    container.appendChild(button);
  });
  updatePackingSummary();
}

function updatePackingSummary(){
  const selected = PACKING_ITEMS.filter(item=>packedItems.has(item.id));
  const weight = selected.reduce((sum,item)=>sum+item.weight,0);
  document.getElementById('packingWeight').textContent = weight.toFixed(1);
  const bar = document.getElementById('packingWeightBar');
  bar.style.width = `${Math.min(100, weight / 20 * 100)}%`;
  bar.style.background = weight>20 ? '#a95f57' : weight>17 ? '#c69245' : '#68866d';
  document.getElementById('packingSummary').textContent = selected.length
    ? `${selected.length} item${selected.length===1 ? '' : 's'} packed: ${selected.map(item=>item.name).join(', ')}.`
    : 'Your suitcase is empty.';
}

const checkSuitcaseButton = document.getElementById('checkSuitcase');
if(checkSuitcaseButton){
  checkSuitcaseButton.addEventListener('click', ()=>{
    const scenario = PACKING_SCENARIOS[packingScenarioIndex];
    const selected = PACKING_ITEMS.filter(item=>packedItems.has(item.id));
    const weight = selected.reduce((sum,item)=>sum+item.weight,0);
    const missing = scenario.required.filter(id=>!packedItems.has(id));
    const helpful = scenario.helpful.filter(id=>packedItems.has(id)).length;
    const missingNames = missing.map(id=>PACKING_ITEMS.find(item=>item.id===id).name);
    let score = Math.max(0, 70 - missing.length * 12) + helpful * 8;
    if(weight<=20 && weight>=8) score += 6;
    if(weight>20) score -= Math.ceil((weight-20)*5);
    score = Math.max(0, Math.min(100, score));
    let message = `Packing score: ${score}/100. `;
    if(weight>20) message += `Your bag is ${(weight-20).toFixed(1)} kg over the limit. `;
    if(missing.length) message += `Still needed: ${missingNames.join(', ')}. `;
    if(!missing.length && weight<=20) message += 'You packed every essential and stayed under the limit! ';
    message += `${helpful} of ${scenario.helpful.length} destination-smart extras packed.`;
    document.getElementById('packingFeedback').textContent = message;
  });
}

const newPackingTripButton = document.getElementById('newPackingTrip');
if(newPackingTripButton) newPackingTripButton.addEventListener('click', ()=>startPackingGame(true));

document.querySelectorAll('[data-game]').forEach(button=>{
  button.addEventListener('click', ()=>{
    const game = button.dataset.game;
    document.querySelectorAll('[data-game]').forEach(item=>item.classList.toggle('active', item===button));
    document.querySelectorAll('[data-game-panel]').forEach(panel=>panel.classList.toggle('active', panel.dataset.gamePanel===game));
  });
});

startDestinationGame();
startPackingGame();

// Slideshow
// Slideshow - populate from manifest if available, otherwise use defaults embedded earlier
let slides = [];
let cur = 0;
function createSlide(url){
  const d = document.createElement('div'); d.className='slide'; d.style.backgroundImage = `url('${url}')`;
  return d;
}
async function loadSlides(){
  const container = document.getElementById('slideshow');
  if(!container) return;
  container.innerHTML = '';
  // try manifest
  try{
    const res = await fetch('assets/images/manifest.json');
    if(res.ok){
      const list = await res.json();
      if(Array.isArray(list) && list.length>0){
        list.forEach(p=>{ const url = 'assets/images/'+p; const s=createSlide(url); container.appendChild(s); });
      }
    }
  }catch(e){/* ignore */}
  // If the manifest cannot load (for example, when opened as a local file),
  // use only the bundled Barcelona and Athens photos.
  if(container.children.length===0){
    const defaults = [
      'assets/images/Barcelona-sehenswürdigkeiten-200608105044009.jpg',
      'assets/images/spain-barcelona-sagrada-familia-080416-az.jpg',
      'assets/images/barcelona-skyline.jpg',
      'assets/images/acropolis-city-state-Greece-Athens.jpg.webp',
      'assets/images/acropolis.jpg',
      'assets/images/athens-city-view.jpg',
      'assets/images/athens-acropolis-wide.jpg'
    ];
    defaults.forEach(u=>{ container.appendChild(createSlide(u)); });
  }
  slides = Array.from(container.querySelectorAll('.slide'));
  if(slides.length>0) showSlide(0);
}

function showSlide(i){
  slides.forEach(s=>s.classList.remove('active'));
  if(slides[i]) slides[i].classList.add('active');
}

function startSlideshow(){
  if(!slides || slides.length<=1) return;
  setInterval(()=>{ cur=(cur+1)%slides.length; showSlide(cur); },5000);
}

loadSlides().then(startSlideshow).catch(()=>{});

// Home world clocks
function initWorldClocks(){
  const clockCards = Array.from(document.querySelectorAll('.world-clock, .city-page-live'));
  if(clockCards.length===0) return;

  clockCards.forEach(card=>{
    const zone = card.dataset.timezone;
    card._clockFormatters = {
      time: new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      date: new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      }),
      parts: new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      })
    };
  });

  function updateWorldClocks(){
    const now = new Date();
    clockCards.forEach(card=>{
      const fmts = card._clockFormatters;
      const timeEl = card.querySelector('[data-role="time"]');
      const dateEl = card.querySelector('[data-role="date"]');
      const hourHand = card.querySelector('.clock-hour');
      const minuteHand = card.querySelector('.clock-minute');

      if(timeEl) timeEl.textContent = fmts.time.format(now).toUpperCase();
      if(dateEl) dateEl.textContent = fmts.date.format(now);

      const parts = fmts.parts.formatToParts(now);
      const hour = parseInt(parts.find(p=>p.type==='hour')?.value || '0', 10);
      const minute = parseInt(parts.find(p=>p.type==='minute')?.value || '0', 10);
      const second = parseInt(parts.find(p=>p.type==='second')?.value || '0', 10);

      const hourDegrees = ((hour % 12) + minute / 60) * 30;
      const minuteDegrees = (minute + second / 60) * 6;

      if(hourHand) hourHand.style.transform = `rotate(${hourDegrees}deg)`;
      if(minuteHand) minuteHand.style.transform = `rotate(${minuteDegrees}deg)`;
    });
  }

  updateWorldClocks();
  setInterval(updateWorldClocks, 1000);
}

initWorldClocks();

// Current conditions from Open-Meteo, refreshed every 15 minutes.
function weatherDescription(code){
  const descriptions = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Freezing fog',
    51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    56: 'Light freezing drizzle', 57: 'Freezing drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    66: 'Light freezing rain', 67: 'Freezing rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
    80: 'Light showers', 81: 'Rain showers', 82: 'Heavy showers',
    85: 'Light snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
  };
  return descriptions[code] || 'Conditions unavailable';
}

async function updateWorldWeather(){
  await Promise.all(Array.from(document.querySelectorAll('.world-clock, .city-page-live')).map(async card=>{
    const weatherEl = card.querySelector('[data-role="weather"]');
    if(!weatherEl) return;
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), 10000);
    try{
      const params = new URLSearchParams({
        latitude: card.dataset.latitude,
        longitude: card.dataset.longitude,
        current: 'temperature_2m,weather_code',
        temperature_unit: 'celsius'
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
        signal: controller.signal
      });
      if(!response.ok) throw new Error('Weather request failed');
      const data = await response.json();
      const temperature = data.current?.temperature_2m;
      if(!Number.isFinite(temperature)) throw new Error('Missing temperature');
      const fahrenheit = Math.round(temperature * 9 / 5 + 32);
      weatherEl.textContent = `${fahrenheit}°F / ${Math.round(temperature)}°C · ${weatherDescription(data.current.weather_code)}`;
    }catch(e){
      weatherEl.textContent = 'Weather unavailable';
    }finally{
      clearTimeout(timeout);
    }
  }));
}

updateWorldWeather();
setInterval(updateWorldWeather, 15 * 60 * 1000);

// Map and flights
let mapInitialized = false;
let map, flightsLayer;
const DEFAULT_MAP_ZOOM = 5;
const DEFAULT_MAP_CENTER = [37.5, -96];
let flightMarkers = [];
let flightPolylines = [];
const defaultFlights = [
  {from:'Chicago',to:'Barcelona',type:'flight',date:'2027-03-10',fromCoords:[41.8781,-87.6298],toCoords:[41.3851,2.1734]},
  {from:'Barcelona',to:'Athens',type:'flight',date:'2027-03-20',fromCoords:[41.3851,2.1734],toCoords:[37.9838,23.7275]},
  {from:'Athens',to:'Chicago',type:'flight',date:'2027-04-02',fromCoords:[37.9838,23.7275],toCoords:[41.8781,-87.6298]}
];

function sortFlightsChronologically(flights){
  const sorted = Array.from(flights || []).sort((a,b)=>{
    const aDate = a && a.date ? a.date : null;
    const bDate = b && b.date ? b.date : null;
    if(!aDate && !bDate) return 0;
    if(!aDate) return 1;
    if(!bDate) return -1;
    return aDate.localeCompare(bDate);
  });

  // Within each date, arrange connected legs into travel order.
  const result = [];
  for(let start=0; start<sorted.length;){
    const date = sorted[start] && sorted[start].date ? sorted[start].date : '';
    let end = start + 1;
    while(end < sorted.length && ((sorted[end] && sorted[end].date) || '') === date) end++;
    result.push(...orderSameDateLegs(sorted.slice(start, end)));
    start = end;
  }
  return result;
}

function orderSameDateLegs(legs){
  const timed = legs.filter(leg=>leg && leg.time);
  const untimed = legs.filter(leg=>!leg || !leg.time);
  timed.sort((a,b)=>a.time.localeCompare(b.time));

  const orderedTimed = [];
  for(let start=0; start<timed.length;){
    const time = timed[start].time;
    let end = start + 1;
    while(end < timed.length && timed[end].time===time) end++;
    orderedTimed.push(...orderConnectedLegs(timed.slice(start, end)));
    start = end;
  }
  return [...orderedTimed, ...orderConnectedLegs(untimed)];
}

function orderConnectedLegs(legs){
  const remaining = Array.from(legs);
  const ordered = [];
  const key = value=>String(value || '').trim().toLowerCase();

  while(remaining.length){
    // Prefer a route origin that is not another remaining leg's destination.
    let startIndex = remaining.findIndex((leg, index)=>
      !remaining.some((other, otherIndex)=>otherIndex!==index && key(other.to)===key(leg.from))
    );
    if(startIndex < 0) startIndex = 0;
    let current = remaining.splice(startIndex, 1)[0];
    ordered.push(current);

    while(remaining.length){
      const nextIndex = remaining.findIndex(leg=>key(leg.from)===key(current.to));
      if(nextIndex < 0) break;
      current = remaining.splice(nextIndex, 1)[0];
      ordered.push(current);
    }
  }
  return ordered;
}

function loadFlights(){
  const raw = localStorage.getItem('flights');
  if(!raw) {
    const flights = sortFlightsChronologically(defaultFlights);
    localStorage.setItem('flights', JSON.stringify(flights));
    return flights;
  }
  try{
    const parsed = JSON.parse(raw);
    if(!Array.isArray(parsed)) throw new Error('Invalid flights data');
    const flights = sortFlightsChronologically(normalizeFlightCityNames(parsed));
    // Keep older saved data normalized after the next load as well.
    if(JSON.stringify(flights)!==raw) localStorage.setItem('flights', JSON.stringify(flights));
    return flights;
  }catch(e){
    const flights = sortFlightsChronologically(defaultFlights);
    localStorage.setItem('flights', JSON.stringify(flights));
    return flights;
  }
}

function saveFlights(flights){
  localStorage.setItem('flights', JSON.stringify(sortFlightsChronologically(normalizeFlightCityNames(flights))));
  renderCityUpcoming();
  renderCountryTracker();
}

function formatCityPlanDate(date, time){
  if(!date) return 'Date TBD';
  const parsed = new Date(`${date}T12:00:00`);
  const dateLabel = Number.isNaN(parsed.getTime()) ? date : new Intl.DateTimeFormat('en-US', {
    month:'short', day:'numeric', year:'numeric'
  }).format(parsed);
  if(!time) return dateLabel;
  const [hour, minute] = time.split(':').map(Number);
  const timeDate = new Date(2000, 0, 1, hour, minute);
  const timeLabel = new Intl.DateTimeFormat('en-US', {hour:'numeric', minute:'2-digit'}).format(timeDate);
  return `${dateLabel} · ${timeLabel}`;
}

function renderCityUpcoming(){
  document.querySelectorAll('.city-upcoming-list[data-airport-code]').forEach(container=>{
    const airportCode = container.dataset.airportCode;
    const cityName = AIRPORT_CITY_NAMES[airportCode] || '';
    const flights = loadFlights().filter(leg=>
      String(leg.fromAirportCode || '').toUpperCase()===airportCode ||
      String(leg.toAirportCode || '').toUpperCase()===airportCode ||
      String(leg.from || '').toLowerCase()===cityName.toLowerCase() ||
      String(leg.to || '').toLowerCase()===cityName.toLowerCase()
    );
    container.innerHTML = '';
    if(flights.length===0){
      const empty = document.createElement('div');
      empty.className = 'city-empty-state';
      empty.textContent = 'Travel plans will appear here when a route for this city is added to the map.';
      container.appendChild(empty);
      return;
    }
    flights.forEach(leg=>{
      const item = document.createElement('div');
      item.className = 'city-upcoming-item';
      const date = document.createElement('div');
      date.className = 'city-upcoming-date';
      date.textContent = formatCityPlanDate(leg.date, leg.time);
      const route = document.createElement('div');
      route.className = 'city-upcoming-route';
      route.textContent = `${transportEmoji(leg.type)} ${leg.from} → ${leg.to}`;
      item.append(date, route);
      container.appendChild(item);
    });
  });
}

async function loadFlightsFromRepository(){
  const response = await fetch('flights.json', {cache:'no-store'});
  if(!response.ok) throw new Error(`Unable to load flights.json (${response.status})`);
  const flights = await response.json();
  const validCoords = coords => Array.isArray(coords) && coords.length===2 && coords.every(Number.isFinite);
  const valid = Array.isArray(flights) && flights.every(item=>
    item && typeof item.from==='string' && typeof item.to==='string' &&
    validCoords(item.fromCoords) && validCoords(item.toCoords)
  );
  if(!valid) throw new Error('flights.json contains invalid travel paths');
  saveFlights(flights);
  return flights;
}

function initMapIfNeeded(){
  if(mapInitialized) return;
  mapInitialized = true;
  map = L.map('mapid',{scrollWheelZoom:false}).setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(map);
  flightsLayer = L.layerGroup().addTo(map);
  // single click zoom to the clicked location at a sensible default zoom level
  map.on('click', (e)=>{ try{ if(e && e.latlng) map.setView(e.latlng, DEFAULT_MAP_ZOOM); }catch(e){} });
  renderFlights();
  // wire the progress slider to adjust brown intensity
  const slider = document.getElementById('progressSlider');
  if(slider){
    slider.addEventListener('input', ()=>{
      const max = parseFloat(slider.max) || 100;
      const val = parseFloat(slider.value) || 0;
      const pct = max>0 ? Math.min(1, val/max) : Math.min(1, val/100);
      updateMapBrownsByProgress(pct);
    });
    // initialize based on current slider
    const initMax = parseFloat(slider.max) || 100;
    const initVal = parseFloat(slider.value) || 0;
    updateMapBrownsByProgress(initMax>0 ? Math.min(1, initVal/initMax) : Math.min(1, initVal/100));
  }
  const speedSlider = document.getElementById('speedSlider');
  const speedValue = document.getElementById('speedValue');
  if(speedSlider){
    const updateSpeed = ()=>{
      playbackSpeedMultiplier = parseFloat(speedSlider.value) || 1;
      if(speedValue) speedValue.textContent = `${playbackSpeedMultiplier}×`;
    };
    speedSlider.addEventListener('input', updateSpeed);
    updateSpeed();
  }
  // fitBounds button removed — map controls simplified
  document.getElementById('playFlights').addEventListener('click', ()=>{ toggleFlightAnimation(); });
  document.getElementById('previousFlight').addEventListener('click', ()=>{ changePlaybackLeg(-1); });
  document.getElementById('nextFlight').addEventListener('click', ()=>{ changePlaybackLeg(1); });
}

// The only editing function exposed in the UI is travel-path editing.
const topEditBtn = document.getElementById('topEditBtn');
const editMenu = document.getElementById('editMenu');
if(topEditBtn){
  topEditBtn.addEventListener('click', ()=>{
    showTab('edit');
  });
}

const backToMapBtn = document.getElementById('backToMapBtn');
if(backToMapBtn){
  backToMapBtn.addEventListener('click', ()=>showTab('map'));
}

// Menu buttons
const menuEditMap = document.getElementById('menuEditMap');
const menuEditPostcards = document.getElementById('menuEditPostcards');
if(menuEditMap){ menuEditMap.addEventListener('click', ()=>{ if(editMenu) editMenu.style.display='none'; showTab('edit'); }); }
if(menuEditPostcards){ menuEditPostcards.addEventListener('click', ()=>{ if(editMenu) editMenu.style.display='none'; showTab('postcard-editor'); }); }

// Hide menu when clicking outside
document.addEventListener('click', (e)=>{
  if(!editMenu) return;
  const target = e.target;
  if(target===topEditBtn || topEditBtn.contains(target) || editMenu.contains(target)) return;
  if(editMenu.style.display==='block') editMenu.style.display='none';
});

function greatCirclePoints(fromCoords, toCoords, segments=160){
  const toRadians = degrees=>degrees * Math.PI / 180;
  const toDegrees = radians=>radians * 180 / Math.PI;
  const lat1 = toRadians(fromCoords[0]);
  const lon1 = toRadians(fromCoords[1]);
  const lat2 = toRadians(toCoords[0]);
  const lon2 = toRadians(toCoords[1]);
  const angle = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2-lat1)/2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2-lon1)/2) ** 2
  ));

  if(angle < 0.000001) return [fromCoords, toCoords];
  const sinAngle = Math.sin(angle);
  const points = [];
  let previousLongitude = fromCoords[1];
  for(let i=0; i<=segments; i++){
    const fraction = i / segments;
    const a = Math.sin((1-fraction) * angle) / sinAngle;
    const b = Math.sin(fraction * angle) / sinAngle;
    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
    const latitude = toDegrees(Math.atan2(z, Math.sqrt(x*x + y*y)));
    let longitude = toDegrees(Math.atan2(y, x));
    while(longitude - previousLongitude > 180) longitude -= 360;
    while(longitude - previousLongitude < -180) longitude += 360;
    points.push([latitude, longitude]);
    previousLongitude = longitude;
  }
  return points;
}

function curveRoutePoints(points, curveOffset){
  if(!curveOffset || !Array.isArray(points) || points.length < 2) return points;
  const start = points[0];
  const end = points[points.length - 1];
  const middleLatitude = (start[0] + end[0]) / 2;
  const longitudeScale = Math.max(0.2, Math.cos(middleLatitude * Math.PI / 180));
  const eastWest = (end[1] - start[1]) * longitudeScale;
  const northSouth = end[0] - start[0];
  const length = Math.hypot(eastWest, northSouth) || 1;
  const perpendicularEast = -northSouth / length;
  const perpendicularNorth = eastWest / length;
  const distance = routeDistanceKm(start, end);
  const bend = Math.min(4, Math.max(0.45, distance / 1800)) * curveOffset;

  return points.map((point, index)=>{
    const arc = Math.sin(Math.PI * index / (points.length - 1)) * bend;
    return [
      point[0] + perpendicularNorth * arc,
      point[1] + perpendicularEast * arc / longitudeScale
    ];
  });
}

function flightCurveOffset(leg, index, flights){
  if(leg.type!=='flight') return 0;
  const endpointKey = value=>String(value || '').trim().toLowerCase();
  const routeEndpoint = (item, side)=>{
    const code = endpointKey(item[`${side}AirportCode`]);
    if(code) return code;
    const coords = item[`${side}Coords`];
    if(Array.isArray(coords) && coords.length===2) return `${coords[0].toFixed(2)},${coords[1].toFixed(2)}`;
    return endpointKey(item[side]);
  };
  const routeKey = item=>[routeEndpoint(item, 'from'), routeEndpoint(item, 'to')].sort().join('|');
  const key = routeKey(leg);
  // curveRoutePoints flips its perpendicular when a route is reversed. Normalize
  // to one canonical direction so outbound and return offsets remain distinct.
  const directionScale = routeEndpoint(leg, 'from') <= routeEndpoint(leg, 'to') ? 1 : -1;
  const airportPair = [endpointKey(leg.fromAirportCode), endpointKey(leg.toAirportCode)].sort().join('|');
  const cityPair = [endpointKey(leg.from), endpointKey(leg.to)].sort().join('|');
  const curveScale = airportPair==='atl|bhm' || cityPair==='atlanta|birmingham' ? 0.3 : 1;
  const matchingIndexes = flights
    .map((item, itemIndex)=>item.type==='flight' && routeKey(item)===key ? itemIndex : -1)
    .filter(itemIndex=>itemIndex>=0);
  const occurrence = Math.max(0, matchingIndexes.indexOf(index));
  if(matchingIndexes.length===1){
    return directionScale * curveScale;
  }
  if(occurrence===0) return 0;
  const side = occurrence % 2===1 ? 1 : -1;
  const level = Math.min(3, Math.ceil(occurrence / 2));
  return directionScale * side * (1 + level * 1.5) * curveScale;
}

function routeDistanceKm(fromCoords, toCoords){
  const toRadians = degrees=>degrees * Math.PI / 180;
  const lat1 = toRadians(fromCoords[0]);
  const lat2 = toRadians(toCoords[0]);
  const deltaLat = lat2 - lat1;
  const deltaLon = toRadians(toCoords[1] - fromCoords[1]);
  const a = Math.sin(deltaLat/2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon/2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function transportColor(type){
  if(type==='drive') return '#C56A32';
  if(type==='bus') return '#B56A3B';
  if(type==='train') return '#4A6B8B';
  if(type==='boat') return '#2E8B57';
  return '#8B5E4A';
}

function transportEmoji(type){
  if(type==='drive') return '🚗';
  if(type==='bus') return '🚌';
  if(type==='train') return '🚆';
  if(type==='boat') return '⛴️';
  return '✈️';
}

const drivingRouteCache = new Map();

function resampleRoute(points, sampleCount=160){
  if(!Array.isArray(points) || points.length < 2) return points;
  const cumulative = [0];
  for(let i=1; i<points.length; i++){
    cumulative.push(cumulative[i-1] + routeDistanceKm(points[i-1], points[i]));
  }
  const total = cumulative[cumulative.length-1];
  if(total===0) return [points[0], points[points.length-1]];
  const sampled = [];
  let segment = 1;
  for(let i=0; i<=sampleCount; i++){
    const target = total * i / sampleCount;
    while(segment < cumulative.length-1 && cumulative[segment] < target) segment++;
    const startDistance = cumulative[segment-1];
    const segmentDistance = cumulative[segment] - startDistance;
    const ratio = segmentDistance ? (target - startDistance) / segmentDistance : 0;
    sampled.push([
      points[segment-1][0] + (points[segment][0] - points[segment-1][0]) * ratio,
      points[segment-1][1] + (points[segment][1] - points[segment-1][1]) * ratio
    ]);
  }
  return sampled;
}

async function travelRoutePoints(leg, segments=160, curveOffset=0){
  if(leg.type!=='drive' && leg.type!=='bus'){
    const route = greatCirclePoints(leg.fromCoords, leg.toCoords, segments);
    return leg.type==='flight' ? curveRoutePoints(route, curveOffset) : route;
  }
  const key = `${leg.fromCoords.join(',')}|${leg.toCoords.join(',')}`;
  if(drivingRouteCache.has(key)) return drivingRouteCache.get(key);
  try{
    const coordinates = `${leg.fromCoords[1]},${leg.fromCoords[0]};${leg.toCoords[1]},${leg.toCoords[0]}`;
    const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`);
    if(!response.ok) throw new Error(`Routing request failed (${response.status})`);
    const data = await response.json();
    const geometry = data.routes && data.routes[0] && data.routes[0].geometry;
    if(!geometry || !Array.isArray(geometry.coordinates)) throw new Error('No driving route found');
    const route = resampleRoute(geometry.coordinates.map(point=>[point[1], point[0]]), segments);
    drivingRouteCache.set(key, route);
    return route;
  }catch(error){
    console.warn('Driving directions unavailable; using a direct route.', error);
    return greatCirclePoints(leg.fromCoords, leg.toCoords, segments);
  }
}

function renderFlights(){
  flightsLayer.clearLayers();
  flightMarkers = [];
  flightPolylines = [];
  const flights = loadFlights();
  // place unique location pins
  const locMap = {};
  flights.forEach(f=>{
    locMap[f.fromCoords.join(',')] = {name:f.from, code:f.fromAirportCode, coords:f.fromCoords};
    locMap[f.toCoords.join(',')] = {name:f.to, code:f.toAirportCode, coords:f.toCoords};
  });
  Object.values(locMap).forEach(location=>{
    const mk = L.circleMarker(location.coords, {
      radius: 6,
      fillColor: '#BD8371',
      color: '#623E2A',
      weight: 1,
      fillOpacity: 1
    }).addTo(flightsLayer);
    const popup = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = location.code ? `${location.code} · ${location.name}` : location.name;
    const coords = document.createElement('div');
    coords.textContent = `${location.coords[0].toFixed(4)}, ${location.coords[1].toFixed(4)}`;
    popup.append(title, coords);
    mk.bindPopup(popup);
    if(location.code) mk.bindTooltip(location.code, {direction:'top', offset:[0,-6]});
    flightMarkers.push(mk);
  });
  // draw legs
  flights.forEach(async (f, index)=>{
    const color = transportColor(f.type);
    const routePoints = await travelRoutePoints(f, 160, flightCurveOffset(f, index, flights));
    const pl = L.polyline(routePoints,{color:color,weight:3,opacity:0}).addTo(flightsLayer);
    flightPolylines[index] = pl;
  });
  // update timeline below the map
  renderTimeline(flights);
}

function formatDateLabel(dstr){
  if(!dstr) return 'TBD';
  try{
    const d = new Date(dstr+'T00:00:00');
    const opts = {month:'short', day:'numeric', year:'numeric'};
    const parts = new Intl.DateTimeFormat('en', opts).format(d).toUpperCase().split(' ');
    // convert 'Mar 5, 2027' -> 'MAR 5 2027'
    return parts.join(' ');
  }catch(e){ return dstr; }
}

function formatRangeLabel(startStr, endStr){
  if(!startStr && !endStr) return 'TBD';
  if(!endStr) return formatDateLabel(startStr);
  try{
    const s = new Date(startStr+'T00:00:00');
    const e = new Date(endStr+'T00:00:00');
    const optsNoYear = {month:'short', day:'numeric'};
    const optsWithYear = {month:'short', day:'numeric', year:'numeric'};
    if(s.getFullYear() === e.getFullYear()){
      const sLbl = new Intl.DateTimeFormat('en', optsNoYear).format(s).toUpperCase();
      const eLbl = new Intl.DateTimeFormat('en', optsWithYear).format(e).toUpperCase();
      // eLbl already has year; produce: 'JAN 4 - FEB 13 2027'
      const eParts = eLbl.split(' ');
      const eYear = eParts[eParts.length-1];
      const eNoYear = eParts.slice(0,eParts.length-1).join(' ');
      return `${sLbl} - ${eNoYear} ${eYear}`;
    } else {
      const sLbl = new Intl.DateTimeFormat('en', optsWithYear).format(s).toUpperCase();
      const eLbl = new Intl.DateTimeFormat('en', optsWithYear).format(e).toUpperCase();
      return `${sLbl} - ${eLbl}`;
    }
  }catch(e){ return (startStr||'') + (endStr?(' - '+endStr):''); }
}

function renderTimeline(flights){
  const container = document.getElementById('timeline');
  if(!container) return;
  container.innerHTML = '';
  const heading = document.createElement('div'); heading.className='heading'; heading.textContent='FULL SCHEDULE';
  container.appendChild(heading);
  const list = document.createElement('div'); list.className='timeline-list';

  // sort flights by date, put TBD last
  const ordered = Array.from(flights).sort((a,b)=>{
    if(!a.date) return 1; if(!b.date) return -1;
    return new Date(a.date) - new Date(b.date);
  });

  // Show only travel legs. Do not infer or display stays between them.
  if(ordered.length===0){
    const p = document.createElement('div'); p.className='timeline-item'; p.textContent='No scheduled travel yet.'; list.appendChild(p);
  } else {
    for(let i=0;i<ordered.length;i++){
      const cur = ordered[i];
      // Flight event
      const flightItem = document.createElement('div'); flightItem.className='timeline-item';
      const flightDateEl = document.createElement('div'); flightDateEl.className='timeline-date';
      flightDateEl.textContent = cur.date ? formatDateLabel(cur.date) : 'TBD';
      const flightEv = document.createElement('div'); flightEv.className='timeline-event';
      flightEv.textContent = (cur.date || true) ? ((cur.type==='flight')? `FLY TO ${cur.to.toUpperCase()}` : `${(cur.type||'TRAVEL').toUpperCase()} TO ${cur.to.toUpperCase()}`) : 'TBD';
      flightItem.appendChild(flightDateEl); flightItem.appendChild(flightEv);
      list.appendChild(flightItem);

    }
  }

  // If no flights, show placeholder
  if(ordered.length===0){
    const p = document.createElement('div'); p.className='timeline-item'; p.textContent='No scheduled travel yet.'; list.appendChild(p);
  }

  container.appendChild(list);
}

// Compute a darker shade by mixing towards black. amount: 0..1
function darkenHex(hex, amount){
  const hc = hex.replace('#','');
  const r = parseInt(hc.substring(0,2),16);
  const g = parseInt(hc.substring(2,4),16);
  const b = parseInt(hc.substring(4,6),16);
  const nr = Math.max(0, Math.round(r*(1-amount)));
  const ng = Math.max(0, Math.round(g*(1-amount)));
  const nb = Math.max(0, Math.round(b*(1-amount)));
  return '#'+[nr,ng,nb].map(v=>v.toString(16).padStart(2,'0')).join('');
}

function updateMapBrownsByProgress(percent){
  // percent 0..1 -> map via sqrt to make small slider movements more visible, up to 90% darkening
  const pct = Math.min(1, Math.max(0, percent));
  const scale = Math.sqrt(pct) * 0.9;
  const baseFill = '#BD8371';
  const baseStroke = '#623E2A';
  const basePoly = '#8B5E4A';
  const newFill = darkenHex(baseFill, scale);
  const newStroke = darkenHex(baseStroke, scale);
  const newPoly = darkenHex(basePoly, scale);
  // update markers
  flightMarkers.forEach(mk=>{
    try{ mk.setStyle({fillColor:newFill, color:newStroke}); }catch(e){}
  });
  // update polylines
  flightPolylines.forEach(pl=>{
    try{ pl.setStyle({color:newPoly}); }catch(e){}
  });
  // also update slider thumb/track subtly by setting a CSS var used in styles
  document.documentElement.style.setProperty('--brown-1', newStroke);
  document.documentElement.style.setProperty('--brown-2', newFill);
}

// Animation state
let isAnimating = false;
let isPaused = false;
let playbackIndex = 0;
let playbackRunId = 0;
let animMarker = null;
let animLine = null;
let playbackSpeedMultiplier = 1;

function playbackKilometersPerSecond(type){
  if(type==='drive' || type==='bus') return 30;
  if(type==='train') return 120;
  if(type==='boat') return 70;
  return 1000;
}

function createTransportIcon(type){
  const emoji = transportEmoji(type);
  return L.divIcon({className:'plane-icon', html:`<span class="transport-emoji">${emoji}</span>`, iconSize:[28,28]});
}

function transportPlaybackLabel(leg){
  const type = leg.type || 'flight';
  const emoji = transportEmoji(type);
  const typeLabel = type==='bus' ? 'Day trip bus' : type.charAt(0).toUpperCase() + type.slice(1);
  let dateLabel = '';
  if(leg.date){
    try{
      const date = new Date(`${leg.date}T00:00:00`);
      dateLabel = new Intl.DateTimeFormat('en', {month:'short', day:'numeric'}).format(date);
    }catch(e){}
  }
  const fromLabel = leg.fromAirportCode ? `${leg.fromAirportCode} (${leg.from})` : leg.from;
  const toLabel = leg.toAirportCode ? `${leg.toAirportCode} (${leg.to})` : leg.to;
  return `${emoji} ${typeLabel} · ${fromLabel} → ${toLabel}${dateLabel ? ` · ${dateLabel}` : ''}`;
}

function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

function focusMapOnLeg(routePoints){
  return new Promise(resolve=>{
    const start = routePoints[0];
    const end = routePoints[routePoints.length - 1];
    const distanceKm = start && end ? routeDistanceKm(start, end) : Infinity;
    const isCloseTrip = distanceKm <= 200;
    const isRegionalTrip = distanceKm > 200 && distanceKm <= 900;
    const maximumZoom = isRegionalTrip ? 8 : 7;

    let settled = false;
    const finish = ()=>{
      if(settled) return;
      settled = true;
      map.off('moveend', finish);
      resolve();
    };

    map.once('moveend', finish);
    const animationOptions = {
      animate: true,
      duration: Math.max(0.1, 1.1 / playbackSpeedMultiplier)
    };
    if(isCloseTrip){
      map.flyTo(L.latLngBounds(routePoints).getCenter(), 9, animationOptions);
    }else{
      map.flyToBounds(routePoints, {
        padding: [60, 60],
        maxZoom: maximumZoom,
        ...animationOptions
      });
    }

    // Leaflet may skip moveend when the requested view is already active.
    setTimeout(finish, Math.max(200, 1400 / playbackSpeedMultiplier));
  });
}

async function waitWhilePlaybackPaused(runId){
  while(isPaused && runId===playbackRunId) await sleep(60);
}

async function animateFlightsSequentially(startIndex=0, runId=playbackRunId){
  const flights = loadFlights();
  if(flights.length===0) return;
  flightPolylines.forEach((line, index)=>line.setStyle({opacity:index < startIndex ? 0.9 : 0}));
  // compute total steps for slider
  const stepsPerLeg = 160;
  const totalSteps = flights.length * stepsPerLeg;
  const slider = document.getElementById('progressSlider');
  slider.max = totalSteps;
  slider.value = startIndex * stepsPerLeg;
  document.getElementById('currentTransport').textContent = '';


  // create animation marker and line
  if(animMarker){ map.removeLayer(animMarker); animMarker=null; }
  if(animLine){ map.removeLayer(animLine); animLine=null; }
  animMarker = L.marker(flights[startIndex].fromCoords,{icon:createTransportIcon(flights[startIndex].type),zIndexOffset:1000}).addTo(map);
  animLine = L.polyline([], {color:'#FFDAB9',weight:4,opacity:0.95}).addTo(map);

  let stepCounter = startIndex * stepsPerLeg;
  for(let idx=startIndex; idx<flights.length && isAnimating && runId===playbackRunId; idx++){
    await waitWhilePlaybackPaused(runId);
    if(!isAnimating || runId!==playbackRunId) break;
    playbackIndex = idx;
    const f = flights[idx];
    const routePoints = await travelRoutePoints(f, stepsPerLeg, flightCurveOffset(f, idx, flights));
    const routeKm = routePoints.slice(1).reduce((total, point, i)=>total + routeDistanceKm(routePoints[i], point), 0);
    const duration = routeKm / playbackKilometersPerSecond(f.type) * 1000;
    document.getElementById('currentTransport').textContent = transportPlaybackLabel(f);
    await focusMapOnLeg(routePoints);
    if(!isAnimating || runId!==playbackRunId) break;
    await waitWhilePlaybackPaused(runId);
    animLine.setLatLngs([]);
    animLine.setStyle({color: transportColor(f.type)});
    animMarker.setIcon(createTransportIcon(f.type));
    const stepTime = duration / Math.max(1, routePoints.length - 1);
    for(let i=0;i<routePoints.length && isAnimating && runId===playbackRunId;){
      await waitWhilePlaybackPaused(runId);
      if(!isAnimating || runId!==playbackRunId) break;
      animMarker.setLatLng(routePoints[i]);
      animLine.setLatLngs(routePoints.slice(0, i + 1));
      const frameSkip = Math.max(1, Math.floor(playbackSpeedMultiplier));
      const nextIndex = Math.min(routePoints.length, i + frameSkip);
      stepCounter += nextIndex - i;
      slider.value = Math.min(stepCounter, totalSteps);
      await sleep(stepTime * frameSkip / playbackSpeedMultiplier);
      i = nextIndex;
    }
    if(isAnimating && runId===playbackRunId && flightPolylines[idx]){
      flightPolylines[idx].setStyle({opacity:0.9});
    }
    // small pause between legs
    await sleep(300 / playbackSpeedMultiplier);
  }

  if(runId!==playbackRunId) return;
  // animation finished or cancelled
  isAnimating = false;
  isPaused = false;
  playbackIndex = 0;
  const btn = document.getElementById('playFlights'); btn.textContent = 'Play';
  // remove anim marker and line
  if(animMarker){ map.removeLayer(animMarker); animMarker=null; }
  if(animLine){ map.removeLayer(animLine); animLine=null; }
  // reset slider and transport display
  slider.value = slider.max;
  document.getElementById('currentTransport').textContent = '—';
}

function toggleFlightAnimation(){
  const btn = document.getElementById('playFlights');
  if(isAnimating){
    isPaused = !isPaused;
    btn.textContent = isPaused ? 'Resume' : 'Pause';
  } else {
    startPlaybackAt(playbackIndex);
  }
}

function startPlaybackAt(index){
  const flights = loadFlights();
  if(flights.length===0) return;
  playbackIndex = Math.max(0, Math.min(index, flights.length-1));
  const runId = ++playbackRunId;
  isAnimating = true;
  isPaused = false;
  document.getElementById('playFlights').textContent = 'Pause';
  animateFlightsSequentially(playbackIndex, runId).catch(()=>{
    if(runId===playbackRunId && isAnimating){
      isAnimating = false;
      isPaused = false;
      document.getElementById('playFlights').textContent = 'Play';
    }
  });
}

function changePlaybackLeg(direction){
  const flights = loadFlights();
  if(flights.length===0) return;
  const target = Math.max(0, Math.min(playbackIndex + direction, flights.length-1));
  startPlaybackAt(target);
}

// no saved view — we won't change the user's map view during animation

// Editor UI
const flightForm = document.getElementById('flightForm');
const flightsList = document.getElementById('flightsList');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelEdit');
const swapRouteBtn = document.getElementById('swapRouteBtn');
const airportLookupStatus = document.getElementById('airportLookupStatus');
let editingIndex = null;

if(swapRouteBtn){
  swapRouteBtn.addEventListener('click', ()=>{
    [
      ['fromAirportCode', 'toAirportCode'],
      ['from', 'to'],
      ['fromCoords', 'toCoords']
    ].forEach(([fromName, toName])=>{
      const fromInput = flightForm.elements[fromName];
      const toInput = flightForm.elements[toName];
      const fromValue = fromInput.value;
      fromInput.value = toInput.value;
      toInput.value = fromValue;
    });
    airportLookupStatus.textContent = 'To and from locations swapped.';
  });
}

const AIRPORT_CITY_NAMES = {
  ORD:'Chicago',
  YUL:'Montréal',
  BCN:'Barcelona',
  ATH:'Athens',
  MUC:'Munich',
  MLI:'Moline'
};

const AIRPORT_COUNTRIES = {
  ORD:null, MLI:null, YUL:null,
  BCN:{code:'ES', name:'Spain', flag:'🇪🇸'},
  ATH:{code:'GR', name:'Greece', flag:'🇬🇷'},
  MUC:{code:'DE', name:'Germany', flag:'🇩🇪'},
  CDG:{code:'FR', name:'France', flag:'🇫🇷'}, ORY:{code:'FR', name:'France', flag:'🇫🇷'},
  FCO:{code:'IT', name:'Italy', flag:'🇮🇹'}, MXP:{code:'IT', name:'Italy', flag:'🇮🇹'},
  LIS:{code:'PT', name:'Portugal', flag:'🇵🇹'},
  LHR:{code:'GB', name:'United Kingdom', flag:'🇬🇧'}, LGW:{code:'GB', name:'United Kingdom', flag:'🇬🇧'},
  DUB:{code:'IE', name:'Ireland', flag:'🇮🇪'},
  AMS:{code:'NL', name:'Netherlands', flag:'🇳🇱'},
  BRU:{code:'BE', name:'Belgium', flag:'🇧🇪'},
  ZRH:{code:'CH', name:'Switzerland', flag:'🇨🇭'},
  VIE:{code:'AT', name:'Austria', flag:'🇦🇹'},
  PRG:{code:'CZ', name:'Czechia', flag:'🇨🇿'},
  CPH:{code:'DK', name:'Denmark', flag:'🇩🇰'},
  KEF:{code:'IS', name:'Iceland', flag:'🇮🇸'}
};

const COUNTRY_TRACKER_EXCLUDED_ARRIVALS = new Set([
  'MUC|2027-03-27'
]);

const COUNTRY_DETAILS = {
  AT:{name:'Austria',flag:'🇦🇹'}, BE:{name:'Belgium',flag:'🇧🇪'}, HR:{name:'Croatia',flag:'🇭🇷'},
  CZ:{name:'Czechia',flag:'🇨🇿'}, DK:{name:'Denmark',flag:'🇩🇰'}, FR:{name:'France',flag:'🇫🇷'},
  DE:{name:'Germany',flag:'🇩🇪'}, GR:{name:'Greece',flag:'🇬🇷'}, IS:{name:'Iceland',flag:'🇮🇸'},
  IE:{name:'Ireland',flag:'🇮🇪'}, IT:{name:'Italy',flag:'🇮🇹'}, NL:{name:'Netherlands',flag:'🇳🇱'},
  MA:{name:'Morocco',flag:'🇲🇦'},
  NO:{name:'Norway',flag:'🇳🇴'}, PT:{name:'Portugal',flag:'🇵🇹'}, ES:{name:'Spain',flag:'🇪🇸'},
  SE:{name:'Sweden',flag:'🇸🇪'}, CH:{name:'Switzerland',flag:'🇨🇭'}, TR:{name:'Türkiye',flag:'🇹🇷'},
  GB:{name:'United Kingdom',flag:'🇬🇧'}
};

const PLANNED_COUNTRIES_KEY = 'plannedCountries';

function loadPlannedCountries(){
  try{
    const items = JSON.parse(localStorage.getItem(PLANNED_COUNTRIES_KEY) || '[]');
    return Array.isArray(items) ? items : [];
  }catch(e){ return []; }
}

function savePlannedCountries(items){
  localStorage.setItem(PLANNED_COUNTRIES_KEY, JSON.stringify(items || []));
  renderPlannedCountriesList();
  renderCountryTracker();
}

async function loadPlannedCountriesFromRepository(){
  if(localStorage.getItem(PLANNED_COUNTRIES_KEY)!==null){
    return loadPlannedCountries();
  }
  const response = await fetch('countries.json', {cache:'no-store'});
  if(!response.ok) throw new Error(`Unable to load countries.json (${response.status})`);
  const items = await response.json();
  if(!Array.isArray(items)) throw new Error('countries.json must contain a list');
  savePlannedCountries(items);
  return items;
}

function normalizeFlightCityNames(flights){
  return Array.from(flights || []).map(leg=>({
    ...leg,
    from: AIRPORT_CITY_NAMES[String(leg.fromAirportCode || '').toUpperCase()] || leg.from,
    to: AIRPORT_CITY_NAMES[String(leg.toAirportCode || '').toUpperCase()] || leg.to
  }));
}

function renderCountryTracker(){
  const container = document.getElementById('countryTracker');
  if(!container) return;
  const arrivals = new Map();
  loadFlights().forEach(leg=>{
    const airportCode = String(leg.toAirportCode || '').toUpperCase();
    if(COUNTRY_TRACKER_EXCLUDED_ARRIVALS.has(`${airportCode}|${leg.date || ''}`)) return;
    const country = AIRPORT_COUNTRIES[airportCode];
    if(!country) return;
    const current = arrivals.get(country.code);
    if(!current || String(leg.date || '').localeCompare(String(current.date || '')) < 0){
      arrivals.set(country.code, {country, date:leg.date || '', city:leg.to || ''});
    }
  });
  loadPlannedCountries().forEach(item=>{
    const code = String(item.countryCode || '').toUpperCase();
    const details = COUNTRY_DETAILS[code];
    if(!details || arrivals.has(code)) return;
    arrivals.set(code, {country:{code,...details}, date:'', city:item.city || ''});
  });
  container.innerHTML = '';
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
  Array.from(arrivals.values()).sort((a,b)=>{
    if(!a.date && b.date) return 1;
    if(a.date && !b.date) return -1;
    return String(a.date).localeCompare(String(b.date));
  }).forEach(arrival=>{
    const visited = Boolean(arrival.date && arrival.date < today);
    const card = document.createElement('article');
    card.className = `country-tracker-card ${visited ? 'visited' : 'upcoming'}`;
    const flag = document.createElement('div');
    flag.className = 'country-tracker-flag';
    flag.setAttribute('aria-hidden', 'true');
    flag.textContent = arrival.country.flag;
    const details = document.createElement('div');
    const title = document.createElement('h4');
    title.textContent = arrival.country.name;
    const status = document.createElement('p');
    status.textContent = `${visited ? 'Visited' : 'Upcoming'} · ${arrival.date ? formatCityPlanDate(arrival.date, '') : 'TBD'}${arrival.city ? ` · ${arrival.city}` : ''}`;
    details.append(title, status);
    card.append(flag, details);
    container.appendChild(card);
  });
  if(arrivals.size===0){
    container.innerHTML = '<div class="city-empty-state">Add an international destination to begin tracking countries.</div>';
  }
}

function renderPlannedCountriesList(){
  const list = document.getElementById('plannedCountriesList');
  if(!list) return;
  const items = loadPlannedCountries();
  list.innerHTML = '';
  items.forEach((item, index)=>{
    const details = COUNTRY_DETAILS[String(item.countryCode || '').toUpperCase()];
    if(!details) return;
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${details.flag} ${details.name}${item.city ? ` · ${item.city}` : ''} · TBD`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.addEventListener('click', ()=>{
      const next = loadPlannedCountries();
      next.splice(index, 1);
      savePlannedCountries(next);
    });
    row.append(label, remove);
    list.appendChild(row);
  });
  if(items.length===0){
    const empty = document.createElement('li');
    empty.textContent = 'No TBD countries added yet.';
    list.appendChild(empty);
  }
}

function airportDisplayName(result, fallbackCode){
  if(AIRPORT_CITY_NAMES[fallbackCode]) return AIRPORT_CITY_NAMES[fallbackCode];
  const address = result.address || {};
  return address.city || address.town || address.municipality ||
    address.county || result.name || `${fallbackCode} Airport`;
}

async function lookupAirport(codeField, cityField, coordsField){
  const codeInput = flightForm.elements[codeField];
  const code = String(codeInput.value || '').trim().toUpperCase();
  codeInput.value = code;
  if(!/^[A-Z]{3}$/.test(code)){
    airportLookupStatus.textContent = 'Enter a valid 3-letter IATA airport code.';
    codeInput.focus();
    return;
  }

  airportLookupStatus.textContent = `Looking up ${code}…`;
  try{
    const params = new URLSearchParams({
      q: `${code} airport`,
      format: 'jsonv2',
      addressdetails: '1',
      limit: '5'
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: {'Accept': 'application/json'}
    });
    if(!response.ok) throw new Error('Airport lookup request failed');
    const results = await response.json();
    const result = results.find(item=>{
      const text = `${item.name || ''} ${item.display_name || ''}`.toUpperCase();
      return text.includes(code) || item.type === 'aerodrome';
    }) || results[0];
    const lat = Number(result && result.lat);
    const lon = Number(result && result.lon);
    if(!result || !Number.isFinite(lat) || !Number.isFinite(lon)){
      throw new Error(`No airport found for ${code}`);
    }

    flightForm.elements[cityField].value = airportDisplayName(result, code);
    flightForm.elements[coordsField].value = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    airportLookupStatus.textContent = `Found ${result.display_name || code}.`;
  }catch(e){
    airportLookupStatus.textContent = `${e.message}. Check the code or enter the coordinates manually.`;
  }
}

document.getElementById('lookupFromAirport').addEventListener('click', ()=>{
  lookupAirport('fromAirportCode', 'from', 'fromCoords');
});
document.getElementById('lookupToAirport').addEventListener('click', ()=>{
  lookupAirport('toAirportCode', 'to', 'toCoords');
});

function renderFlightsList(){
  const flights = loadFlights();
  flightsList.innerHTML = '';
  flights.forEach((f,idx)=>{
    const li = document.createElement('li');
    const dateLabel = f.endDate ? (`[${f.date || 'TBD'} - ${f.endDate}] `) : (f.date ? (`[${f.date}] `) : '');
    const description = document.createElement('span');
    description.className = 'flight-list-description';
    description.textContent = `${dateLabel}${f.from} → ${f.to}  (${f.type || 'flight'})`;
    const actions = document.createElement('span');
    actions.className = 'flight-list-actions';
    const edit = document.createElement('button'); edit.textContent='Edit';
    edit.addEventListener('click',()=>{ populateFormForEdit(idx); });
    const duplicate = document.createElement('button'); duplicate.textContent='Duplicate';
    duplicate.addEventListener('click',()=>{
      const flights = loadFlights();
      const copy = JSON.parse(JSON.stringify(flights[idx]));
      flights.splice(idx + 1, 0, copy);
      saveFlights(flights);
      renderFlightsList();
      renderFlights();
    });
    const del = document.createElement('button'); del.textContent='Delete';
    del.addEventListener('click',()=>{ const flights = loadFlights(); flights.splice(idx,1); saveFlights(flights); renderFlightsList(); renderFlights(); });
    actions.appendChild(edit);
    actions.appendChild(duplicate);
    actions.appendChild(del);
    li.appendChild(description);
    li.appendChild(actions);
    flightsList.appendChild(li);
  });
}
renderFlightsList();
renderCityUpcoming();
renderCountryTracker();

function populateFormForEdit(idx){
  const flights = loadFlights();
  const f = flights[idx];
  flightForm.elements['from'].value = f.from;
  flightForm.elements['to'].value = f.to;
  flightForm.elements['fromAirportCode'].value = f.fromAirportCode || '';
  flightForm.elements['toAirportCode'].value = f.toAirportCode || '';
  flightForm.elements['type'].value = f.type || 'flight';
  flightForm.elements['date'].value = f.date || '';
  flightForm.elements['time'].value = f.time || '';
  flightForm.elements['endDate'].value = f.endDate || '';
  flightForm.elements['fromCoords'].value = f.fromCoords.join(',');
  flightForm.elements['toCoords'].value = f.toCoords.join(',');
  editingIndex = idx;
  submitBtn.textContent = 'Update';
  cancelBtn.style.display = 'inline-block';
}

cancelBtn.addEventListener('click', ()=>{
  editingIndex = null; flightForm.reset(); submitBtn.textContent='Add'; cancelBtn.style.display='none';
});

flightForm.addEventListener('submit', e=>{
  e.preventDefault();
  const fd = new FormData(flightForm);
  const from = fd.get('from').trim();
  const to = fd.get('to').trim();
  const fromAirportCode = String(fd.get('fromAirportCode') || '').trim().toUpperCase();
  const toAirportCode = String(fd.get('toAirportCode') || '').trim().toUpperCase();
  const type = fd.get('type') || 'flight';
  const date = fd.get('date') || '';
  const time = fd.get('time') || '';
  const endDate = fd.get('endDate') || '';
  const fromCoords = fd.get('fromCoords').split(',').map(s=>parseFloat(s.trim()));
  const toCoords = fd.get('toCoords').split(',').map(s=>parseFloat(s.trim()));
  if(fromCoords.length!==2||toCoords.length!==2||fromCoords.some(isNaN)||toCoords.some(isNaN)){ alert('Please enter valid coordinates.'); return; }
  const flights = loadFlights();
  const obj = {from,to,fromAirportCode,toAirportCode,type,date,time,endDate,fromCoords,toCoords};
  if(editingIndex!==null){ flights[editingIndex] = obj; editingIndex = null; submitBtn.textContent='Add'; cancelBtn.style.display='none'; }
  else { flights.push(obj); }
  saveFlights(flights);
  renderFlightsList();
  renderFlights();
  flightForm.reset();
});

// Download and upload travel paths as a repository-friendly JSON file.
const downloadFlightsBtn = document.getElementById('downloadFlightsBtn');
const uploadFlightsBtn = document.getElementById('uploadFlightsBtn');
const uploadFlightsInput = document.getElementById('uploadFlightsInput');

function isValidFlight(item){
  const validCoords = coords => Array.isArray(coords) && coords.length===2 && coords.every(Number.isFinite);
  return item && typeof item.from==='string' && typeof item.to==='string' &&
    validCoords(item.fromCoords) && validCoords(item.toCoords);
}

if(downloadFlightsBtn){
  downloadFlightsBtn.addEventListener('click', ()=>{
    const blob = new Blob([JSON.stringify(loadFlights(), null, 2) + '\n'], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'flights.json';
    link.click();
    URL.revokeObjectURL(url);
  });
}

if(uploadFlightsBtn && uploadFlightsInput){
  uploadFlightsBtn.addEventListener('click', ()=>uploadFlightsInput.click());
  uploadFlightsInput.addEventListener('change', async ()=>{
    const file = uploadFlightsInput.files && uploadFlightsInput.files[0];
    if(!file) return;
    try{
      const flights = JSON.parse(await file.text());
      if(!Array.isArray(flights) || !flights.every(isValidFlight)){
        throw new Error('The file must contain a valid array of travel paths.');
      }
      saveFlights(flights);
      renderFlightsList();
      renderFlights();
      alert(`Uploaded ${flights.length} travel path${flights.length===1 ? '' : 's'}.`);
    }catch(error){
      alert(`Upload failed: ${error.message}`);
    }finally{
      uploadFlightsInput.value = '';
    }
  });
}

const plannedCountryForm = document.getElementById('plannedCountryForm');
const plannedCountrySearch = document.getElementById('plannedCountrySearch');
const downloadCountriesBtn = document.getElementById('downloadCountriesBtn');
const uploadCountriesBtn = document.getElementById('uploadCountriesBtn');
const uploadCountriesInput = document.getElementById('uploadCountriesInput');

function isValidPlannedCountry(item){
  return item && COUNTRY_DETAILS[String(item.countryCode || '').toUpperCase()] &&
    (item.city===undefined || typeof item.city==='string');
}

if(plannedCountrySearch && plannedCountryForm){
  const countrySelect = plannedCountryForm.elements.countryCode;
  plannedCountrySearch.addEventListener('input', ()=>{
    const query = plannedCountrySearch.value.trim().toLowerCase();
    Array.from(countrySelect.options).forEach((option, index)=>{
      if(index===0){
        option.hidden = false;
        return;
      }
      option.hidden = Boolean(query && !option.textContent.toLowerCase().includes(query));
    });
    const matches = Array.from(countrySelect.options).filter((option, index)=>index>0 && !option.hidden);
    if(matches.length===1) countrySelect.value = matches[0].value;
    else if(query) countrySelect.value = '';
  });
}

if(plannedCountryForm){
  plannedCountryForm.addEventListener('submit', event=>{
    event.preventDefault();
    const data = new FormData(plannedCountryForm);
    const countryCode = String(data.get('countryCode') || '').toUpperCase();
    const city = String(data.get('city') || '').trim();
    if(!COUNTRY_DETAILS[countryCode]) return;
    const items = loadPlannedCountries();
    const existing = items.find(item=>String(item.countryCode || '').toUpperCase()===countryCode);
    if(existing){
      existing.city = city || existing.city || '';
    }else{
      items.push({countryCode, city});
    }
    savePlannedCountries(items);
    plannedCountryForm.reset();
    Array.from(plannedCountryForm.elements.countryCode.options).forEach(option=>{ option.hidden = false; });
  });
}

if(downloadCountriesBtn){
  downloadCountriesBtn.addEventListener('click', ()=>{
    const blob = new Blob([JSON.stringify(loadPlannedCountries(), null, 2) + '\n'], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'countries.json';
    link.click();
    URL.revokeObjectURL(url);
  });
}

if(uploadCountriesBtn && uploadCountriesInput){
  uploadCountriesBtn.addEventListener('click', ()=>uploadCountriesInput.click());
  uploadCountriesInput.addEventListener('change', async ()=>{
    const file = uploadCountriesInput.files && uploadCountriesInput.files[0];
    if(!file) return;
    try{
      const items = JSON.parse(await file.text());
      if(!Array.isArray(items) || !items.every(isValidPlannedCountry)){
        throw new Error('The file must contain a valid list of planned countries.');
      }
      const normalized = items.map(item=>({
        countryCode:String(item.countryCode).toUpperCase(),
        city:String(item.city || '').trim()
      }));
      savePlannedCountries(normalized);
      alert(`Uploaded ${normalized.length} planned countr${normalized.length===1 ? 'y' : 'ies'}.`);
    }catch(error){
      alert(`Upload failed: ${error.message}`);
    }finally{
      uploadCountriesInput.value = '';
    }
  });
}

renderPlannedCountriesList();

// Postcards
const postcardForm = document.getElementById('postcardForm');
const postcardImagesInput = document.getElementById('postcardImages');
const imagePreview = document.getElementById('imagePreview');
const postcardsList = document.getElementById('postcardsList');
const postcardsEditorList = document.getElementById('postcardsEditorList');
const postcardCancelBtn = document.getElementById('postcardCancel');
const postcardCoverSelect = document.getElementById('postcardCoverSelect');
const postcardModal = document.getElementById('postcardModal');
const postcardModalClose = document.getElementById('postcardModalClose');
const postcardModalCover = document.getElementById('postcardModalCover');
const postcardModalTitle = document.getElementById('postcardModalTitle');
const postcardModalDates = document.getElementById('postcardModalDates');
const postcardModalText = document.getElementById('postcardModalText');
const postcardModalImages = document.getElementById('postcardModalImages');

const POSTCARDS_KEY = 'postcards';
const MAX_EXTRA_IMAGES = 4;

function loadPostcards(){
  const raw = localStorage.getItem(POSTCARDS_KEY);
  if(!raw) return [];
  try{
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  }catch(e){
    return [];
  }
}

function savePostcards(items){
  localStorage.setItem(POSTCARDS_KEY, JSON.stringify(items || []));
}

function formatPostcardDateRange(startDate, endDate){
  if(!startDate && !endDate) return 'Dates not set';
  if(startDate && !endDate) return formatDateLabel(startDate);
  if(!startDate && endDate) return formatDateLabel(endDate);
  return formatRangeLabel(startDate, endDate);
}

function escapeHtml(str){
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderPostcardsList(){
  if(!postcardsList) return;
  const cards = loadPostcards();
  postcardsList.innerHTML = '';
  if(cards.length===0){
    const empty = document.createElement('div');
    empty.className = 'postcards-list-empty';
    empty.textContent = 'No postcards yet.';
    postcardsList.appendChild(empty);
    return;
  }

  cards.forEach(card=>{
    const el = document.createElement('article');
    el.className = 'postcard';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    const title = escapeHtml(card.city || 'Unknown City');
    const cover = escapeHtml(card.coverImage || '');
    el.innerHTML = `
      <img src="${cover}" alt="${title} postcard cover">
    `;
    const open = ()=>openPostcardModal(card);
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e)=>{
      if(e.key==='Enter' || e.key===' '){ e.preventDefault(); open(); }
    });
    postcardsList.appendChild(el);
  });
}

function renderPostcardsEditorList(){
  if(!postcardsEditorList) return;
  const cards = loadPostcards();
  postcardsEditorList.innerHTML = '';
  if(cards.length===0){
    const li = document.createElement('li');
    li.textContent = 'No saved postcards yet.';
    postcardsEditorList.appendChild(li);
    return;
  }

  cards.forEach((card, idx)=>{
    const li = document.createElement('li');
    li.textContent = `${card.city || 'Unknown City'} — ${formatPostcardDateRange(card.startDate, card.endDate)}`;
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'Delete';
    del.addEventListener('click', ()=>{
      const next = loadPostcards();
      next.splice(idx, 1);
      savePostcards(next);
      renderPostcardsEditorList();
      renderPostcardsList();
    });
    li.appendChild(del);
    postcardsEditorList.appendChild(li);
  });
}

function openPostcardModal(card){
  if(!postcardModal) return;
  postcardModalCover.src = card.coverImage || '';
  postcardModalCover.alt = `${card.city || 'Postcard'} cover`;
  postcardModalTitle.textContent = (card.city || 'Unknown City').toUpperCase();
  postcardModalDates.textContent = formatPostcardDateRange(card.startDate, card.endDate);
  postcardModalText.textContent = card.text || '';
  postcardModalImages.innerHTML = '';
  (card.images || []).forEach((src, i)=>{
    const img = document.createElement('img');
    img.src = src;
    img.alt = `${card.city || 'Postcard'} detail image ${i+1}`;
    postcardModalImages.appendChild(img);
  });
  postcardModal.style.display = 'flex';
}

function closePostcardModal(){
  if(!postcardModal) return;
  postcardModal.style.display = 'none';
}

async function fileToDataUrl(file){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve(String(reader.result || ''));
    reader.onerror = ()=>reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

async function readImagesAsDataUrls(fileList){
  const files = Array.from(fileList || []);
  const items = [];
  for(const f of files){
    const data = await fileToDataUrl(f);
    items.push(data);
  }
  return items;
}

async function loadPostcardCovers(){
  if(!postcardCoverSelect) return;
  const fallback = [
    'athenspostcard.jpg',
    'barcelonapostcard.jpg',
    'lisbonpostcard.jpg',
    'madridpostcard.jpg',
    'mykonospostcard.jpg'
  ];

  let covers = fallback;
  try{
    const res = await fetch('assets/postcards/manifest.json');
    if(res.ok){
      const parsed = await res.json();
      if(Array.isArray(parsed) && parsed.length>0) covers = parsed;
    }
  }catch(e){
    // Keep fallback list when manifest is unavailable.
  }

  postcardCoverSelect.innerHTML = '<option value="">Select cover image</option>';
  covers.forEach(name=>{
    const opt = document.createElement('option');
    opt.value = `assets/postcards/${name}`;
    opt.textContent = name;
    postcardCoverSelect.appendChild(opt);
  });
}

if(postcardImagesInput){
  postcardImagesInput.addEventListener('change', ()=>{
    const files = Array.from(postcardImagesInput.files || []);
    if(files.length > MAX_EXTRA_IMAGES){
      alert(`Please select up to ${MAX_EXTRA_IMAGES} additional images.`);
      postcardImagesInput.value = '';
      imagePreview.innerHTML = '';
      return;
    }
    imagePreview.innerHTML = '';
    files.forEach(file=>{
      const url = URL.createObjectURL(file);
      const img = document.createElement('img');
      img.src = url;
      img.alt = file.name;
      imagePreview.appendChild(img);
    });
  });
}

if(postcardCancelBtn){
  postcardCancelBtn.addEventListener('click', ()=>{
    postcardForm.reset();
    imagePreview.innerHTML = '';
  });
}

if(postcardForm){
  postcardForm.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const fd = new FormData(postcardForm);
    const city = String(fd.get('city') || '').trim();
    const startDate = String(fd.get('startDate') || '').trim();
    const endDate = String(fd.get('endDate') || '').trim();
    const text = String(fd.get('text') || '').trim();
    const coverImage = String(fd.get('coverImage') || '').trim();
    const files = Array.from(postcardImagesInput.files || []);

    if(!city){ alert('City is required.'); return; }
    if(!coverImage){ alert('Please select a cover image from assets/postcards.'); return; }
    if(files.length > MAX_EXTRA_IMAGES){ alert(`Please select up to ${MAX_EXTRA_IMAGES} additional images.`); return; }
    if(startDate && endDate && new Date(endDate) < new Date(startDate)){ alert('End date must be on or after start date.'); return; }

    const extraImages = await readImagesAsDataUrls(files);
    const card = {
      id: `pc_${Date.now()}`,
      city,
      startDate,
      endDate,
      text,
      coverImage,
      images: extraImages,
      createdAt: new Date().toISOString()
    };

    const all = loadPostcards();
    all.unshift(card);
    savePostcards(all);
    postcardForm.reset();
    imagePreview.innerHTML = '';
    renderPostcardsEditorList();
    renderPostcardsList();
    alert('Postcard saved.');
  });
}

if(postcardModalClose){
  postcardModalClose.addEventListener('click', closePostcardModal);
}
if(postcardModal){
  postcardModal.addEventListener('click', (e)=>{
    if(e.target === postcardModal) closePostcardModal();
  });
}
document.addEventListener('keydown', (e)=>{
  if(e.key==='Escape' && postcardModal && postcardModal.style.display==='flex') closePostcardModal();
});

loadPostcardCovers().then(()=>{});
renderPostcardsEditorList();
renderPostcardsList();

const copyMailingAddressButton = document.getElementById('copyMailingAddress');
if(copyMailingAddressButton){
  copyMailingAddressButton.addEventListener('click', async ()=>{
    const address = [
      'Lily Oswald',
      'CIEE Barcelona',
      'Carrer de la Diputació 279, Entresuelo 2',
      '08007 Barcelona, Spain'
    ].join('\n');
    const status = document.getElementById('copyMailingStatus');
    try{
      if(navigator.clipboard && window.isSecureContext){
        await navigator.clipboard.writeText(address);
      }else{
        const helper = document.createElement('textarea');
        helper.value = address;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        helper.remove();
      }
      status.textContent = 'Address copied!';
    }catch(error){
      status.textContent = 'Select the address to copy it.';
    }
  });
}

// Load repository travel data, then open Home unless a public page was linked directly.
Promise.allSettled([
  loadFlightsFromRepository(),
  loadPlannedCountriesFromRepository()
])
  .then(results=>{
    results.forEach(result=>{
      if(result.status==='rejected') console.warn(result.reason && result.reason.message);
    });
    renderFlightsList();
    renderPlannedCountriesList();
    renderCountryTracker();
  })
  .finally(()=>{
    const requestedTab = location.hash.replace('#', '');
    const publicTabs = ['home', 'map', 'barcelona', 'athens', 'more'];
    activateTab(publicTabs.includes(requestedTab) ? requestedTab : 'home');
  });
