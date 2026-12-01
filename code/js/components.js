/* Registro de telas (cada js/pages/<tela>.js adiciona a sua) e componentes compartilhados. */
const pages={};

/* ---- Dados de exemplo ---- */
const DEMO=[{d:D(2026,12,1),k:'demo.e1'},{d:D(2026,11,30),k:'demo.e2'},{d:D(2026,11,28),k:'demo.e3',fav:true},{d:D(2026,11,24),k:'demo.e4'},{d:D(2026,11,19),k:'demo.e5',fav:true}];
function entry(e){return '<a class="entry" href="#diario"><div class="date-box">'+dayNum(e.d)+'<small>'+monShort(e.d)+'</small></div><div class="entry-info"><strong>'+t(e.k)+'</strong><span>'+wdShort(e.d)+' · '+yearNum(e.d)+'</span></div><button class="star" type="button" aria-label="'+t('action.favorite')+'" aria-pressed="false">☆</button></a>'}
const entries=list=>'<div class="entries">'+list.map(entry).join('')+'</div>';
