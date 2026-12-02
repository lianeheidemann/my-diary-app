/* Screen #home */
pages.home={title:'home.title',sub:'home.sub',body:async()=>{const recent=(await store.listEntries()).slice(0,3);const name=await store.getSetting('name','');return `<section class="welcome panel"><div><p class="eyebrow">${welcomeDate(today())}</p><h2>${name?tf('home.greeting',{name:esc(name)}):t('home.greetingAnon')}</h2><p>${t('home.prompt')}</p></div></section><a class="new-banner" href="#new"><span class="new-banner-feather" aria-hidden="true">${I('feather')}</span>${I('plus')}<strong>${t('home.new')}</strong></a><section><div class="section-head"><h2>${t('home.recent')}</h2><a class="text-link" href="#notes">${t('home.seeAll')}&nbsp; →</a></div>${entryList(recent)}</section>`},
  actions:()=>headerButtons.lang()+headerButtons.theme()+headerButtons.settings(),
};
