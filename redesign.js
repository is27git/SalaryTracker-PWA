// One installation per document, including all independent legacy closures.
window.salaryModules ??= Object.create(null);
if (!window.salaryModules.redesign && !window.salaryModules.failed) {
  window.salaryModules.redesign = 'loading';
  try {
(() => {
  if (window.salaryRedesign || !window.salaryArchive?.readView || !el('salaryModes') || !el('shiftCalendar')) return;

  window.stAsk=(message,title='Подтвердите действие',action='Продолжить')=>new Promise(resolve=>{
    if(el('stAsk'))return resolve(false);
    const d=document.createElement('dialog');
    d.id='stAsk';
    message=message.replace(/(\d{4})-(\d{2})-(\d{2})/g,'$3.$2.$1');
    if(action==='Продолжить'){
      const verb=message.split(' ')[0];
      if(['Удалить','Заменить','Восстановить','Подтвердить','Сбросить'].includes(verb)){
        action=verb;title=verb+' данные?';
        if(verb==='Удалить'){title='Удалить запись?';message+=' Изменятся журнал и связанные итоги.';}
      }
    }
    d.classList.toggle('destructive',['Удалить','Заменить','Сбросить'].includes(action));
    d.setAttribute('aria-labelledby','stAskTitle');
    d.innerHTML='<form method="dialog"><h3 id="stAskTitle"></h3><p></p><div class="actions"><button value="cancel" autofocus>Отмена</button><button value="yes" class="primary"></button></div></form>';
    d.querySelector('h3').textContent=title;
    d.querySelector('p').textContent=message;
    d.querySelector('.primary').textContent=action;
    d.onclose=()=>{d.remove();resolve(d.returnValue==='yes');};
    document.body.append(d);
    d.showModal();
  });
  window.stToast=message=>{
    el('stToast')?.remove();
    const t=document.createElement('div');
    t.id='stToast';t.role='status';t.textContent=message;
    document.body.append(t);setTimeout(()=>t.remove(),3000);
  };
  const iconPaths = {
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-6h6v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>',
    journal: '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m3-10h6m-6 5h6m-6 5h4"/>',
    calculator: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 7h8m-8 4h.1m3.9 0h.1m3.9 0h.1M8 15h.1m3.9 0h.1m3.9 0h.1M8 18h.1m3.9 0h.1m3.9 0h.1"/>',
    gear: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.09a2 2 0 0 1 1 1.74v.5a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></g>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M4 7V5l13-3v4m4 5h-6v5h6"/>',
    earn:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-9 2v6m-3-3h6"/>',
    used:'<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>',
    extra:'<path d="M12 21a9 9 0 1 1 9-9M12 6v6l3 2m4 1v7m-3.5-3.5h7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    moon: '<path d="M20.7 15A9 9 0 0 1 9 3.3 9 9 0 1 0 20.7 15Z"/>',
    bank: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M9 5V3h6v2m-3 5v6m-3-3h6"/>',
    leave: '<circle cx="12" cy="12" r="8"/><path d="M9 12h6"/>',
    vacation: '<path d="M3 13a9 9 0 0 1 18 0H3Zm9 0v6a2 2 0 0 0 4 0M12 3v1"/>',
    meal: '<path d="M4 3v5a3 3 0 0 0 6 0V3m-3 0v18m10 0V3c-3 2-4 5-4 9h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    arrow: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    compare: '<path d="M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4"/>',
    trend: '<path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>',
    document: '<path d="M6 3h8l4 4v14H6zM14 3v5h4m-9 4h6m-6 4h6"/>',
    edit: '<path d="m14 6 4 4M4 16l-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4Z"/>',
    trash: '<path d="M4 7h16m-10-3h4l1 3M7 7l1 13h8l1-13m-7 3v6m4-6v6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    diamond: '<path d="m12 3 9 9-9 9-9-9z"/>',
    star: '<path d="m12 3 2.7 5.5 6 .9-4.4 4.2 1.1 6-5.4-2.8-5.4 2.8 1.1-6L3.3 9.4l6-.9z"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + iconPaths[name] + '</svg>';
  const modeNames = {actual: 'Факт', plan: 'План', payroll: 'Расчётка'};
  const routes = ['home','schedule','journal','payroll','settings','hours-settings','salary-settings','tools','meals','bank','forecast'];
  const tabs = ['earnings','hours','comparison','official'];
  const roots = new Set(['home','schedule','journal','payroll']);
  const hourFormat = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const hoursText = value => value == null ? '—' : hourFormat.format(value) + ' ч';
  const resultFields = {
    payNow: 'К выплате', advance: 'Аванс', gross: 'Начислено', vacationPayNet: 'Отпускные'
  };
  const moneyRows = [
    ['basePay', 'Оплата по тарифу'], ['timePremium', 'Премия повременщикам'], ['districtPay', 'Районный коэффициент'],
    ['weekendPay', 'Оплата выходных'], ['holidayBonus', 'Праздничные'], ['overtimeBase', 'Сверхурочные · основная оплата'],
    ['overtimeExtra', 'Доплата за сверхурочные'], ['overtimeStim', 'Стимулирующая выплата'], ['nightPay', 'Ночная доплата'],
    ['btkPay', 'БТК'], ['shopPremium', 'Общецеховая премия'], ['mealSubsidy', 'Дотация на питание'], ['otherIncome', 'Прочие начисления'],
    ['gross', 'Начислено'], ['tax', 'НДФЛ'], ['mealDeduction', 'Удержание за питание'], ['advance', 'Аванс'],
    ['otherDeduction', 'Прочие удержания'], ['vacationPayNet', 'Отпускные'], ['payNow', 'К выплате'], ['totalInHand', 'Всего на руки']
  ];
  const workHours = [
    ['baseHours', 'Обычные тарифные часы'], ['weekendHours', 'Выходные'], ['totalHours', 'Тарифные часы с выходными'],
    ['overtimeHours', 'Сверхурочные'], ['nightHours', 'Ночные'], ['paidTotal', 'Всего оплачиваемых часов']
  ];

  const wrap = document.querySelector('.wrap');
  const legacyMain = wrap.querySelector('main');
  const oldHeader = wrap.querySelector('header');
  const oldCalendar = el('shiftCalendar');
  const legacyForm = legacyMain.querySelector('.entry-form');
  const legacyStats = legacyMain.querySelector('.ledger-stats');
  const legacyLedger = el('ledgerBody');
  const legacyTable = legacyLedger.closest('.table-wrap');
  const legacyForecast = el('extraHours').closest('.weekend');
  const legacyHero = el('totalInHand').closest('.hero');
  const oldMode = el('salaryModes');

  const frame = document.createElement('div');
  frame.id = 'stFrame';
  oldHeader.before(frame);
  frame.innerHTML = `
    <header class="st-header">
      <div class="st-brand"><h1>SalaryTracker</h1><button id="stSettingsButton" class="st-icon-button" type="button" aria-label="Настройки" data-route="settings">${icon('gear')}</button></div>
      <div class="st-context"><div id="stModes"></div><label id="stMonthLabel" class="st-month">${icon('calendar')}<span id="stMonthValue" aria-hidden="true"></span></label></div>
    </header>
    <main id="stScreens" class="st-screens">
      <section data-screen="home" aria-labelledby="stHomeTitle">
        <h2 id="stHomeTitle" class="st-sr">Главная</h2>
        <section id="stPendingWork" class="st-card" hidden></section>
        <div id="stHomeSalary" class="st-card st-salary">
          <div id="stHomeSource" class="st-source"></div>
          <span>Всего на руки</span>
          <strong id="stHomeTotal" class="st-total">—</strong>
          <small id="stHomeTotalStatus"></small>
          <div id="stHomeAll" class="st-salary-metrics"></div>
        </div>
        <div id="stHomeMetrics" class="st-metrics">
          <button class="st-card st-stat" data-route="payroll" data-tab="hours" type="button">${icon('clock')}<span>Рабочие часы</span><b id="stHomeHours">—</b></button>
          <button class="st-card st-stat" data-route="payroll" data-tab="hours" type="button">${icon('calendar')}<span>Выходные часы</span><b id="stHomeWeekend">—</b></button>
          <button class="st-card st-stat" data-route="bank" type="button">${icon('bank')}<span>Банк отгулов</span><b id="stHomeBank">—</b></button>
          <button class="st-card st-stat" data-route="payroll" data-tab="hours" type="button">${icon('clock')}<span>Сверхурочные часы</span><b id="stHomeOvertime">—</b></button>
        </div>
        <div class="st-actions-list">
          <button id="stHomeEntry" type="button" class="st-button st-primary" data-action="new-entry">${icon('plus')} Добавить запись</button>
          <button type="button" class="st-link" data-action="edit-official">${icon('document')}<span>Открыть расчётку</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="payroll" data-tab="comparison">${icon('compare')}<span>Сверить начисления</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="forecast">${icon('trend')}<span>Стоимость обычной смены</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="payroll" data-tab="earnings">${icon('calculator')}<span>Начисления</span>${icon('arrow')}</button>
          <button type="button" class="st-link" id="manualShortcut" data-route="hours-settings">${icon('gear')}<span>Ручные корректировки</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="payroll" data-tab="hours">${icon('clock')}<span>Часы</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="meals">${icon('meal')}<span>Обеды</span>${icon('arrow')}</button>
        </div>
      </section>
      <section data-screen="schedule" aria-labelledby="stScheduleTitle" hidden>
        <div class="st-screen-title"><h2 id="stScheduleTitle">Табель учёта времени</h2><button type="button" class="st-outline" data-route="hours-settings">Настройки часов</button></div>
        <div id="stScheduleMount"></div>
        <section id="officialTime" hidden><div id="officialHoursList"></div><button data-action="edit-official">Редактировать часы</button>
        <details id="factCalendar"><summary>Справочный график Факта</summary><div id="stReferenceSchedule" class="st-card"></div></details></section>
        <div id="stCalendarLegend" class="st-legend"></div>
      </section>
      <section data-screen="journal" aria-labelledby="stJournalTitle" hidden>
        <div class="st-screen-title"><h2 id="stJournalTitle">Журнал</h2><button type="button" class="st-button st-primary" data-action="new-entry" id="stJournalEntry">${icon('plus')} Запись</button></div>
        <div id="stJournalMount"></div><div id="stReferenceJournal" hidden></div>
      </section>
      <section data-screen="payroll" aria-labelledby="stPayrollTitle" hidden>
        <div class="st-screen-title"><h2 id="stPayrollTitle">Расчёт</h2><button id="stEditOfficial" type="button" class="st-outline" data-action="edit-official">Заполнить расчётку</button></div>
        <div class="st-subnav" aria-label="Раздел расчёта">
          <button type="button" data-tab="earnings">Начисления</button><button type="button" data-tab="hours">Часы</button><button type="button" data-tab="comparison">Сверка</button>
        </div>
        <div data-calculation="earnings" id="stEarnings"></div>
        <div data-calculation="hours" id="stHours" hidden></div>
        <div data-calculation="comparison" id="stComparison" class="st-card st-pad" hidden></div>
        <div data-calculation="official" id="stOfficialEditor" hidden></div>
      </section>
      <section data-screen="settings" aria-labelledby="stSettingsTitle" hidden>
        <div class="st-screen-title"><h2 id="stSettingsTitle">Настройки</h2></div>
        <div class="st-actions-list">
          <button type="button" class="st-link" data-route="salary-settings">${icon('calculator')}<span>Параметры зарплаты</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="hours-settings">${icon('clock')}<span>Рабочее время</span>${icon('arrow')}</button>
          <button type="button" class="st-link" data-route="meals">${icon('meal')}<span>Питание</span>${icon('arrow')}</button>
          <button class="st-link" id="openArchive">${icon("gear")}<span>Архив месяцев</span>${icon("arrow")}</button><button class="st-link" id="openBackups">${icon("gear")}<span>Резервные копии</span>${icon("arrow")}</button><button type="button" class="st-link" data-route="tools">${icon('bank')}<span>Импорт, экспорт и PDF</span>${icon('arrow')}</button>
        </div>
<button class="st-link" id="openUpdates">${icon("gear")}<span>Обновления приложения</span>${icon("arrow")}</button><button class="st-link" id="openColors">${icon("gear")}<span>Внешний вид</span>${icon("arrow")}</button><button class="st-link" id="openAbout">${icon("gear")}<span>О приложении</span>${icon("arrow")}</button><p class="st-muted st-version" id="stVersion"></p>
      </section>
      <section data-screen="salary-settings" hidden><div class="st-screen-title"><h2>Параметры зарплаты</h2></div><div id="stSalarySettings"></div></section>
      <section data-screen="hours-settings" hidden><div class="st-screen-title"><h2>Рабочее время</h2></div><div id="stHoursSettings"></div></section>
      <section data-screen="tools" hidden><div class="st-screen-title"><h2>Данные и инструменты</h2></div><div id="stToolsMount"></div></section>
      <section data-screen="meals" hidden><div class="st-screen-title"><h2>Питание</h2></div><div id="stMealsMount"></div></section>
      <section data-screen="bank" hidden><div class="st-screen-title"><h2>Банк отгулов</h2></div><div id="stBankMount"></div></section>
      <section data-screen="forecast" hidden><div class="st-screen-title"><h2>Прогноз заработка</h2></div><div id="stForecastMount"></div></section>
    </main>
    <nav id="stBottom" class="st-bottom" aria-label="Основная навигация">
      <button type="button" data-route="home">${icon('home')}<span>Главная</span></button>
      <button type="button" data-route="schedule">${icon('calendar')}<span>График</span></button>
      <button type="button" data-route="journal">${icon('journal')}<span>Журнал</span></button>
      <button type="button" data-route="payroll">${icon('calculator')}<span>Расчёт</span></button>
    </nav>
    <dialog id="stEntryDialog" class="st-dialog" aria-labelledby="stEntryTitle">
      <div class="st-dialog-title"><h2 id="stEntryTitle">Новая запись</h2><button type="button" class="st-icon-button" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button></div>
      <div id="stEntryMount"></div>
    </dialog>
    <dialog id="stDayReference" class="st-dialog" aria-labelledby="stDayReferenceTitle">
      <div class="st-dialog-title"><h2 id="stDayReferenceTitle"></h2><button type="button" class="st-icon-button" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button></div>
      <div id="stDayReferenceBody"></div>
    </dialog>
  `;

  const entryDialog = el('stEntryDialog');
  const oldDurationNote = el('durationNote');
  const monthPicker = el('monthPicker');
  monthPicker.setAttribute('aria-label', 'Расчётный месяц');
  el('stMonthLabel').append(monthPicker);
  const colorKey='salaryAppearanceV1';
  const eventColors={
    off:['Выходной','#C6DFA0'],day:['День','#103B4D'],night:['Ночь','#252D50'],
    weekend:['За оплату','#18394B'],compEarn:['За отгул','#3C3728'],
    compUse:['Отгул','#F4C77D'],overtime:['Сверхурочные','#B9D7F2'],vacation:['Отпуск','#514325']
  };
  let colors={};
  try {colors=JSON.parse(localStorage.getItem(colorKey)) || {};} catch {}
  function contrast(hex){
    const rgb=hex.slice(1).match(/../g).map(pair=>{
      const c=parseInt(pair,16)/255;
      return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    });
    return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#000000':'#ffffff';
  }
  function applyColors(){
    for(const [key,[,fallback]] of Object.entries(eventColors)){
      const color=/^#[0-9a-f]{6}$/i.test(colors[key])?colors[key]:fallback;
      document.body.style.setProperty('--'+key,color);
      const inks={off:'#24391D',day:'#69E1CF',night:'#C5C9FF',weekend:'#EDF5FB',compEarn:'#F4C77D',vacation:'#FFE0A0'};
      document.body.style.setProperty('--ink-'+key,color===fallback && inks[key] || contrast(color));
    }
    document.body.style.setProperty('--rest','var(--off)');
  }
  applyColors();
  const shades=[["Слоновая кость", "#F3E9D2"], ["Ванильный", "#F4E6A2"], ["Сливочный", "#E8D6B5"], ["Песочный", "#DCC6A0"], ["Лимонный", "#F2EDB3"], ["Светлый шалфей", "#D0DCC2"], ["Фисташковый", "#DCE8B5"], ["Мятный", "#C5E7D7"], ["Аквамарин", "#BDE5E5"], ["Ледяной голубой", "#D4EAF4"], ["Небесный", "#C4DDF2"], ["Васильковый", "#B9C9EB"], ["Лавандовый", "#DDD4F1"], ["Сиреневый", "#E7CDEB"], ["Пыльная роза", "#E1BFCB"], ["Жемчужно-розовый", "#F0D8E0"], ["Персиковый", "#F5CFB6"], ["Абрикосовый", "#F0D1A4"], ["Коралловый пастельный", "#F1C0B9"], ["Серебристый", "#CED3DB"], ["Дымчатый", "#BFC9D1"], ["Лунный", "#E5E3ED"], ["Светлый графит", "#AEB8C4"], ["Туман", "#D8E0DB"], ["Светло-зелёный", "#C6DFA0"], ["Солнечный", "#F4DD93"], ["Мятно-зелёный", "#B8DFC7"], ["Голубой", "#B9D9F3"], ["Розовый", "#E9C9E1"], ["Светло-серый", "#E1E5EB"], ["Лаймовый", "#92C94D"], ["Золотистый", "#E5B94C"], ["Бирюзовый", "#35C8AF"], ["Синий", "#559CDB"], ["Фиолетовый", "#AA8DDE"], ["Приглушённый красный", "#DB8C8C"], ["Изумрудный", "#24563E"], ["Тёмно-бирюзовый", "#103B4D"], ["Стальной синий", "#294C78"], ["Ночной синий", "#252D50"], ["Сливовый", "#594064"], ["Кофейный", "#6D4926"], ["Нежный персик", "#FFC4A8"], ["Светлый циан", "#B3EEFF"], ["Орхидея", "#734A80"], ["Морская волна", "#006B77"], ["Графитовый", "#454F65"], ["Бледно-жёлтый", "#EAEAB0"]];
  const schemes={"Original": ["Фирменная тёмная", "#09232F", "#103040", "#69E1CF", "#EDF5FB"], "Carbon": ["Нейтральная тёмная", "#1C2023", "#282C2F", "#91C9C4", "#E2E6E8"], "Nord": ["Скандинавская", "#2E3440", "#3B4252", "#88C0D0", "#ECEFF4"], "Dracula": ["Фиолетовая", "#282A36", "#343746", "#BD93F9", "#F8F8F2"], "Solarized Dark": ["Сине-зелёная", "#002B36", "#073642", "#9ED5C9", "#DBE3D8"], "OLED": ["Абсолютно чёрная", "#000000", "#161616", "#B5D9D4", "#E5E5E5"], "Mocha": ["Тёплая кофейная", "#292522", "#39322E", "#E4BB94", "#EEE4DB"], "Graphite": ["Мягкая графитовая", "#252F30", "#354143", "#A2D3C7", "#DDE6E4"], "Soft Light": ["Приглушённая светлая", "#C5D5D1", "#D5E1DD", "#245B53", "#233D39"], "Paper": ["Тёплая бумажная", "#D6CDBA", "#E4DCCB", "#505C43", "#393D30"]};
  const variants={"Original": {"plan": ["#24223C", "#34324C", "#C5B9FF", "#514775", "#EDF5FB"], "payroll": ["#202C3A", "#2B3A4B", "#B9D7F2", "#405C76", "#EDF5FB"]}, "Graphite": {"plan": ["#302D39", "#403B4C", "#C6B9E4", "#504761", "#E5E0EC"], "payroll": ["#292F38", "#39414C", "#B4C7DD", "#45566A", "#E0E6EE"]}, "Soft Light": {"plan": ["#D0CADC", "#DDD8E7", "#594674", "#BFB3D4", "#393044"], "payroll": ["#C8D2DD", "#D7DFE8", "#385573", "#B4C4D7", "#2B3C50"]}, "Paper": {"plan": ["#D6CBD2", "#E2D9DF", "#755467", "#CDBAC8", "#45333F"], "payroll": ["#CCD0CF", "#DDE0DD", "#455E61", "#B7C7C7", "#303F40"]}};
  const themeKey='salaryThemeV1';
  const systemDark=matchMedia('(prefers-color-scheme: dark)');
  const validHex=v=>/^#[0-9a-f]{6}$/i.test(v);
  function luminosity(c){
    return c.slice(1).match(/../g).reduce((s,x,i)=>{
      const v=parseInt(x,16)/255;
      return s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    },.05);
  }
  function ratio(a,b){const x=luminosity(a),y=luminosity(b);return Math.max(x/y,y/x);}
  const safe=(ink,bg,min=4.5)=>ratio(ink,bg)>=min?ink:contrast(bg);
  function mix(a,b,t){
    return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  }
  const initialTheme={name:'Original',light:'Soft Light',dark:'Original',auto:false,base:'Original',custom:schemes.Original.slice(1)};
  let theme=initialTheme;
  try{
    const saved=JSON.parse(localStorage.getItem(themeKey));
    if(saved&&[saved.light,saved.dark,saved.base].every(n=>Object.hasOwn(schemes,n))&&
      (saved.name==='Custom'||Object.hasOwn(schemes,saved.name))&&Array.isArray(saved.custom)&&saved.custom.length===4&&saved.custom.every(validHex))theme=saved;
  }catch{}
  function tokens(config,mode){
    const name=config.auto?(systemDark.matches?config.dark:config.light):config.name;
    const custom=name==='Custom';
    let [bg,card,accent,text]=custom?config.custom:schemes[name].slice(1);
    let active=name==='Original'?'#205665':mix(card,accent,.19);
    if(mode==='plan'||mode==='payroll'){
      const variant=variants[name]?.[mode];
      if(variant)[bg,card,accent,active,text]=variant;
      else{
        const tint=mode==='plan'?'#C9B9F0':'#B4CEE9';
        accent=custom?mix(accent,tint,.35):tint;
        active=mix(card,accent,.18);
      }
    }
    const ink=safe(text,card),highlight=safe(accent,card);
    return {name,bg,card,active,ink,highlight,corrected:ink!==text||accent!==highlight||safe(text,bg)!==text,
      vars:{bg,card,salary:card,'st-nav':card,'st-active':active,text:ink,'page-ink':safe(text,bg),
        accent:highlight,'on-accent':contrast(highlight),'on-active':safe(text,active),
        'on-field':safe(text,bg),'page-accent':safe(accent,bg),muted:safe(mix(card,ink,.74),card),
        line:safe(mix(card,ink,.55),card,3),warning:safe('#F4C77D',card),danger:safe('#F4C77D',card)}};
  }
  function applyTheme(){
    const body=document.body,t=tokens(theme,body.dataset.salaryMode);
    for(const [k,v] of Object.entries(t.vars))body.style.setProperty('--'+k,v);
    body.dataset.theme=t.name;
    body.style.colorScheme=luminosity(t.bg)>.23?'light':'dark';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',t.bg);
  }
  applyTheme();
  systemDark.addEventListener('change',()=>{applyTheme();if(themeDialog.open)showTheme();});
  function panel(id,title){
    const d=document.createElement('dialog');d.id=id;d.className='rcPanel';
    d.innerHTML='<h2></h2>';d.firstChild.textContent=title;document.body.append(d);return d;
  }
  const appearance=panel('appearance','Внешний вид');
  const themeDialog=panel('themeDialog','Тема приложения');
  const calendarColors=panel('calendarColors','Цвета календаря');
  el('openColors').onclick=()=>appearance.showModal();
  action(appearance,'Тема приложения',openTheme);
  action(appearance,'Цвета календаря',()=>openColor());
  action(appearance,'Закрыть',()=>appearance.close());
  themeDialog.insertAdjacentHTML('beforeend',`
    <label class="rc-check"><input id="rcAuto" type="checkbox"> Как в системе</label>
    <div id="rcPreferences"><label>Светлая<select id="rcLight"></select></label><label>Тёмная<select id="rcDark"></select></label></div>
    <div id="rcThemes"></div><div id="rcCustom"><label>Основа<select id="rcBase"></select></label><div id="rcParts"></div></div>
    <section id="rcPreview"><b></b><p></p><strong>Факт · График</strong></section><small id="rcCorrection" role="status"></small>
    <div class="rcFoot"><button>Отмена</button><button class="primary">Применить тему</button></div><button id="themeReset">Вернуть Original</button>`);
  let draft,previewMode='actual';
  const studio=document.createElement('section');
  studio.id='studio';studio.innerHTML='<h3>Custom Studio</h3><div id="studioModes"></div><article></article>';
  el('rcCustom').prepend(studio);
  function paintSample(target,t){
    target.style.cssText='background:'+t.bg+';color:'+safe(t.ink,t.bg)+';padding:14px;border-radius:16px';
    target.innerHTML='<small>Предпросмотр · '+modeNames[previewMode]+'</small><div style="background:'+t.card+';color:'+t.ink+';padding:14px;border-radius:12px"><small>Всего на руки</small><h2 style="color:'+t.highlight+'">48 000 ₽</h2>Рабочее время · 160 ч</div>';
  }
  for(const [key,label] of Object.entries(modeNames))action(el('studioModes'),label,()=>{previewMode=key;showTheme();});

  const options=Object.keys(schemes);
  for(const name of options){
    const [label,bg,card,accent,ink]=schemes[name];
    const btn=action(el('rcThemes'),name,()=>{draft.name=name;draft.auto=false;showTheme();});
    btn.dataset.scheme=name;
    btn.style.cssText='--sample:'+card+';--label:'+safe(ink,card)+';--dot:'+accent;
    const desc=document.createElement('small');desc.textContent=label;btn.append(desc);
    el('rcBase').add(new Option(name,name));
    el(luminosity(bg)>.23?'rcLight':'rcDark').add(new Option(name,name));
  }
  action(el('rcThemes'),'Custom · Своя схема',()=>{draft.name='Custom';draft.auto=false;showTheme();}).dataset.scheme='Custom';
  function openTheme(){
    draft=JSON.parse(JSON.stringify(theme));showTheme();themeDialog.showModal();
  }
  function showTheme(){
    const t=tokens(draft,previewMode);paintSample(studio.querySelector('article'),t);
    el('rcAuto').checked=draft.auto;el('rcPreferences').hidden=!draft.auto;
    el('rcLight').value=draft.light;el('rcDark').value=draft.dark;el('rcBase').value=draft.base;
    el('rcCustom').hidden=t.name!=='Custom';
    themeDialog.classList.toggle('custom-studio',t.name==='Custom');
    if(t.name==='Custom')el('rcThemes').before(el('rcCustom'));
    else el('rcThemes').after(el('rcCustom'));
    themeDialog.querySelector('h2').textContent=t.name==='Custom'?'Custom Studio':'Тема приложения';
    studio.querySelector('h3').textContent='Предпросмотр';
    for(const button of el('studioModes').children)button.setAttribute('aria-pressed',String(button.textContent===modeNames[previewMode]));
    el('rcThemes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scheme===t.name)));
    el('rcParts').replaceChildren();
    ['Фон','Карточки','Акцент','Текст'].forEach((label,i)=>{
      const section=document.createElement('details'),head=document.createElement('summary');
      head.textContent=label+' · '+draft.custom[i];
      section.append(head);el('rcParts').append(section);
      const btn=action(section,['Фон экрана','Карточки и панели','Активные элементы','Основной текст'][i]+' · Изменить',()=>openColor(i));
      btn.style.borderLeft='14px solid '+draft.custom[i];
    });
    el('themeReset').textContent=t.name==='Custom'?'Сбросить цвета к основе':'Вернуть Original';
    const v=el('rcPreview');
    v.style.cssText='background:'+t.card+';color:'+t.ink+';border:8px solid '+t.bg;
    v.querySelector('b').textContent=t.name;
    v.querySelector('p').textContent=schemes[t.name]?.[0]||'Собственная цветовая схема';
    v.querySelector('strong').style.color=t.highlight;
    v.querySelector('strong').textContent=({actual:'Факт',plan:'План',payroll:'Расчётка'}[document.body.dataset.salaryMode]||'Факт')+' · График';
    el('rcCorrection').textContent=t.corrected?'Контраст скорректирован. Текст '+t.ink+', акцент '+t.highlight+'. Введённые цвета сохранены в настройках.':'Контраст текста '+ratio(t.ink,t.card).toFixed(2).replace('.',',')+':1';
  }
  for(const [id,key] of [['rcLight','light'],['rcDark','dark'],['rcAuto','auto'],['rcBase','base']]){
    el(id).onchange=e=>{draft[key]=key==='auto'?e.target.checked:e.target.value;if(key==='base')draft.custom=schemes[draft.base].slice(1);showTheme();};
  }
  function saveTheme(value){
    localStorage.setItem(themeKey,JSON.stringify(value));theme=value;applyTheme();themeDialog.close();
  }
  const [cancelTheme,confirmTheme]=themeDialog.querySelectorAll('.rcFoot button');
  cancelTheme.onclick=()=>themeDialog.close();confirmTheme.onclick=()=>saveTheme(draft);
  el('themeReset').onclick=()=>{
    if(draft.name==='Custom'){draft.custom=schemes[draft.base].slice(1);showTheme();}
    else saveTheme(initialTheme);
  };
  calendarColors.insertAdjacentHTML('beforeend',`
    <select aria-label="Событие" id="rcEvent"></select><div id="rcTabs"><button>Светлые · 24</button><button>Стандартные · 24</button></div>
    <div id="tones"></div><p id="toneSample"></p><output id="toneName"></output>
    <div class="rcInput"><label>Цвет<input id="tonePicker" type="color"></label><label>HEX<input id="toneHex" maxlength="7" spellcheck="false"></label></div>
    <div class="rcFoot"><button>Отмена</button><button class="primary" id="toneApply">Применить цвет</button></div>
    <button id="resetEvent">Сбросить цвет события</button><button id="resetColors">Сбросить палитру календаря</button>`);
  const eventSelect=el('rcEvent'),hex=el('toneHex'),visual=el('tonePicker');
  for(const [key,[label]] of Object.entries(eventColors))eventSelect.add(new Option(label,key));
  const closeColor=action(calendarColors,'×',()=>calendarColors.close());
  closeColor.className='closeColor';closeColor.setAttribute('aria-label','Закрыть редактор');
  const colorDemo=document.createElement('article');calendarColors.querySelector('h2').after(colorDemo);
  let part=null;
  function preview(value){
    hex.value=value;
    const code=value.toUpperCase(),valid=validHex(value);
    el('toneApply').disabled=!valid;
    el('tones').querySelectorAll('button').forEach(b=>{
      b.textContent=b.dataset.hex===code?'✓':'';
      b.setAttribute('aria-pressed',String(b.dataset.hex===code));
    });
    if(!valid){el('toneName').textContent='Введите HEX в формате #123ABC';return;}
    if(part!==null){
      const sampleConfig={...draft,custom:[...draft.custom]};sampleConfig.custom[part]=code;
      paintSample(colorDemo,tokens(sampleConfig,previewMode));
    }
    visual.value=code;
    const sample=el('toneSample'),key=eventSelect.value;
    const fg=part===null&&code===eventColors[key][1]?({off:'#24391D',day:'#69E1CF',night:'#C5C9FF',weekend:'#EDF5FB',compEarn:'#F4C77D',vacation:'#FFE0A0'}[key]||contrast(code)):contrast(code);
    sample.innerHTML=icon(({day:'sun',night:'moon',compUse:'used',compEarn:'earn',weekend:'wallet',overtime:'extra',vacation:'vacation'})[key]||'calendar');
    sample.append(part===null?eventColors[key][0]:'Образец');
    sample.style.background=code;sample.style.color=fg;
    el('toneName').textContent=(shades.find(s=>s[1]===code)?.[0]||'Пользовательский цвет')+' · '+code+' · '+ratio(fg,code).toFixed(2).replace('.',',')+':1';
  }
  function swatches(group){
    el('tones').replaceChildren();
    el('rcTabs').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
    for(const [name,code] of shades.slice(group*24,group*24+24)){
      const b=action(el('tones'),'',()=>preview(code));
      b.dataset.hex=code;b.setAttribute('aria-label',name+' '+code);
      b.style.cssText='background:'+code+'!important;color:'+contrast(code)+'!important';
    }
    preview(hex.value);
  }
  el('rcTabs').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>swatches(i));
  function openColor(index=null){
    part=index;colorDemo.hidden=part===null;
    for(const node of [eventSelect,el('resetEvent'),el('resetColors')])node.hidden=part!==null;
    calendarColors.querySelector('h2').textContent=part===null?'Цвета календаря':'Custom · '+['Фон','Карточки','Акцент','Текст'][part];
    eventSelect.onchange();calendarColors.showModal();
  }
  eventSelect.onchange=()=>{
    hex.value=part===null?(colors[eventSelect.value]||eventColors[eventSelect.value][1]):draft.custom[part];
    swatches(shades.findIndex(s=>s[1]===hex.value.toUpperCase())>=24?1:0);
  };
  visual.oninput=()=>preview(visual.value);hex.oninput=()=>preview(hex.value);
  function saveColors(next){
    localStorage.setItem(colorKey,JSON.stringify(next));colors=next;applyColors();
  }
  el('toneApply').onclick=()=>{
    if(!validHex(hex.value))return;
    if(part!==null){draft.custom[part]=hex.value.toUpperCase();showTheme();}
    else {saveColors({...colors,[eventSelect.value]:hex.value.toUpperCase()});return;}
    calendarColors.close();
  };
  el('resetEvent').onclick=()=>{const next={...colors};delete next[eventSelect.value];saveColors(next);eventSelect.onchange();};
  el('resetColors').onclick=async()=>{
    if(await window.stAsk('Все цвета событий вернутся к стандартным. Тема приложения сохранится.','Сбросить палитру?','Сбросить')){saveColors({});eventSelect.onchange();}
  };
  calendarColors.querySelector('.rcFoot button').onclick=()=>calendarColors.close();
  el('openArchive').onclick=()=>monthPicker.click();
  const updatesPage=panel('updatesPage','Обновления приложения');
  const backupsPage=panel('backupsPage','Резервные копии');
  const native=window.AndroidBridge;
  const nativeWork=cmd=>native?.workAction?.(cmd);
  el('openBackups').onclick=()=>backupsPage.showModal();
  el('openUpdates').onclick=()=>updatesPage.showModal();
  const updateText=document.createElement('p');
  updatesPage.append(updateText);
  updateText.textContent=native?'SalaryTracker '+native.getAppVersion():'Проверить обновления веб-приложения';
  if(native?.workAction){
    const channel=document.createElement('select');channel.setAttribute('aria-label','Канал обновлений');
    channel.add(new Option('Стабильный · Production','stable'));channel.add(new Option('Тестовый · Test','test'));
    channel.value=native.testingChannel()?'test':'stable';
    channel.onchange=()=>nativeWork(channel.value);updatesPage.append(channel);
    action(updatesPage,'Проверить обновления',()=>nativeWork('check'));
    action(backupsPage,'Создать копию всех трёх баз',()=>nativeWork('backup'));
    action(backupsPage,'Выбрать копию для восстановления',()=>nativeWork('restore'));
  }else if(native){
    for(const page of [updatesPage,backupsPage])action(page,'Открыть меню Android',()=>native.checkUpdates());
  }else{
    action(updatesPage,'Проверить обновления',async()=>{
      try{
        const reg=await navigator.serviceWorker.getRegistration();
        if(!reg)throw Error();
        await reg.update();updateText.textContent=reg.installing||reg.waiting?'Обновление найдено':'Проверка завершена';
      }catch{updateText.textContent='Не удалось проверить обновления. Проверьте подключение.';}
    });
  }
  action(backupsPage,'Сохранить полный JSON',()=>el('monthArchiveSaveAll').click());
  action(backupsPage,'Импортировать JSON',()=>{backupsPage.close();el('monthArchiveOpen').click();});
  action(backupsPage,'Копия до импорта или сброса',()=>{
    if(el('salaryRestoreImportBackup').hidden){window.stToast('Копии пока нет');backupsPage.close();return;}
    backupsPage.close();el('salaryRestoreImportBackup').click();
  });
  for(const d of [updatesPage,backupsPage])action(d,'Закрыть',()=>d.close());
  const paths={
    openArchive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
    openBackups:'M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4',
    openUpdates:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    openColors:'M12 3a9 9 0 1 0 0 18c5 0-3-7 4-7s6-11-4-11M7 10h1m3-3h1m3 2h1M6 14h1',
    openAbout:'M12 3a9 9 0 1 0 .01 0M12 11v6M12 7v1'
  };
  for(const [id,path] of Object.entries(paths))el(id).querySelector('svg').innerHTML='<path d="'+path+'"/>';
  el('openAbout').onclick=()=>el('stVersion').scrollIntoView({block:'center'});
  const picker = document.createElement('dialog');
  picker.id = 'stPeriod';
  picker.innerHTML = `<h2>Расчётный месяц</h2>
    <div class="st-brand"><button aria-label="Предыдущий год">‹</button><strong></strong><button aria-label="Следующий год">›</button></div>
    <div class="period-grid"></div><small>● Есть сохранённые данные</small>
    <div class="st-brand"><button>Отмена</button><button>Открыть месяц</button></div>`;
  document.body.append(picker);
  const [prevYear,nextYear,cancelPeriod,applyPeriod] = picker.querySelectorAll('button');
  let chosenPeriod, visibleYear, savedPeriods;
  function paintPeriod(){
    picker.querySelector('strong').textContent = visibleYear;
    const grid = picker.querySelector('.period-grid');
    grid.replaceChildren();
    for(let i=1;i<=12;i++){
      const key = visibleYear+'-'+String(i).padStart(2,'0');
      const button = document.createElement('button');
      button.textContent = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'][i-1]+(savedPeriods[key]?' ●':'');
      button.setAttribute('aria-pressed',String(key===chosenPeriod));
      button.onclick=()=>{chosenPeriod=key;paintPeriod();};
      grid.append(button);
    }
    applyPeriod.disabled = !chosenPeriod.startsWith(visibleYear+'-');
  }
  prevYear.onclick=()=>{visibleYear=Math.max(1000,visibleYear-1);paintPeriod();};
  nextYear.onclick=()=>{visibleYear=Math.min(9999,visibleYear+1);paintPeriod();};
  cancelPeriod.onclick=()=>picker.close();
  applyPeriod.onclick=()=>{
    picker.close();
    if(monthPicker.value===chosenPeriod)return;
    monthPicker.value=chosenPeriod;
    monthPicker.dispatchEvent(new Event('change',{bubbles:true}));
  };
  monthPicker.addEventListener('click', event=>{
    event.preventDefault();
    chosenPeriod=monthPicker.value;
    visibleYear=Number(chosenPeriod.slice(0,4));
    const snapshot=window.salaryArchive.snapshot();
    savedPeriods=snapshot.bases[document.body.dataset.salaryMode]?.months || {};
    paintPeriod();
    picker.showModal();
  });
  oldMode.removeAttribute('style');
  oldMode.classList.add('st-mode-switch');
  oldMode.setAttribute('aria-label', 'Источник данных');
  el('stModes').append(oldMode);

  el('stScheduleMount').append(oldCalendar);
  oldCalendar.querySelector('h2').hidden = true;
  const journal = el('stJournalMount');
  journal.prepend(el('scUnfinished'));
  journal.append(legacyStats, el('journalNetImpact').closest('.journal-impact'), legacyTable);
  for (const stat of legacyStats.querySelectorAll('.stat')) {
    stat.hidden = !stat.querySelector('#logWeekendHours, #logOvertimeHours, #logCompUsed, #logCount');
  }

  const entryInfo = document.createElement('p');
  entryInfo.id = 'stEntryPreview';
  entryInfo.className = 'st-muted';
  entryInfo.setAttribute('aria-live', 'polite');
  el('stEntryMount').append(legacyForm, oldDurationNote, entryInfo);
  const dateModeInput = el('entryDate').parentElement.querySelector('select');
  el('addEntryBtn').classList.add('st-button');

  const comparison = el('salaryCompareSection');
  comparison.querySelector('summary').hidden=true;
  comparison.open = true;
  el('stComparison').append(comparison);
  el('stOfficialEditor').append(el('salaryPayrollPanel'));
  el('salaryPayrollPanel').querySelector('.card-head').hidden = true;

  const forecastMount = el('stForecastMount');
  forecastMount.append(legacyForecast);
  legacyForecast.prepend(el('regularShiftForecast'));
  legacyForecast.querySelector('h2').textContent = 'Дополнительный выход';
  // Forecast input still drives the existing model. It does not replace the
  // archived forecast parameter or any of the month's payroll fields.
  const readBeforeForecast = readParams;
  readParams = function() {
    const values = readBeforeForecast();
    return {...values, extraHours: app.months[currentMonth]?.params.extraHours ?? defaults.extraHours};
  };
  const mealsMount = el('stMealsMount');
  const meals = el('mealSettingsPanel');
  meals.open = true;
  mealsMount.append(meals);
  meals.querySelector('summary').firstChild.textContent = 'Обеды за месяц ';
  meals.querySelector('summary').setAttribute('aria-controls', 'mealMonthly');
  const countField = el('mealCount');
  countField.inputMode = 'numeric';
  const stepper = document.createElement('div');
  stepper.className = 'st-stepper';
  stepper.innerHTML = `<button type="button" data-meal-step="-1" aria-label="Убрать один обед">${icon('minus')}</button><button type="button" data-meal-step="1" aria-label="Добавить один обед">${icon('plus')}</button>`;
  countField.before(stepper);
  stepper.insertBefore(countField, stepper.lastChild);
  const mealSummary = document.createElement('div');
  mealSummary.className = 'st-details';
  mealSummary.id = 'stMealTotals';
  mealsMount.append(mealSummary);

  function detail(title, container, open = false) {
    const section = document.createElement('details');
    section.className = 'st-card st-pad st-settings-group';
    section.open = open;
    const summary = document.createElement('summary'), body = document.createElement('div');
    summary.textContent = title;
    body.className = 'fields st-setting-fields';
    section.append(summary, body);
    container.append(section);
    return body;
  }

  function moveFields(container, ids) {
    for (const id of ids) {
      const label = el(id)?.closest('label');
      if (label) container.append(label);
    }
  }

  const formSettings = el('stSalarySettings');
  const workSettings = el('stHoursSettings');
  el('btkPct').closest('label').querySelector('.label span').textContent='Надбавка за стаж / ученические выплаты, %';
  const tariffSettings = detail('Тариф и стаж', formSettings, true);
  moveFields(tariffSettings, ['grade','hourlyRate','serviceYears','btkPct']);
  for (const id of ['rememberGradeRateBtn','rememberServicePctBtn']) {
    const button = el(id);
    button.textContent = id === 'rememberGradeRateBtn' ? 'Запомнить ставку' : 'Запомнить БТК';
    tariffSettings.append(button);
  }
  moveFields(detail('Премии и коэффициенты', formSettings),
    ['timePremiumPct','shopPremiumPct','districtPct','nightPct','overtimeExtraPct','overtimeStimPct']);
  const deductionSettings = detail('Выплаты и удержания', formSettings);
  moveFields(deductionSettings, ['taxPct','taxActual','taxActualV35','advance','holidayBonus']);
  const vacation = el('vacationPayment');
  if (vacation) deductionSettings.append(vacation);

  const sources=document.createElement('section');
  sources.id='hourSources';workSettings.append(sources);
  for(const [enabled,title,description] of [[true,'По графику','Тарифные часы из табеля'],[false,'Вручную','Тарифные часы из параметров месяца']]){
    const button=action(sources,title,()=>{
      el('scUse').checked=enabled;el('scUse').dispatchEvent(new Event('change',{bubbles:true}));
    });
    button.insertAdjacentHTML('afterbegin',icon(enabled?'calendar':'edit'));button.dataset.calendar=String(enabled);
    const note=document.createElement('small');note.textContent=description;button.append(note);
  }
  const sourceNotice=document.createElement('p');sources.append(sourceNotice);
  const baseTime = detail('Расширенные настройки часов', workSettings);
  moveFields(baseTime, ['scUse','payrollHours','baseHours','weekendHours','overtimeHours']);
  const calendarHelp = el('scHelp');
  baseTime.append(calendarHelp);el('scUse').closest('label').hidden=true;
  moveFields(detail('Ночные', workSettings, true), ['nightAutoToggle','nightShifts','nightHoursPerShift','nightHoursActual']);
  const nightInfo = el('nightAutoExplanation');
  if (nightInfo) workSettings.append(nightInfo);
  moveFields(detail('Отгулы', workSettings), ['compStartBalance','compEarnPerShift']);

  const archive = el('monthArchiveCard');
  const tools = el('stToolsMount');
  tools.append(archive);
  const nativeControls = detail('Документы и обновления', tools, true);
  for (const [id, text] of [['printBtn','PDF / печать'],['resetMonthBtn','Сбросить месяц']]) {
    el(id).textContent = text;
    nativeControls.append(el(id));
  }
  const manage=document.createElement('dialog');
  manage.id='manageMonth';
  manage.innerHTML='<h2>Управление месяцем</h2><p></p><select aria-label="Объём сброса"><option value="journal">Только журнал</option><option value="schedule">График и журнал</option><option value="full">Весь месяц</option></select><p></p><button>Отмена</button><button>Проверить и сбросить</button>';
  document.body.append(manage);
  const scope=manage.querySelector('select');
  const resetButton=el('resetMonthBtn');
  resetButton.removeEventListener('click',resetMonth);
  resetButton.textContent='Управление месяцем';
  const shortcut=el('openArchive').cloneNode(true);
  shortcut.id='manageShortcut';shortcut.querySelector('span').textContent=resetButton.textContent;
  el('openArchive').after(shortcut);
  shortcut.onclick=resetButton.onclick=()=>{
    const {mode,month,calculationMode}=window.salaryArchive.readView();
    const selection={mode,calculationMode,month};
    const name={actual:'Факт',plan:'План',payroll:'Расчётка'}[mode]+' · '+monthTitle(month);
    const [heading,description]=manage.querySelectorAll('p');
    heading.textContent=name;
    scope.disabled=mode==='payroll';scope.value=scope.disabled?'full':'journal';
    scope.onchange=()=>description.textContent=(scope.disabled?'Будут удалены все официальные и предварительные значения. План и Факт сохранятся.':
      'Удаляются журнал и незавершённые выходы. '+(scope.value==='journal'?'График, отпуск и параметры сохранятся.':scope.value==='schedule'?'Удаляются смены, выходные и отпуск. Параметры сохранятся.':'Стираются график, отпуск, ручные часы, питание, выплаты и начальный банк. Останутся общие пресеты.')+
      ' Изменятся расчёт и остаток банка. При переходе в План действует синхронизация графика из Факта.')+' Перед сбросом сохраняется отдельная копия этого месяца и режима.';
    scope.onchange();
    const [cancel,submit]=manage.querySelectorAll(':scope > button');
    manage.querySelector('.reset-history')?.remove();
    const history=document.createElement('details');history.className='reset-history';
    const title=document.createElement('summary');title.textContent='Копии этого месяца';history.append(title);
    for(const copy of salaryArchive.resetCopies(selection)){
      const button=document.createElement('button');button.textContent=new Date(copy.created).toLocaleString('ru-RU')+' · '+({journal:'Журнал',schedule:'График и журнал',full:'Весь месяц',restore:'До восстановления'}[copy.kind]);
      button.onclick=async()=>{
        try{
          const checked=await salaryArchive.inspectReset(copy.id,selection);
          const message=name+' · '+button.textContent+'\n'+(checked.conflict?'После операции данные изменились. ':'')+
            (mode==='payroll'?'Состав копии: поля расчётки. ':'Состав копии: журнал, график, параметры и начальный остаток. ')+'Будет заменён весь выбранный месяц этого режима. Текущее состояние сохранится отдельной копией. '+
            (mode==='payroll'?'Будут восстановлены официальные поля.':'Может измениться остаток банка для переноса. При открытии Плана действует синхронизация графика из Факта.');
          if(await window.stAsk(message,'Восстановить месяц?','Восстановить'))await salaryArchive.restoreReset(copy.id,selection,checked.raw);
        }catch(error){heading.textContent=name+' · '+error.message;}
      };
      history.append(button);
    }
    manage.insertBefore(history,cancel);
    cancel.onclick=()=>manage.close();
    submit.onclick=async()=>{
      const kind=scope.value;
      if(!await window.stAsk(name+' · '+scope.selectedOptions[0].textContent+'\n'+description.textContent,'Сбросить данные месяца?','Сбросить'))return;
      try{await window.salaryArchive.resetSelected(kind,selection);}catch(error){heading.textContent=name+' · '+error.message;}
    };
    manage.showModal();
  };
  function link(id,label,path){
    const button=el('openArchive').cloneNode(true);
    button.id=id;button.querySelector('span').textContent=label;
    button.querySelector('svg').innerHTML='<path d="'+path+'"/>';
    el('openAbout').before(button);
    return button;
  }
  const labButton=link('openLab','Тестовый полигон','M9 3h6m-5 0v7L4 20h16l-6-10V3M8 14h8');
  const lab=document.createElement('dialog');
  lab.id='labDialog';
  lab.innerHTML='<h2>Тестовый полигон</h2><p>Учебные данные хранятся отдельно. Импорт, экспорт, обновления и нативные копии доступны только в рабочем режиме.</p>';
  document.body.append(lab);
  function action(parent,label,fn){
    const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.onclick=fn;parent.append(btn);return btn;
  }
  const switchLab=()=>{try{salaryLab.switch();}catch{window.stToast('Не удалось переключить хранилище');}};
  labButton.onclick=()=>lab.showModal();
  action(lab,salaryLab.active?'Вернуться к рабочим данным':'Войти в полигон',switchLab);
  if(salaryLab.active){
    document.body.classList.add('in-lab');
    const strip=document.createElement('aside');strip.id='labStrip';
    strip.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M7 16h10"/></svg><span><b>Тестовый полигон</b><small>Рабочие данные защищены</small></span>';
    action(strip,'Выход',switchLab);document.body.prepend(strip);
    for(const id of ['monthArchiveOpen','monthArchiveSaveAll','monthArchiveSave','importBtn','exportBtn','importFile','checkApkUpdates','openBackups','openUpdates','printBtn','stPrintOfficial']){
      const node=el(id);if(node){for(const event of ['click','change'])node.addEventListener(event,e=>{e.preventDefault();e.stopImmediatePropagation();},true);node.disabled=true;node.style.setProperty('display','none','important');}
    }
    const presets=['Пустой месяц','График 4/4','Ночи и отгулы','Основные события','Сверка с расчёткой'];
    function scenario(i){
      const key=browserMonth(),m=makeMonth(),day=n=>key+'-'+String(n).padStart(2,'0');
      Object.assign(m,{useShiftCalendar:true,shiftCalendar:{},scheduledDaysOff:{}});
      const limit=new Date(+key.slice(0,4),+key.slice(5),0).getDate();
      if(i)for(let n=1;n<=limit;n++){
        const pos=(n-1)%8;
        if(pos<4)m.shiftCalendar[day(n)]=[pos<2?'day':'night'];else m.scheduledDaysOff[day(n)]=true;
      }
      const add=(n,type,start,end)=>{const h=durationHours(start,end);m.entries.push({id:'lab-'+n,date:day(n),type,start,end,actualHours:h,paidHours:h,comment:'Учебный пример'});};
      if(i>=2){add(3,'compUse','01:00','03:00');m.params.compStartBalance=6;}
      if(i>=3){
        add(1,'overtime','20:00','00:02');add(5,'weekend','10:00','16:00');add(6,'compEarn','11:00','15:00');
        add(9,'overtimeComp','20:00','22:00');m.vacationDates={[day(10)]:true};
      }
      const db={version:8,currentMonth:key,months:{[key]:m},presets:{gradeRates:{4:111.68},servicePcts:{4:40}}};
      const data={[APP_KEY]:JSON.stringify(db)};
      if(i===4)data.salaryTrackerPayrollV1=JSON.stringify({version:1,months:{[key]:{values:{gross:{value:45678,source:'official'},nightHours:{value:12,source:'official'}}}}});
      return data;
    }
    [...presets,'Сбросить полигон'].forEach((label,i)=>action(lab,label,async()=>{
      if(await window.stAsk('Все данные полигона будут заменены. Рабочие данные сохранятся.',label,i===5?'Сбросить':'Загрузить'))salaryLab.seed(i===5?{}:scenario(i));
    }));
  }
  action(lab,'Закрыть',()=>lab.close());
  const printOfficial = document.createElement('button');
  printOfficial.type = 'button';
  printOfficial.id = 'stPrintOfficial';
  printOfficial.className = 'ghost';
  printOfficial.textContent = 'Печать расчётки';
  printOfficial.hidden = true;
  nativeControls.append(printOfficial);
  const updates = el('checkApkUpdates');
  if (updates) {
    updates.textContent = 'Обновления, каналы и резервные копии Android';
    if(native?.workAction){updates.textContent='Обновления приложения';updates.addEventListener('click',e=>{e.stopImmediatePropagation();updatesPage.showModal();},true);}
    nativeControls.append(updates);
  } else if ('serviceWorker' in navigator) {
    const button = document.createElement('button'), status = document.createElement('p');
    button.type = 'button';
    button.className = 'ghost';
    button.textContent = 'Проверить обновление PWA';
    status.className = 'st-muted';
    status.setAttribute('role', 'status');
    button.onclick = async () => {
      try {
        const registration = await navigator.serviceWorker.getRegistration();
        if (!registration) {
          status.textContent = 'Сервис офлайн-доступа здесь не установлен.';
          return;
        }
        await registration.update();
        status.textContent = 'Проверка завершена.';
      } catch (_) {
        status.textContent = 'Проверка сейчас недоступна. Проверь соединение.';
      }
    };
    nativeControls.append(button, status);
  }

  const hoursAdjust = document.createElement('button');
  hoursAdjust.type = 'button';
  hoursAdjust.className = 'st-outline';
  hoursAdjust.dataset.route = 'hours-settings';
  hoursAdjust.textContent = 'Ручные корректировки';
  el('stHours').append(hoursAdjust);
  const hoursPanel = document.createElement('div');
  hoursPanel.className = 'st-card st-pad';
  const moneyPanel = document.createElement('div');
  moneyPanel.className = 'st-card st-pad';
  el('stHours').append(hoursPanel);
  el('stEarnings').append(moneyPanel);

  let version = '7.0 RC3';
  try { version = window.AndroidBridge?.getAppVersion?.() || version; } catch (_) {}
  document.title = 'SalaryTracker ' + version;
  el('stVersion').textContent = 'SalaryTracker ' + version + (updates ? '' : ' · тестовая PWA');

  function savedRoute(state) {
    if (!state?.salaryRoute || !routes.includes(state.salaryRoute)) return {screen: 'home', tab: 'earnings', depth: 0};
    return {screen: state.salaryRoute, tab: tabs.includes(state.salaryTab) ? state.salaryTab : 'earnings',
      depth: Number.isInteger(state.salaryDepth) ? state.salaryDepth : 0};
  }

  let route = savedRoute(history.state);
  let pendingPaint = false;

  function setRoute(screen, tab, replace) {
    if (!routes.includes(screen)) return;
    const nextTab = tabs.includes(tab) ? tab : 'earnings';
    if (route.screen === screen && route.tab === nextTab) {
      navigateView();
      return;
    }
    const depth = replace ? route.depth : route.depth + 1;
    const state = {...history.state, salaryRoute: screen, salaryTab: nextTab, salaryDepth: depth};
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
    route = {screen, tab: nextTab, depth};
    navigateView();
    window.scrollTo(0, 0);
  }

  function navigateView() {
    frame.querySelectorAll('[data-screen]').forEach(section => {
      section.hidden = section.dataset.screen !== route.screen;
    });
    frame.querySelectorAll('[data-calculation]').forEach(part => {
      part.hidden = part.dataset.calculation !== route.tab;
    });
    frame.querySelectorAll('.st-bottom button').forEach(button => {
      const current = route.screen === button.dataset.route
        || (button.dataset.route === 'home' && !roots.has(route.screen));
      if (current) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
    frame.querySelectorAll('.st-subnav button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.tab === route.tab));
    });
    el('stSettingsButton').setAttribute('aria-pressed', String(['settings','salary-settings','hours-settings','tools'].includes(route.screen)));
    queuePaint();
  }

  function back() {
    const dialogs = document.querySelectorAll('dialog[open]');
    if (dialogs.length) {
      dialogs[dialogs.length - 1].close();
      return true;
    }
    if (route.depth > 0) {
      history.back();
      return true;
    }
    if (route.screen !== 'home') {
      setRoute('home', 'earnings', true);
      return true;
    }
    return false;
  }

  function openEntry(date, type) {
    if (window.salaryArchive.readView().mode === 'payroll') return;
    resetEntryForm();
    if (date) el('entryDate').value = date;
    if (type && Array.from(el('entryType').options).some(option => option.value === type)) {
      el('entryType').value = type;
      el('entryType').dispatchEvent(new Event('change', {bubbles: true}));
    }
    if (dateModeInput) dateModeInput.value = 'shift';
    el('stEntryTitle').textContent = 'Новая запись';
    if (!entryDialog.open) entryDialog.showModal();
    paintEntryPreview();
  }

  const editExisting = editEntry;
  editEntry = function(id) {
    if (window.salaryArchive.readView().mode === 'payroll') return;
    editExisting(id);
    if (editingId !== id) return;
    el('stEntryTitle').textContent = 'Редактировать запись';
    if (!entryDialog.open) entryDialog.showModal();
    paintEntryPreview();
  };

  const resetExisting = resetEntryForm;
  resetEntryForm = function() {
    resetExisting();
    if (entryDialog.open) entryDialog.close();
  };
  el('cancelEditBtn').addEventListener('click', () => entryDialog.close());

  function paintEntryPreview() {
    if (!entryDialog.open) return;
    const type = el('entryType').value;
    if (dateModeInput) dateModeInput.hidden = type !== 'compUse';
    const start = normalizeClockValue(el('entryStart').value);
    const end = normalizeClockValue(el('entryEnd').value);
    if(['entryStart','entryEnd'].some(id=>el(id)===document.activeElement&&/^\d{1,3}$/.test(el(id).value))){
      entryInfo.textContent='Завершите ввод времени';return;
    }
    const hours = window.salaryNightInterval?.(start, end) ?? 0;
    const overnight = /^\d\d:\d\d$/.test(start) && /^\d\d:\d\d$/.test(end) && end < start;
    const leave=type==='compUse'?window.salaryFormLeave?.():null;
    entryInfo.textContent = [start&&end?start+'–'+end:'',leave?(leave.issue||('Списание из банка · '+qty(leave.debit.hours)+' ч')):'',
      overnight ? 'Окончание на следующий день' : '',
      hours > 0 ? 'Ночная часть интервала · ' + qty(hours) + ' ч' : ''].filter(Boolean).join(' · ');
  }

  function calendarMarks(month, date) {
    const marks = [];
    const shifts = month?.vacationDates?.[date] ? [] : month?.shiftCalendar?.[date] || [];
    for (const type of shifts) {
      marks.push(type === 'night' ? ['moon','Ночь','Ночная смена']
        : type === 'short' ? ['sun','5/2','Пятидневка'] : ['sun','День','Дневная смена']);
    }
    const events = (month?.entries || []).filter(entry => entry.date === date);
    const kinds = {
      weekend: ['wallet','За оплату','Выходной · оплата'], overtime: ['extra','Сверх','Сверхурочные · оплата'],
      compEarn: ['earn','За отгул','Выходной · в банк отгулов'], overtimeComp: ['extra','Сверх +','Сверхурочные · в банк отгулов'],
      compUse: ['used','Отгул','Отгул использован'], basePlus: ['plus','Часы +','Добавлены тарифные часы'],
      baseMinus: ['leave','Часы −','Неоплачиваемое отсутствие'], note: ['document','Запись','Заметка']
    };
    for (const kind of new Set(events.map(entry => entry.type))) marks.push(kinds[kind] || ['document','Запись','Запись журнала']);
    if (month?.pendingWork?.some(entry => entry.date === date)) marks.push(['clock','В работе','Незавершённый выход']);
    if (month?.vacationDates?.[date]) marks.push(['vacation','Отпуск','Отпуск']);
    return marks;
  }

  const dayCard=document.createElement('section');
  dayCard.className='st-card st-selected';
  const actions=document.createElement('details');
  actions.innerHTML='<summary>Детали и действия</summary>';
  el('scDate').before(dayCard,actions);
  const dayTitle=el('scDate');
  dayCard.append(dayTitle);
  const dayInfo=document.createElement('div');
  dayCard.append(dayInfo);
  dayCard.append(actions);
  const help=oldCalendar.querySelector(':scope > details');
  if(help)actions.append(help);
  const restNote=document.createElement('div');
  restNote.className='st-rest-note';
  restNote.textContent='Выходной · светлый фон по графику. Полоска — исходный выходной.';
  el('stCalendarLegend').before(restNote,dayCard);
  actions.append(el('scTypes'),el('scSchedule'),el('scVacation'),el('scVacationHelp'));
  function selectedDay(month,date){
    const status=month.vacationDates?.[date]?'Отпуск':month.scheduledDaysOff?.[date]?'Выходной':
      (month.shiftCalendar?.[date]||[]).map(k=>k==='night'?'Ночь':k==='short'?'5/2':'День').join(', ')||'Не заполнено';
    dayTitle.textContent=new Date(date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+' · выбранная дата';
    dayInfo.textContent=window.salaryShiftDetails(month,date).join(' · ') || 'По графику — '+status;

    const pending = month.pendingWork?.find(item=>item.date===date);
    if (pending) {
      const line = document.createElement('p');
      line.textContent = (document.body.dataset.salaryMode==='plan'?'Плановый выход':'Вы в работе')+' · '+window.salaryWorkLabel(pending.type)+' · вход '+pending.start;
      dayInfo.append(line);
      action(dayInfo,'Завершить выход',()=>window.salaryResumeWork(date,true));
    }
    for(const e of (month.entries||[]).filter(e=>e.date===date)){
      const line=document.createElement('p');
      const name=calendarMarks({entries:[e]},date)[0][2];
      const night=e.start && e.end ? window.salaryNightInterval?.(e.start,e.end)||0 : 0;
      line.textContent=name+(e.start && e.end?' · '+eventInterval(e)+' · '+Math.round(e.actualHours*60)+' мин · '+(['compEarn','compUse','overtimeComp'].includes(e.type)?'Банк':'К оплате')+' '+hoursText(e.paidHours)+(night?' · Интервал 22–06 '+Math.round(night*60)+' мин':''):'');
      if(e.type==='compUse'&&e.start&&e.end){
        const detail=window.salaryLeaveMinutes(month,e);
        if(detail){
          line.append(' · Обед '+Math.round(detail.actual*60-detail.minutes)+' мин · Рабочее время '+detail.minutes+' мин');
          if(detail.kind==='night')line.append(' · Ночные по смене без обеда '+hoursText(window.salaryNightInterval(e.start,e.end,true)));
        }
      }
      dayInfo.append(line);
      const conflict=window.salaryLeaveProblem(month,e,e.id);
      if(conflict){
        line.append(' ⚠ '+conflict+' Запись сохранена без изменений.');
        action(line,'Проверить запись',async()=>{
          if(await window.stAsk('Проверьте время и списание. Изменения вступят в силу после сохранения записи.','Открыть корректировку?','Открыть'))editEntry(e.id);
        });
      }
    }
  }
  function calendarCell(button, month, date) {
    if (!button.dataset.date) button.dataset.date = date;
    const marks = calendarMarks(month, date);
    const off=month?.scheduledDaysOff?.[date] && !month?.vacationDates?.[date];
    const extra=month?.entries?.find(e=>e.date===date && ['weekend','compEarn'].includes(e.type));
    const tone=month?.vacationDates?.[date]?'vacation':extra?.type ||
      (off?'off':marks.some(([k])=>k==='moon')?'night':marks.some(([k])=>k==='sun')?'day':null);
    if(tone){
      button.dataset.tone=tone;
      button.style.setProperty('--tile','var(--'+tone+')');
      button.style.setProperty('--ink','var(--ink-'+tone+')');
    }else delete button.dataset.tone;
    button.dataset.rest=off ? (extra?.type || 'off') : '';
    const day = Number(date.slice(-2));
    button.replaceChildren();
    const number = document.createElement('span');
    number.className = 'st-day-number';
    number.textContent = day;
    button.append(number);
    if(off && !marks.length) {
      const label=document.createElement('span');
      label.textContent='Вых.';
      button.append(label);
    }
    button.classList.toggle('st-night-day', marks.some(([kind]) => kind === 'moon'));
    button.classList.toggle('st-working-day', marks.some(([kind]) => kind === 'sun'));
    button.classList.toggle('st-vacation-day', marks.some(([kind]) => kind === 'vacation'));
    for (const [kind, short] of marks) {
      const badge = document.createElement('span'), name = document.createElement('span');
      badge.className = 'st-day-mark st-day-' + kind;
      badge.innerHTML = icon(kind);
      if(short==='Сверх')badge.dataset.overtime='';
      name.textContent = short;
      badge.append(name);
      button.append(badge);
    }
    button.setAttribute('aria-label', [fmtDate(date), ...(off?["Штатный выходной"]:[]), ...marks.map(([, , title]) => title)].join(', '));
  }

  const legend = [['sun','День'],['moon','Ночь'],['wallet','За оплату'],['earn','За отгул'],['extra','Сверхурочные'],['used','Отгул'],['vacation','Отпуск']];
  for (const [kind, title] of legend) {
    const badge = document.createElement('span');
    badge.innerHTML = icon(kind);
    badge.append(title);
    el('stCalendarLegend').append(badge);
  }

  const refCard=document.createElement('section');
  refCard.className='st-card st-selected';
  refCard.innerHTML='<b></b><div></div><button type="button" class="st-outline" data-route="journal">Журнал Факта · только просмотр</button>';
  el('factCalendar').append(refCard);
  let referenceDate;
  function referenceSchedule(view) {
    const target = el('stReferenceSchedule');
    target.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = 'График Факта · для справки';
    const grid = document.createElement('div');
    grid.className = 'st-reference-grid';
    target.append(title, grid);
    const [year, month] = view.month.split('-').map(Number);
    for (const d of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) {
      const name = document.createElement('small');
      name.textContent = d;
      grid.append(name);
    }
    const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    for (let i = 0; i < offset; ++i) grid.append(document.createElement('span'));
    for (let day = 1; day <= new Date(year, month, 0).getDate(); ++day) {
      const date = view.month + '-' + String(day).padStart(2, '0');
      const button = document.createElement('button');
      button.className = 'sc-cell';
      button.type = 'button';
      calendarCell(button, view.factMonth, date);
      function describe(){
        referenceDate=date;
        refCard.querySelector('b').textContent=fmtDate(date)+' · Факт, справочно';
        const info=refCard.querySelector('div');
        const base=view.factMonth?.vacationDates?.[date]?'Отпуск':view.factMonth?.scheduledDaysOff?.[date]?'Выходной':window.salaryShiftDetails(view.factMonth||{},date).join(' · ')||'Не заполнено';
        info.textContent='По графику — '+base;
        for(const entry of view.factMonth?.entries?.filter(e=>e.date===date)||[]){
          const line=document.createElement('p');
          line.textContent=calendarMarks({entries:[entry]},date)[0][2]+' · '+eventInterval(entry);
          info.append(line);
        }
      }
      if(date===(referenceDate?.startsWith(view.month+'-')?referenceDate:view.month+'-01'))describe();
      button.onclick = () => {
        describe();
        el('stDayReferenceTitle').textContent = fmtDate(date);
        const panel = el('stDayReferenceBody');
        panel.replaceChildren();
        const descriptions = [...window.salaryShiftDetails(view.factMonth||{},date),...calendarMarks({...view.factMonth,shiftCalendar:{}},date).map(([, , title]) => title)];
        if(view.factMonth?.scheduledDaysOff?.[date])descriptions.unshift('По графику — выходной');
        for (const entry of view.factMonth?.entries?.filter(row => row.date === date) ?? []) {
          const interval = eventInterval(entry);
          if (interval !== '—') descriptions.push((typeLabels[entry.type] ?? entry.type) + ' · ' + interval);
          if (entry.comment) descriptions.push(entry.comment);
        }
        for (const label of descriptions.length ? descriptions : ['За этот день записей нет.']) {
          const p = document.createElement('p');
          p.textContent = label;
          panel.append(p);
        }
        el('stDayReference').showModal();
      };
      grid.append(button);
    }
  }

  function eventInterval(entry) {
    return entry.start || entry.end
      ? (entry.start || '—') + '–' + (entry.end || '—') + (entry.end && entry.start && entry.end < entry.start ? ' (+1 день)' : '')
      : '—';
  }

  function journalCards(entries) {
    const lookup = new Map(entries.map(entry => [entry.id, entry]));
    for (const row of legacyLedger.rows) {
      if (row.dataset.stEnhanced || row.cells.length < 8) continue;
      const edit = row.querySelector('[data-edit]'), remove = row.querySelector('[data-delete]');
      const entry = lookup.get(edit?.dataset.edit);
      if (!entry) continue;
      row.dataset.stEnhanced = 'true';
      row.classList.add('st-record');
      const [date, type, time, actual, paid, impact, comment, actions] = row.cells;
      date.classList.add('st-record-date');
      type.classList.add('st-record-type');
      const labels = [[time,'Время'], [actual,'Факт'], [paid,'К учёту'], [impact,'Вклад']];
      for (const [cell, label] of labels) cell.dataset.label = label;
      time.textContent = eventInterval(entry);
      paid.textContent = entry.type === 'note' ? '—' : hoursText(entry.paidHours);
      if (!entry.comment) comment.hidden = true;
      comment.classList.add('st-record-comment');
      if (entry.type === 'compUse' || entry.type === 'compEarn' || entry.type === 'overtimeComp') paid.dataset.label = 'К учёту банка';
      const night = window.salaryNightInterval?.(entry.start, entry.end) ?? 0;
      const contribution = entryContribution(entry);
      const details = [];
      if (night > 0) details.push('Ночная часть · ' + qty(night) + ' ч');
      if (contribution.compEarn || contribution.compUsed) {
        details.push('Банк · ' + (contribution.compEarn ? '+' + qty(contribution.compEarn) : '−' + qty(contribution.compUsed)) + ' ч');
      }
      if (details.length) {
        const note = document.createElement('td');
        note.className = 'st-record-note';
        note.textContent = details.join(' · ');
        actions.before(note);
      }
      actions.classList.add('st-record-actions');
      edit.innerHTML = icon('edit');
      edit.setAttribute('aria-label', 'Редактировать запись от ' + date.textContent);
      remove.innerHTML = icon('trash');
      remove.setAttribute('aria-label', 'Удалить запись от ' + date.textContent);
    }
  }

  function referenceJournal(view) {
    const target = el('stReferenceJournal');
    target.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = 'Журнал Факта · для справки';
    target.append(title);
    for (const entry of view.factMonth?.entries ?? []) {
      target.append(infoRow(fmtDate(entry.date) + ' · ' + (typeLabels[entry.type] ?? entry.type), eventInterval(entry)));
    }
    if (!view.factMonth?.entries?.length) target.append(infoRow('За этот месяц записей нет.', ''));
  }

  function infoRow(label, value, hint, className = '') {
    const row = document.createElement('div'), name = document.createElement('span'), data = document.createElement('b');
    row.className = 'st-info-row ' + className;
    name.textContent = label;
    data.textContent = value;
    if (hint) {
      const small = document.createElement('small');
      small.textContent = hint;
      name.append(small);
    }
    row.append(name, data);
    return row;
  }

  const moneyText = v => v == null ? '—' : money(v);

  function shownOfficial(view, key) {
    if (view.official[key]) {
      const record = view.official[key];
      return [record.value, record.source === 'official' ? 'Официально' : 'Предварительно'];
    }
    if (view.derived[key] !== undefined) return [view.derived[key], 'Расчётный'];
    return [undefined, 'Нет данных'];
  }

  function calculatedMonth(month, key) {
    if (!month) return {};
    const entries = month.entries ?? [];
    const p = effectiveParams({...defaults, ...month.params,
      vacationPayNet: month.vacationPayment?.net ?? month.params.vacationPayNet}, entries, month,
    {months: app.months, monthKey: key});
    const result = calculate(p);
    const empty = !entries.length && !p.baseHours && !p.weekendHours && !p.overtimeHours && !p.nightHoursActual
      && !p.holidayBonus && !p.mealCount && !result.vacationPayNet && !result.mealSubsidy && !result.mealDeduction;
    const data = {...p, ...result, paidTotal: p.baseHours + p.weekendHours + p.overtimeHours};
    return {data, entries, empty};
  }

  function paintHome(view, calc) {
    const official = view.mode === 'payroll';
    const pending = el('stPendingWork');
    pending.replaceChildren();
    const items = official ? [] : Object.values(app.months).flatMap(month => month.pendingWork || []);
    pending.hidden = !items.length;
    if (items.length) {
      const title = document.createElement('h3');
      title.textContent = view.mode === 'plan' ? 'Плановый выход' : 'Вы в работе';
      pending.append(title);
      for (const item of items.sort((a,b)=>a.date.localeCompare(b.date))) {
        const row = document.createElement('div');
        const text = document.createElement('p');
        text.textContent = [item.date.split('-').reverse().join('.'),window.salaryWorkLabel(item.type),'Вход '+item.start].join(' · ');
        row.append(text);
        action(row,'Редактировать',()=>window.salaryResumeWork(item.date,false)).className = 'st-button';
        action(row,'Завершить выход',()=>window.salaryResumeWork(item.date,true)).className = 'st-button st-primary';
        pending.append(row);
      }
    }
    const record = key => official ? shownOfficial(view, key) : [calc.empty ? undefined : calc.data?.[key], ''];
    const [total, status] = record('totalInHand');
    el('stHomeSource').textContent = official ? 'Расчётка' : view.mode === 'plan' ? 'Прогноз по плану' : 'Расчёт по факту';
    if(!official)el('stHomeSource').textContent+=' · '+(app.months[view.month]?.useShiftCalendar?'По графику':'Вручную');
    el('stHomeTotal').textContent = moneyText(total);
    el('stHomeTotalStatus').textContent = status || (calc.empty ? 'За этот месяц пока нет начислений.' : '');
    const all = el('stHomeAll');
    all.replaceChildren();
    for (const [key, label] of Object.entries(resultFields)) {
      const [value, hint] = record(key);
      if (key === 'vacationPayNet' && (value === undefined || value === 0)) continue;
      all.append(infoRow(label, moneyText(value), hint));
    }
    const [officialHours] = record('totalHours');
    const completed = app.months[view.month]?.entries || [];
    function workedHours(field, types) {
      if (official) return view.official[field]?.source === 'official' ? view.official[field].value : undefined;
      let total = 0;
      for (const row of completed) {
        if (!types.includes(row.type)) continue;
        if (row.actualHours != null && Number.isFinite(Number(row.actualHours))) total += Number(row.actualHours);
        else if (row.start && row.end) total += durationHours(row.start,row.end);
        else return undefined;
      }
      return total;
    }
    el('stHomeHours').textContent = hoursText(official ? officialHours : calc.empty ? undefined : calc.data?.paidTotal);
    el('stHomeWeekend').textContent = hoursText(workedHours('weekendHours',['weekend','compEarn']));
    el('stHomeBank').textContent = hoursText(official ? undefined : calc.data?.compBalance);
    el('stHomeOvertime').textContent = hoursText(workedHours('overtimeHours',['overtime','overtimeComp']));
    el('stHomeEntry').hidden = official;
  }

  function paintTotals(view, calc) {
    const official = view.mode === 'payroll';
    moneyPanel.replaceChildren();
    hoursPanel.replaceChildren();
    const deductible = new Set(['tax','advance','mealDeduction','otherDeduction']);
    for (const [key, label] of moneyRows) {
      const [value, hint] = official ? shownOfficial(view, key) : [calc.empty ? undefined : calc.data?.[key], ''];
      if (!official && (key === 'otherIncome' || key === 'otherDeduction')) continue;
      const strong = ['gross','payNow','totalInHand'].includes(key) ? 'st-totals-line' : '';
      const amount = value === undefined ? '—' : deductible.has(key) && value > 0 ? '−' + money(value) : money(value);
      moneyPanel.append(infoRow(label, amount, hint, strong));
    }
    const aggregateWork = aggregate(calc.entries ?? []);
    const hand = calc.data?.payrollHours;
    const sources = {
      baseHours: app.months[view.month]?.useShiftCalendar ? 'Календарь с корректировками' : 'Ручные часы с корректировками',
      weekendHours: !hand && aggregateWork.weekendCount > 0 ? 'Журнал' : 'Ручной итог',
      totalHours: 'Обычные + выходные',
      overtimeHours: !hand && aggregateWork.overtimeCount > 0 ? 'Журнал' : 'Ручной итог',
      nightHours: (calc.data?.nightAutoV45 ?? (view.month >= browserMonth())) ? 'Автоматически' : 'Ручной итог',
      paidTotal: 'Тарифные + сверхурочные'
    };
    for (const [key, label] of workHours) {
      let value, hint;
      if (official && key === 'paidTotal') {
        const a = view.official.totalHours, b = view.official.overtimeHours;
        if (a?.source === 'official' && b?.source === 'official') value = a.value + b.value;
        hint = value == null ? 'Нужны официальные тарифные и сверхурочные часы' : 'Расчётный';
      } else if (official) {
        [value, hint] = shownOfficial(view, key);
      } else {
        value = calc.empty ? undefined : calc.data?.[key];
        hint = sources[key];
        if(!calc.empty && (key==='baseHours'||key==='nightHours')){
          const m=app.months[view.month];
          const auto=effectiveParams({...defaults,...m.params,nightAutoV45:true},m.entries,{...m,useShiftCalendar:true},{months:app.months,monthKey:view.month});
          const field=key==='baseHours'?'baseHours':'nightHoursActual';
          hint+=' · По графику с журналом '+hoursText(auto[field])+' · Вручную '+hoursText(m.params[field]);
        }
        if(['weekendHours','overtimeHours'].includes(key)){
          const kind=key==='weekendHours'?'weekend':'overtime';
          const rows=(calc.entries||[]).filter(e=>e.type===kind);
          const minutes=rows.reduce((n,e)=>n+Math.round((e.actualHours??durationHours(e.start,e.end))*60),0);
          const manual=app.months[view.month]?.params?.[key];
          hint+=' · Факт '+(rows.length?minutes+' мин':'—')+' · Авто '+(rows.length?hoursText(aggregateWork[kind]):'—')+' · Вручную '+hoursText(manual);
        }
      }
      hoursPanel.append(infoRow(label, hoursText(value), hint));
    }
    if (!official) hoursPanel.append(infoRow('Ночные · правило', '22:00–06:00', 'Перерыв штатной ночной смены 23:00–23:30'));
    hoursAdjust.hidden = official;
  }

  function paintMeals(view, calc) {
    const official = view.mode === 'payroll';
    meals.hidden = official;
    mealSummary.replaceChildren();
    if (official) {
      for (const [key, label] of [['mealSubsidy','Месячная дотация'],['mealDeduction','Месячное удержание']]) {
        const [value, hint] = shownOfficial(view, key);
        mealSummary.append(infoRow(label, moneyText(value), hint));
      }
      mealSummary.append(linkButton('Редактировать суммы по расчётке','edit-official'));
      return;
    }
    const p = calc.data ?? {};
    const n = num(p.mealCount), deduction = num(p.mealDeduction), subsidy = num(p.mealSubsidy);
    const own = round2(deduction - subsidy);
    for (const [title, value] of [['Месячная дотация',subsidy],['Месячное удержание',deduction],
      ['Средняя собственная часть', n ? own / n : undefined],['Общие расходы до НДФЛ',own]]) {
      mealSummary.append(infoRow(title, moneyText(value)));
    }
  }

  function linkButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'st-outline';
    button.dataset.action = action;
    button.textContent = label;
    return button;
  }

  function paintBank(view, calc) {
    const target = el('stBankMount');
    target.replaceChildren();
    const display = document.createElement('div');
    display.className = 'st-card st-pad';
    target.append(display);
    let entries = calc.entries ?? [];
    let initial = calc.data?.compStartBalance;
    let final = calc.data?.compBalance;
    if (view.mode === 'payroll') {
      const source = view.factMonth;
      entries = source?.entries ?? [];
      initial = source?.params?.compStartBalance;
      final = source ? effectiveParams({...defaults, ...source.params}, entries, source, {months:{[view.month]:source},monthKey:view.month}).compBalance : undefined;
      display.append(infoRow('Источник', 'Банк Факта'));
    }
    const amounts = aggregate(entries);
    for (const [title, value] of [['На начало месяца',initial],['Заработано',amounts.compEarn],
      ['Использовано',amounts.compUsed],['На конец месяца',final]]) display.append(infoRow(title, hoursText(value)));
    const rawDebit=entries.reduce((sum,row)=>sum+entryContribution(row).compUsed,0);
    const normMinutes=Math.round((amounts.compUsed-rawDebit)*60);
    if(normMinutes>0)display.append(infoRow('До нормы полностью покрытых смен','+'+normMinutes+' мин к списанию'));
    const heading = document.createElement('h3');
    heading.textContent = 'Движение отгулов';
    target.append(heading);
    for (const entry of entries) {
      const {compEarn,compUsed} = entryContribution(entry);
      if (!compEarn && !compUsed) continue;
      target.append(infoRow(fmtDate(entry.date) + ' · ' + (typeLabels[entry.type] ?? entry.type),
        (compEarn ? '+' : '−') + hoursText(compEarn || compUsed), eventInterval(entry)));
    }
    if (target.children.length === 2) target.append(infoRow('В этом месяце движений нет.', ''));
  }

  function paint() {
    pendingPaint = false;
    const view = window.salaryArchive.readView();
    const official = view.mode === 'payroll';
    if (!official && route.tab === 'official') setRoute('payroll', 'earnings', true);
    const calc = official ? {} : calculatedMonth(app.months[view.month], view.month);
    const monthDate = new Date(view.month + '-15T12:00:00');
    el('stMonthValue').textContent = new Intl.DateTimeFormat('ru-RU', {month:'short', year:'numeric'})
      .format(monthDate).replace(/\s*г\.$/, '');
    const current=app.months[view.month];
    const byCalendar=!!current?.useShiftCalendar;
    for(const button of sources.querySelectorAll('button'))button.setAttribute('aria-pressed',String((button.dataset.calendar==='true')===byCalendar));
    const marked=new Set([...Object.keys(current?.shiftCalendar||{}),...Object.keys(current?.scheduledDaysOff||{}),...Object.keys(current?.vacationDates||{})]);
    const days=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate();
    const warning=byCalendar&&marked.size<days?(marked.size?'График заполнен частично':'График пуст'):'';
    sourceNotice.textContent=(warning?warning+' · ':'')+'Тарифные часы: '+hoursText(calc.data?.baseHours)+(current&&!byCalendar&&Object.keys(current.shiftCalendar||{}).length?' · График заполнен. Используются ручные часы.':'');
    oldCalendar.hidden = official;
    dayCard.hidden=official;refCard.hidden=!official;
    el('officialTime').hidden=!official;
    el('stScheduleTitle').textContent=official?'Рабочее время':'Табель учёта времени';
    el('stScheduleTitle').nextElementSibling.hidden=official;
    const nav=el('stBottom').querySelector('[data-route=schedule]');
    if(nav.dataset.official!==String(official)){
      nav.dataset.official=String(official);nav.innerHTML=icon(official?'clock':'calendar')+'<span>'+(official?'Часы':'График')+'</span>';
      el('factCalendar').open=false;
    }
    if(official)el('manualShortcut').dataset.action='edit-official';else delete el('manualShortcut').dataset.action;
    if(route.screen==='schedule'&&official){
      const fact=calculatedMonth(view.factMonth,view.month).data;
      const list=el('officialHoursList');list.replaceChildren();
      for(const [key,label] of workHours.filter(([key])=>!['paidTotal','totalHours'].includes(key))){
        const [value,status]=shownOfficial(view,key);
        const delta=value==null||fact?.[key]==null?undefined:value-fact[key];
        list.append(infoRow(label,hoursText(value),status+' · Факт '+hoursText(fact?.[key])+' · Разница '+hoursText(delta)));
      }
    }
    el('stCalendarLegend').hidden=official;restNote.hidden=official;
    el('stJournalMount').hidden = official;
    el('stReferenceJournal').hidden = !official;
    el('stJournalEntry').hidden = official;
    el('stPayrollTitle').textContent = route.tab === 'official' ? 'Расчётка' : 'Расчёт';
    el('stEditOfficial').hidden = route.tab === 'official';
    el('stEditOfficial').textContent = official ? 'Редактировать' : 'Заполнить расчётку';
    const currentSettings = route.screen === 'salary-settings' ? formSettings : workSettings;
    if (['salary-settings','hours-settings'].includes(route.screen)) {
      for (const node of currentSettings.children) if (!node.classList.contains('st-official-note')) node.hidden = official;
      let note = currentSettings.querySelector('.st-official-note');
      if (!note) {
        note = document.createElement('p');
        note.className = 'st-official-note';
        note.append('Расчётка хранит свои параметры и часы. ', linkButton('Открыть редактор', 'edit-official'));
        currentSettings.prepend(note);
      }
      note.hidden = !official;
    }
    printOfficial.hidden = !official || !!window.salaryLab?.active;
    printOfficial.disabled = !!window.salaryLab?.active;
    if (route.screen === 'home') paintHome(view, calc);
    if (route.screen === 'schedule' && official) referenceSchedule(view);
    if (route.screen === 'journal') {
      if (official) referenceJournal(view);
      else journalCards(calc.entries ?? []);
    }
    if (route.screen === 'payroll' && route.tab !== 'official') {
      if (route.tab === 'comparison') window.salaryArchive.refreshComparison?.();
      else paintTotals(view, calc);
    }
    if (route.screen === 'meals') paintMeals(view, calc);
    if (route.screen === 'bank') paintBank(view, calc);
    legacyForecast.hidden = official;
    let forecastNote = forecastMount.querySelector('.st-official-note');
    if (!forecastNote) {
      forecastNote = document.createElement('p');
      forecastNote.className = 'st-official-note';
      forecastNote.append('Прогноз доступен в Плане и Факте. ', linkButton('Открыть Факт','open-fact'));
      forecastMount.append(forecastNote);
    }
    forecastNote.hidden = !official;
    paintEntryPreview();
    if (window.salaryModules.redesign === 'ready') document.documentElement.dataset.salaryReady = '1';
  }

  function queuePaint() {
    if (pendingPaint) return;
    pendingPaint = true;
    queueMicrotask(paint);
  }

  function printPayslip() {
    if(window.salaryLab?.active)return;
    const view = window.salaryArchive.readView();
    if (view.mode !== 'payroll') return;
    const report = el('printReport');
    const heading = document.createElement('h1');
    heading.textContent = 'Расчётка · ' + monthTitle(view.month);
    const table = document.createElement('table'), body = table.createTBody();
    for (const [key, label] of [...workHours, ...moneyRows]) {
      const [amount, status] = shownOfficial(view, key);
      if (amount === undefined) continue;
      const row = body.insertRow();
      row.insertCell().textContent = label;
      row.insertCell().textContent = workHours.some(([id]) => id === key) ? hoursText(amount) : moneyText(amount);
      row.insertCell().textContent = status;
    }
    report.replaceChildren(heading, table);
    if (window.AndroidBridge?.printPage) window.AndroidBridge.printPage();
    else window.print();
  }

  frame.addEventListener('click', event => {
    const control = event.target.closest('button');
    if (!control) return;
    const action = control.dataset.action;
    if (action === 'close-dialog') control.closest('dialog').close();
    else if (action === 'new-entry') openEntry();
    else if (action === 'open-fact') el('salaryActual').click();
    else if (action === 'edit-official') {
      if (window.salaryArchive.readView().mode !== 'payroll') el('salaryPayroll').click();
      if (window.salaryArchive.readView().mode === 'payroll') setRoute('payroll', 'official');
    } else if (control.dataset.mealStep) {
      const current = num(countField.value);
      countField.value = Math.max(0, Math.min(1e6, Math.floor(current + Number(control.dataset.mealStep))));
      countField.dispatchEvent(new Event('input', {bubbles: true}));
    } else if (control.dataset.route) setRoute(control.dataset.route, control.dataset.tab);
    else if (control.dataset.tab) setRoute('payroll', control.dataset.tab, true);
  });

  printOfficial.addEventListener('click', printPayslip);
  document.addEventListener('change', queuePaint);
  document.addEventListener('input', queuePaint);
  window.addEventListener('popstate', event => {
    route = savedRoute(event.state);
    if (entryDialog.open) entryDialog.close();
    navigateView();
    window.scrollTo(0,0);
  });
  let restingHeight = window.visualViewport?.height ?? window.innerHeight;
  function updateKeyboard() {
    const typing = document.activeElement?.matches('input:not([type=checkbox]):not([type=month]):not([type=date]),textarea');
    const height = window.visualViewport?.height ?? window.innerHeight;
    if (!typing) restingHeight = height;
    frame.classList.toggle('st-keyboard', !!typing && Math.max(restingHeight, window.innerHeight) - height > 120);
  }
  window.visualViewport?.addEventListener('resize', updateKeyboard);
  window.addEventListener('resize', updateKeyboard);
  document.addEventListener('focusin', updateKeyboard);
  document.addEventListener('focusout', () => frame.classList.remove('st-keyboard'));
  const observer = new MutationObserver(records=>{
    if(records.some(r=>r.attributeName==='data-salary-mode'))applyTheme();
    queuePaint();
  });
  observer.observe(document.body, {attributes: true, attributeFilter: ['data-salary-mode']});
  for (const node of [el('totalInHand'), legacyLedger, el('salaryPayrollStatus'), el('mealOwnPart')]) {
    observer.observe(node, {childList:true, subtree:true, characterData:true});
  }

  const previousRender = render;
  render = function() {
    previousRender();
    queuePaint();
  };

  window.salaryRedesign = {back, calendarCell, selectedDay, openEntry, closeEntry: () => entryDialog.close()};

  const initialDate=dayTitle.textContent.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if(initialDate)selectedDay(app.months[currentMonth],initialDate.slice(1).reverse().join('-'));
  for (const cell of oldCalendar.querySelectorAll('#scGrid button[data-date]')) {
    calendarCell(cell, app.months[currentMonth], cell.dataset.date);
  }

  // Original controls may still be referenced by the render and print paths.
  // Keep them connected after moving their live views to the new screens.
  document.body.classList.add('st-redesign');
  for (const legacy of [oldHeader, legacyMain, legacyHero, wrap.querySelector('.monthbar'), wrap.querySelector('.footer')]) {
    if (legacy) legacy.hidden = true;
  }
  const sheetRoot = el('salaryPayrollPanel');
  sheetRoot.classList.add('st-official-panel');
  navigateView();
})();

    if (!window.salaryRedesign) throw new Error('Incomplete startup');
    window.salaryModules.redesign = 'ready';
  } catch (error) {
    window.salaryModules.failed = 'redesign';
    const retry = document.createElement('button');
    retry.textContent = 'Ошибка загрузки. Открыть заново';
    retry.onclick = () => location.reload();
    document.body.replaceChildren(retry);
    throw error;
  }
}
