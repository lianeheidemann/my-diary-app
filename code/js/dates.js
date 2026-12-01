/* Datas formatadas no idioma atual (LANG / t("locale")). */
const D=(y,m,d)=>new Date(y,m-1,d);
const TODAY=D(2026,12,1);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nodot=s=>s.replace('.','');
function fmt(d,o){return new Intl.DateTimeFormat(t('locale'),o).format(d)}
const dayNum=d=>fmt(d,{day:'2-digit'});
const monShort=d=>nodot(fmt(d,{month:'short'}));
const wdShort=d=>cap(nodot(fmt(d,{weekday:'short'})));
const dateMed=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'short',year:'numeric'}):fmt(d,{month:'short',day:'numeric',year:'numeric'});
const dateLong=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'long',year:'numeric'}):fmt(d,{month:'long',day:'numeric',year:'numeric'});
const welcomeDate=d=>cap(LANG==='pt'?fmt(d,{weekday:'long',day:'2-digit',month:'long'}):fmt(d,{weekday:'long',month:'long',day:'numeric'}));
