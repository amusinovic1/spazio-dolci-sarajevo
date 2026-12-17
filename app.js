'use strict';

const catalog = [
  {id:'cvjetna', name:'Cvjetni motiv', type:'celebration', source:'torte-po-narudzbi-3.jpg'},
  {id:'svecana', name:'Svečana torta na sprat', type:'celebration', source:'torte-po-narudzbi-9.jpg'},
  {id:'cokoladna', name:'Čokoladna dekoracija', type:'birthday', source:'torte-po-narudzbi-10.jpg'},
  {id:'zelena', name:'Zelena torta s detaljima', type:'birthday', source:'torte-po-narudzbi-5.jpg'},
  {id:'medo', name:'Torta s medvjedićem', type:'children', source:'torte-po-narudzbi-14.jpg'},
  {id:'zuta', name:'Žuta tematska torta', type:'children', source:'djecije-torte-2.jpg'},
];
const types = {celebration:'Svečana torta',birthday:'Rođendanska torta',children:'Dječija torta'};
const methodLabels = {caffe:'Lično preuzimanje, Spazio Caffe · Radićeva 11',gourmet:'Lično preuzimanje, Spazio Gourmet · Maglajska 1',delivery:'Upit za dostavu'};
const photoRoot = 'https://dolci.spazio.ba/wp-content/uploads/2024/07/';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const form = $('#cake-form');
const preview = $('#preview');
const lightbox = $('#lightbox');
const date = form.elements.namedItem('date');
let selected;
let opened;

function localDatePlusSeven() {
  const fields = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Sarajevo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const field = name => fields.find(item=>item.type===name).value;
  const earliest = new Date(Date.UTC(Number(field('year')),Number(field('month'))-1,Number(field('day'))+7));
  return earliest.toISOString().slice(0,10);
}

function dayDisplay(value) {
  const [year,month,day] = value.split('-');
  return `${day}.${month}.${year}.`;
}

function updateMinDate() {
  date.min = localDatePlusSeven();
  $('#date-note').textContent = `Najraniji datum za upit je ${dayDisplay(date.min)} Dostupnost potvrđuje radionica.`;
}

function setMenu(open) {
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
  $('#menu').setAttribute('aria-label',open?'Zatvori meni':'Otvori meni');
}
$('#menu').addEventListener('click',()=>setMenu(!$('#nav').classList.contains('open')));
$('#nav').addEventListener('click',event=>{if(event.target.closest('a'))setMenu(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape')setMenu(false);});

function showForm() {
  form.hidden=false;
  preview.hidden=true;
  $('#copy-status').textContent='';
}

function selectCake(cake) {
  selected=cake;
  $('#reference').hidden=false;
  $('#reference-image').src=`assets/${cake.id}.webp`;
  $('#reference-image').alt=cake.name;
  $('#reference-name').textContent=cake.name;
  if(cake.type==='children') form.elements.namedItem('occasion').value='Dječiji rođendan';
  showForm();
  $('#upit').scrollIntoView();
  date.focus({preventScroll:true});
}

for(const cake of catalog) {
  const card=document.createElement('article');
  card.className='cake';
  card.dataset.category=cake.type;
  card.innerHTML=`<button type="button" class="cake-photo" aria-label="Uvećaj: ${cake.name}"><img src="assets/${cake.id}.webp" alt="${cake.name}" loading="lazy"></button><div class="cake-info"><h3>${cake.name}</h3><small>${types[cake.type]}</small><button type="button" aria-label="Dodaj u upit: ${cake.name}">Izaberi primjer</button></div>`;
  card.querySelector('.cake-photo').addEventListener('click',()=>{
    opened=cake;
    $('#large-photo').src=`assets/${cake.id}.webp`;
    $('#large-photo').alt=cake.name;
    $('#lightbox-title').textContent=cake.name;
    lightbox.showModal();
  });
  card.querySelector('.cake-info button').addEventListener('click',()=>selectCake(cake));
  $('#cakes').append(card);
}

$('#close-photo').addEventListener('click',()=>lightbox.close());
$('#pick-photo').addEventListener('click',()=>{ lightbox.close();selectCake(opened); });
$('#remove-reference').addEventListener('click',()=>{
  selected=undefined;
  $('#reference').hidden=true;
  $('#reference-image').removeAttribute('src');
  if(!preview.hidden) writeDraft();
  (preview.hidden?date:$('#preview-title')).focus({preventScroll:true});
});

$$('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  $$('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  $$('.cake').forEach(card=>{card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter;});
}));

const handover=form.elements.namedItem('handover');
const area=form.elements.namedItem('area');
handover.addEventListener('change',()=>{
  const delivery=handover.value==='delivery';
  $('#area-field').hidden=!delivery;
  area.disabled=!delivery;
});

function writeDraft() {
  const data=new FormData(form);
  const value=name=>String(data.get(name)??'').trim();
  const details=[
    `Prilika: ${value('occasion')}`,
    `Željeni datum: ${dayDisplay(value('date'))}`,
    `Broj porcija: ${value('servings')}`,
    selected&&`Odabrani primjer: ${selected.name}\n${photoRoot}${selected.source}`,
    value('flavor')&&`Željeni okus: ${value('flavor')}`,
    `Preuzimanje ili dostava: ${methodLabels[value('handover')]??'Po dogovoru'}`,
    value('area')&&`Naselje: ${value('area')}`,
    value('note')&&`Natpis, boje ili tema: ${value('note')}`,
    value('ingredients')&&`Pitanje o sastojcima: ${value('ingredients')}`,
  ].filter(Boolean);
  const message=`Pozdrav! Želim ponudu za tortu po narudžbi.\n\n${details.join('\n')}\n\nMolim vas da potvrdite dostupnost, cijenu i način isporuke. Hvala!`;
  $('#message').textContent=message;
  $('#email').href=`mailto:spaziodolci@complex.ba?subject=${encodeURIComponent('Upit za tortu po narudžbi')}&body=${encodeURIComponent(message.replace(/\n/g,'\r\n'))}`;
}

form.addEventListener('submit',event=>{
  event.preventDefault();
  updateMinDate();
  if(!form.reportValidity()) return;
  writeDraft();
  form.hidden=true;
  preview.hidden=false;
  $('#preview-title').focus();
});
$('#edit').addEventListener('click',()=>{showForm();date.focus();});
$('#copy').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText($('#message').textContent);
    $('#copy-status').textContent='Upit je kopiran.';
  } catch {
    const range=document.createRange();
    range.selectNodeContents($('#message'));
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $('#copy-status').textContent='Tekst je označen za ručno kopiranje.';
  }
});
updateMinDate();
