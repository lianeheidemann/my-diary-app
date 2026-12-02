/* Dates: the device's current date, conversions and formats in the current language (LANG / t("locale")). */
const D=(y,m,d)=>new Date(y,m-1,d);                       // D(2026,12,1) = December 1, 2026
/** Today, at local midnight (computed on every call: the app may stay open from one day to the next). */
function today(){const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())}
/** Date → 'YYYY-MM-DD' (format saved in the store). */
const isoDate=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/** 'YYYY-MM-DD' → local Date. */
function fromIso(s){const [y,m,d]=s.split('-').map(Number);return D(y,m,d)}
const sameDay=(a,b)=>isoDate(a)===isoDate(b);
const daysInMonth=d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
const firstOfMonth=d=>new Date(d.getFullYear(),d.getMonth(),1);
const addMonths=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,1);
/** Column (0 = Monday … 6 = Sunday) where the 1st of the month falls. */
const mondayOffset=d=>(firstOfMonth(d).getDay()+6)%7;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const nodot=s=>s.replace('.','');
function fmt(d,o){return new Intl.DateTimeFormat(t('locale'),o).format(d)}
/** Numbers in the current language (e.g. percentages: fmtNum(1.2, {style:'percent'}) → "120%"). */
function fmtNum(n,o){return new Intl.NumberFormat(t('locale'),o).format(n)}
const dayNum=d=>fmt(d,{day:'2-digit'});
const yearNum=d=>fmt(d,{year:'numeric'});
const monShort=d=>nodot(fmt(d,{month:'short'}));
const wdShort=d=>cap(nodot(fmt(d,{weekday:'short'})));
const dateMed=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'short',year:'numeric'}):fmt(d,{month:'short',day:'numeric',year:'numeric'});
const dateLong=d=>LANG==='pt'?fmt(d,{day:'2-digit',month:'long',year:'numeric'}):fmt(d,{month:'long',day:'numeric',year:'numeric'});
/** Weekday abbreviations, Monday to Sunday, in the current language. */
const weekdayHeads=()=>Array.from({length:7},(_,i)=>wdShort(D(2024,1,1+i)));  // Jan 1, 2024 was a Monday
const monthTitle=d=>cap(fmt(d,{month:'long',year:'numeric'}));
const welcomeDate=d=>cap(LANG==='pt'?fmt(d,{weekday:'long',day:'2-digit',month:'long'}):fmt(d,{weekday:'long',month:'long',day:'numeric'}));
