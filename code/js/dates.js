/* Datas: data de hoje do aparelho, conversões e formatos no idioma atual (LANG / t("locale")). */
const D=(y,m,d)=>new Date(y,m-1,d);                       // D(2026,12,1) = 1º de dezembro de 2026
/** Hoje, à meia-noite local (calculado a cada chamada: o app pode ficar aberto de um dia para o outro). */
function today(){const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())}
/** Date → 'AAAA-MM-DD' (formato salvo no store). */
const isoDate=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/** 'AAAA-MM-DD' → Date local. */
function fromIso(s){const [y,m,d]=s.split('-').map(Number);return D(y,m,d)}
const sameDay=(a,b)=>isoDate(a)===isoDate(b);
const daysInMonth=d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
const firstOfMonth=d=>new Date(d.getFullYear(),d.getMonth(),1);
const addMonths=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,1);
/** Coluna (0 = segunda … 6 = domingo) em que cai o dia 1º do mês. */
const mondayOffset=d=>(firstOfMonth(d).getDay()+6)%7;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nodot=s=>s.replace('.','');
function fmt(d,o){return new Intl.DateTimeFormat(t('locale'),o).format(d)}
const dayNum=d=>fmt(d,{day:'2-digit'});
const yearNum=d=>fmt(d,{year:'numeric'});
const monShort=d=>nodot(fmt(d,{month:'short'}));
const wdShort=d=>cap(nodot(fmt(d,{weekday:'short'})));
const dateMed=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'short',year:'numeric'}):fmt(d,{month:'short',day:'numeric',year:'numeric'});
const dateLong=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'long',year:'numeric'}):fmt(d,{month:'long',day:'numeric',year:'numeric'});
/** Abreviações dos dias da semana, de segunda a domingo, no idioma atual. */
const weekdayHeads=()=>Array.from({length:7},(_,i)=>wdShort(D(2024,1,1+i)));  // 1/1/2024 foi segunda
const monthTitle=d=>cap(fmt(d,{month:'long',year:'numeric'}));
const welcomeDate=d=>cap(LANG==='pt'?fmt(d,{weekday:'long',day:'2-digit',month:'long'}):fmt(d,{weekday:'long',month:'long',day:'numeric'}));
