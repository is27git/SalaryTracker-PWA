// One installation per document, including all independent legacy closures.
window.salaryModules ??= Object.create(null);
if (!window.salaryModules.night_patch && !window.salaryModules.failed) {
  window.salaryModules.night_patch = 'loading';
  try {
(() => {
  if (window.__salaryNightV46) return;
  window.__salaryNightV46 = true;

  const FULL_NIGHT_PAID = 7.5;
  const DAY_MINUTES = 1440;
  const REGULAR_BREAK_TEXT = 'штатная ночь 19:00–07:00; доплата 22:00–06:00 минус обед 23:00–23:30';

  function clockMin(v) {
    const s = typeof normalizeClockValue === 'function' ? normalizeClockValue(v) : String(v || '');
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)) return null;
    const [h,m] = s.split(':').map(Number);
    return h * 60 + m;
  }

  function clockInterval(start, end) {
    const from = clockMin(start), to = clockMin(end);
    if (from === null || to === null || from === to) return null;
    return [from, to < from ? to + DAY_MINUTES : to];
  }

  function dateOffset(date) {
    return Date.parse(date + 'T00:00:00Z') / 60000;
  }

  function datedIntervals(entries, accepts, shiftDated = false) {
    const ranges = [];
    for (const entry of entries) {
      if (!accepts(entry)) continue;
      const time = clockInterval(entry.start, entry.end);
      const day = dateOffset(entry.date);
      if (!time || !Number.isFinite(day)) continue;
      // Morning leave is recorded against the date the regular shift started.
      const offset = shiftDated && time[0] < 420 ? day + DAY_MINUTES : day;
      ranges.push(time.map(minute => offset + minute));
    }
    return ranges;
  }

  function mergeIntervals(ranges) {
    const merged = [];
    for (const [start, end] of [...ranges].sort(([a], [b]) => a - b)) {
      const last = merged.at(-1);
      if (last && start <= last[1]) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
    }
    return merged;
  }

  function nightIntervals([start, end], regularBreak = false) {
    const result = [];
    const windows = regularBreak ? [[1320, 1380], [1410, 1800]] : [[1320, 1800]];
    const first = Math.floor(start / DAY_MINUTES) * DAY_MINUTES - DAY_MINUTES;
    for (let day = first; day + 1320 < end; day += DAY_MINUTES) {
      for (const [lo, hi] of windows) {
        const from = Math.max(start, day + lo), to = Math.min(end, day + hi);
        if (from < to) result.push([from, to]);
      }
    }
    return result;
  }

  window.salaryNightInterval = (start, end, regularBreak = false) => {
    const range = clockInterval(start, end);
    return range ? duration(nightIntervals(range,regularBreak)) : 0;
  };

  function duration(ranges) {
    return ranges.reduce((minutes, [start, end]) => minutes + end - start, 0) / 60;
  }

  function subtractIntervals(ranges, sortedCuts) {
    const result = [];
    for (const [from, end] of ranges) {
      let start = from;
      for (const [x, y] of sortedCuts) {
        if (y <= start) continue;
        if (x >= end) break;
        if (start < x) result.push([start, x]);
        start = y;
        if (start >= end) break;
      }
      if (start < end) result.push([start, end]);
    }
    return result;
  }

  function isPaidExtra(entry) {
    return entry.type === 'weekend' || entry.type === 'overtime';
  }

  function nightCoverage(entries, calendar) {
    const extra = mergeIntervals(datedIntervals(entries, isPaidExtra).flatMap(range => nightIntervals(range)));
    const leave = mergeIntervals(datedIntervals(entries, entry => entry.type === 'compUse', !!calendar));
    const regular = mergeIntervals((calendar?.nightDates ?? []).flatMap(date => {
      const day = dateOffset(date);
      return nightIntervals([day + 1140, day + 1860], true);
    }));
    return {extra, leave, regular, worked: subtractIntervals(regular, leave)};
  }

  function priorNightCoverage(month, context) {
    const {months, monthKey} = context ?? {months: app.months, monthKey: currentMonth};
    if (month !== months[monthKey]) return [];
    const previous = months[prevMonthKey(monthKey)];
    if (!previous) return [];
    const boundary = dateOffset(monthKey + '-01');
    const {extra, worked} = nightCoverage(previous.entries || [], calendarFor(previous));
    return mergeIntervals([...extra, ...worked].filter(([, end]) => end > boundary));
  }

  function nightTotals(params, entries, calendar, month, context) {
    const shifts = calendar?.nights ?? Math.max(0, num(params.nightShifts));
    const base = shifts * FULL_NIGHT_PAID;
    const {extra, leave, worked} = nightCoverage(entries, calendar);
    const reduction = calendar
      ? Math.max(0, base - duration(worked))
      : Math.min(base, duration(leave.flatMap(range => nightIntervals(range, true))));
    // Only the additional minutes outside work already credited are payable here.
    const alreadyWorked = mergeIntervals([...worked, ...priorNightCoverage(month, context)]);
    const extraHours = duration(subtractIntervals(extra, alreadyWorked));
    return {base, reduction, extra: extraHours, hours: base - reduction + extraHours};
  }

  const nightAuto = (params, key = currentMonth) => params.nightAutoV45 ?? (key >= browserMonth());
  const calendarFor = month => month?.useShiftCalendar ? window.salaryShiftTotals?.(month) : null;

  if (typeof defaults !== 'undefined') defaults.nightHoursPerShift = FULL_NIGHT_PAID;
  const prevEnsureMonth = ensureMonth;
  ensureMonth = function(key) {
    const existed = !!app.months[key];
    const month = prevEnsureMonth(key);
    if (!existed) {
      month.useShiftCalendar = true;
      month.params.nightAutoV45 = true;
      month.params.nightHoursPerShift = FULL_NIGHT_PAID;
    }
    return month;
  };

  const actualInput = el('nightHoursActual');
  const perShiftInput = el('nightHoursPerShift');
  const shiftsInput = el('nightShifts');
  if (perShiftInput) {
    perShiftInput.value = '7,5';
    perShiftInput.readOnly = true;
    const label = perShiftInput.closest('label');
    const spans = label ? label.querySelectorAll('.label span') : [];
    if (spans[0]) spans[0].textContent = 'Оплачиваемых ночных часов за штатную ночь';
    if (spans[1]) spans[1].textContent = REGULAR_BREAK_TEXT;
    else if (label && label.querySelector('.label')) {
      const hint = document.createElement('span'); hint.className='hint'; hint.textContent=REGULAR_BREAK_TEXT; label.querySelector('.label').appendChild(hint);
    }
  }
  if (actualInput) {
    const label = actualInput.closest('label');
    const spans = label ? label.querySelectorAll('.label span') : [];
    if (spans[0]) spans[0].textContent = 'Ночных часов всего';
    const formula = 'авто: смены × 7,5 + оплаченные выходы и сверхурочные − ночной отгул';
    if (spans[1]) spans[1].textContent = formula;
    else if (label && label.querySelector('.label')) {
      const hint = document.createElement('span'); hint.className='hint'; hint.textContent=formula; label.querySelector('.label').appendChild(hint);
    }
    if (!el('nightAutoToggle')) {
      const autoLabel = document.createElement('label');
      autoLabel.innerHTML = '<div class="label"><span>Авторасчёт ночных</span><span class="hint">отдельно от календаря и ручных часов выходных и сверхурочных</span></div><select id="nightAutoToggle"><option value="1">Включён</option><option value="0">Ручной режим</option></select>';
      label.insertAdjacentElement('afterend', autoLabel);
    }
  }

  const stats = document.querySelector('.ledger-stats');
  if (stats && !el('logNightBase')) {
    stats.insertAdjacentHTML('beforeend', '<div class="stat"><span>Ночные по графику</span><b id="logNightBase">0 ч</b></div><div class="stat"><span>Ночные за дополнительные выходы</span><b id="logNightWeekend">0 ч</b></div><div class="stat"><span>Ночные снято отгулами</span><b id="logNightReduction">0 ч</b></div>');
  } else if (stats && !el('logNightWeekend')) {
    const baseStat = el('logNightBase')?.closest('.stat');
    if (baseStat) baseStat.insertAdjacentHTML('afterend','<div class="stat"><span>Ночные за дополнительные выходы</span><b id="logNightWeekend">0 ч</b></div>');
  }

  const paidHoursText = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  });
  const decimalText = value => String(value).replace('.', ',');
  const manualHours = el('payrollHours');
  const hourSource = document.createElement('span');
  hourSource.className = 'small';
  manualHours.closest('label').append(hourSource);
  const manualCardHint = manualHours.closest('.card')?.querySelector('.card-head .small');
  if (manualCardHint) manualCardHint.textContent = 'Источники часов указаны в форме';

  const baseEffective = effectiveParams;
  effectiveParams = function(params, entries, month = app.months[currentMonth], context) {
    const calendar = calendarFor(month);
    const p = baseEffective(calendar ? {...params, baseHours: calendar.hours} : params, entries);
    if (calendar) p.nightShifts = calendar.nights;
    if (nightAuto(params, context?.monthKey)) p.nightHoursActual = nightTotals(params, entries, calendar, month, context).hours;
    return p;
  };

  function journalImpact(params, entries, remaining) {
    const sources = aggregate(entries);
    const full = effectiveParams(params, entries);
    const without = effectiveParams(params, remaining);
    if (!params.payrollHours) {
      // Removing the final entry compares against zero from the same journal source.
      const totals = aggregate(remaining);
      if (sources.weekendCount) without.weekendHours = totals.weekend;
      if (sources.overtimeCount) without.overtimeHours = totals.overtime;
    }
    const forecastTax = {taxActual: 0, taxActualV35: 0};
    return round2(calculate(full, forecastTax).totalInHand - calculate(without, forecastTax).totalInHand);
  }
  entryImpact = (entry, params, entries) =>
    journalImpact(params, entries, entries.filter(e => e.id !== entry.id));
  const renderLedgerBeforeNight = renderLedger;
  renderLedger = function(params, entries) {
    renderLedgerBeforeNight(params, entries);
    const impact = journalImpact(params, entries, []);
    const output = el('journalNetImpact');
    output.textContent = (impact >= 0 ? '+' : '') + money(impact);
    if (impact === 0 && entries.length && params.payrollHours) {
      output.append(' · Выходные и сверхурочные заданы вручную. Записи не меняют эти часы.');
    }
    output.className = impact >= 0 ? 'positive' : 'danger';
  };

  const prevReadParams = readParams;
  readParams = function() {
    const p = prevReadParams();
    const month = app.months[currentMonth];
    const old = month?.params;
    p.nightAutoV45 = el('nightAutoToggle').value === '1';
    if (p.nightAutoV45) p.nightHoursActual = old?.nightHoursActual ?? 0;
    if (month?.useShiftCalendar) {
      p.baseHours = old?.baseHours ?? defaults.baseHours;
      p.nightShifts = old?.nightShifts ?? defaults.nightShifts;
    }
    return p;
  };

  const prevWriteParams = writeParams;
  writeParams = function(p) {
    prevWriteParams(p);
    perShiftInput.value = '7,5';
    el('nightAutoToggle').value = nightAuto(p) ? '1' : '0';
    actualInput.readOnly = nightAuto(p);
  };

  const previousRenderPrint = renderPrint;
  renderPrint = function(params, entries, effective, result) {
    previousRenderPrint(params, entries, effective, result);
    const month = app.months[currentMonth];
    const calendar = calendarFor(month);
    const nights = nightTotals(params, entries, calendar, month);
    const auto = nightAuto(params);
    actualInput.readOnly = auto;
    if (auto) actualInput.value = paidHoursText.format(effective.nightHoursActual);
    el('baseHours').readOnly = shiftsInput.readOnly = !!calendar;
    if (calendar) {
      el('baseHours').value = paidHoursText.format(calendar.hours);
      shiftsInput.value = decimalText(calendar.nights);
    }
    const totals = aggregate(entries);
    const source = count => params.payrollHours || !count ? 'вручную' : 'из журнала';
    hourSource.textContent = 'Для начислений · выходные ' + source(totals.weekendCount)
      + ', сверхурочные ' + source(totals.overtimeCount);
    el('logNightBase').textContent = qty(nights.base) + ' ч';
    el('logNightWeekend').textContent = qty(nights.extra) + ' ч';
    el('logNightReduction').textContent = nights.reduction ? '−' + qty(nights.reduction) + ' ч' : '0 ч';
    const paid = [effective.baseHours, effective.weekendHours, effective.overtimeHours,
      result.nightHours, result.totalHours];
    const ids = ['effectiveBaseHours', 'effectiveWeekendHours', 'effectiveOvertimeHours',
      'nightHoursOut', 'totalHours'];
    const printHours = el('printReport').querySelectorAll('.p-summary .p-box b');
    const printIndexes = [2, 3, 4, 6];
    ids.forEach((id, index) => {
      const value = paidHoursText.format(paid[index]) + ' ч';
      el(id).textContent = value;
      const box = printHours[printIndexes[index]];
      if (box) box.textContent = value;
    });
  };

  el('nightAutoToggle').addEventListener('change', () => {
    const params = ensureMonth(currentMonth).params;
    if (el('nightAutoToggle').value === '0') {
      actualInput.value = decimalText(params.nightHoursActual ?? 0);
    }
    render();
  });
  for (const input of [shiftsInput, perShiftInput]) {
    input.addEventListener('input', event => {
      // The original helper writes to the manual night field whenever shifts change.
      event.stopImmediatePropagation();
      render();
    }, true);
  }

  function appendNightNote() {
    const type = el('entryType').value;
    if (type !== 'compUse' && type !== 'weekend' && type !== 'overtime') return;
    const time = clockInterval(el('entryStart').value, el('entryEnd').value);
    const hours = time ? duration(nightIntervals(time, type === 'compUse')) : 0;
    if (!hours) return;
    el('durationNote').textContent += type === 'compUse'
      ? ' Возможное уменьшение ночных за отгул: ' + qty(hours) + ' ч.'
      : ' Пересечение с ночным временем: ' + qty(hours) + ' ч.';
  }
  const prevUpdateDuration = updateDuration;
  updateDuration = function() { prevUpdateDuration(); appendNightNote(); };
  for (const id of ['entryStart', 'entryEnd']) {
    el(id).addEventListener('input', () => setTimeout(appendNightNote, 0));
  }

  // Keep the paid amount as entered. Auto-filled new records use the original minutes.
  let manualEntryHours;
  const entryHoursInput = el('entryPaidHours');
  entryHoursInput.addEventListener('input', () => { manualEntryHours = entryHoursInput.value; });
  const beforeEntryMode = updateEntryMode;
  updateEntryMode = function(force) {
    beforeEntryMode(force);
    if (manualEntryHours !== undefined) entryHoursInput.value = manualEntryHours;
  };
  for (const id of ['entryStart', 'entryEnd', 'entryType']) {
    el(id).addEventListener(id === 'entryType' ? 'change' : 'input', () => {
      manualEntryHours = undefined;
    }, true);
  }
  const beforeReset = resetEntryForm;
  resetEntryForm = function() {
    manualEntryHours = undefined;
    beforeReset();
  };
  const beforeEdit = editEntry;
  editEntry = function(id) {
    manualEntryHours = undefined;
    beforeEdit(id);
    const entry = ensureMonth(currentMonth).entries.find(row => row.id === id);
    if (entry && isPaidExtra(entry)) {
      manualEntryHours = decimalText(entry.paidHours ?? 0);
      entryHoursInput.value = manualEntryHours;
    }
  };
  const beforeValidate = validateEntry;
  validateEntry = function() {
    const data = beforeValidate();
    if (data && isPaidExtra(data)) {
      const time = clockInterval(data.start, data.end);
      if (time) {
        data.actualHours = (time[1] - time[0]) / 60;
        if (manualEntryHours === undefined) data.paidHours = data.actualHours;
      }
    }
    return data;
  };

  const explanation = document.createElement('div');
  explanation.className = 'verified';
  explanation.id = 'nightAutoExplanation';
  explanation.textContent = 'Ночная доплата действует с 22:00 до 06:00. Штатная ночь даёт 7,5 ч с учётом обеда 23:00–23:30. Выходные и сверхурочные за оплату учитываются по времени пересечения. Использованный ночной отгул уменьшает доплату.';
  const oldExplanation = el('nightAutoExplanation');
  if (oldExplanation) oldExplanation.replaceWith(explanation);
  else document.querySelector('.ledger .body')?.append(explanation);

  const section = el('extraHours')?.closest('.weekend');
  if (!section) return;
  const label = document.createElement('label');
  label.innerHTML = '<input id="extraNightShift" type="checkbox" style="width:auto"> Ночной выход (ориентир с 19:00)';
  el('extraHours').closest('label').after(label);
  const nightHint = document.createElement('small');
  nightHint.id = 'extraNightHint';
  label.after(nightHint);
  const overtime = document.createElement('div');
  overtime.style.marginTop='16px';
  overtime.innerHTML = '<h3>Прогноз сверхурочных за оплату</h3><label>Часов (1–4)<input id="forecastOvertimeHours" type="number" min="1" max="4" step="1" value="1" inputmode="numeric"></label><label>Начало сверхурочных (по желанию)<input id="forecastOvertimeStart" type="time"></label><div id="forecastOvertimeButtons" class="quick-buttons"></div><div class="weekend-result"><span>Добавится на руки</span><strong id="forecastOvertimeResult"></strong></div>';
  section.append(overtime);
  for (let hours=1;hours<=4;hours++) {
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=hours+' ч';
    btn.onclick=()=>{el('forecastOvertimeHours').value=hours;renderForecast();};
    el('forecastOvertimeButtons').append(btn);
  }
  function estimatedNights(hours) {
    // Starting at 19:00, each 24-hour period includes 22:00–06:00.
    return Math.floor(hours/24)*8+Math.max(0,Math.min(hours%24,11)-3);
  }
  function renderForecast() {
    const month=ensureMonth(currentMonth);
    const p = {...effectiveParams(month.params, month.entries || []), taxActual: 0, taxActualV35: 0};
    const baseline = calculate(p).totalInHand;
    function weekendImpact(hours) {
      const night=el('extraNightShift').checked ? estimatedNights(hours) : 0;
      return round2(calculate({...p,weekendHours:num(p.weekendHours)+hours,
        nightHoursActual:num(p.nightHoursActual)+night}).totalInHand-baseline);
    }
    const hours=Math.max(0,num(el('extraHours').value));
    el('extraResult').textContent='+'+money(weekendImpact(hours));
    el('extra12').textContent=money(weekendImpact(12));
    el('extraPerHour').textContent=money(round2(weekendImpact(12)/12));
    el('extraNightHint').textContent=el('extraNightShift').checked
      ? 'Ориентир: '+qty(estimatedNights(hours))+' ночных ч, начало в 19:00, окно 22:00–06:00 без вычета обеда. Итог по факту — в журнале.'
      : '';
    const requested=num(el('forecastOvertimeHours').value);
    const valid=Number.isInteger(requested)&&requested>=1&&requested<=4;
    el('forecastOvertimeHours').setCustomValidity(valid?'':'Укажи целое число от 1 до 4');
    const start = clockMin(el('forecastOvertimeStart').value);
    const night = valid && start !== null ? duration(nightIntervals([start, start + requested * 60])) : 0;
    el('forecastOvertimeResult').textContent=valid
      ? '+'+money(round2(calculate(p, {overtimeHours: num(p.overtimeHours) + requested,
        nightHoursActual: num(p.nightHoursActual) + night}).totalInHand-baseline))
      : 'Выбери 1–4 часа';
  }
  el('extraNightShift').onchange=renderForecast;
  el('forecastOvertimeHours').oninput = el('forecastOvertimeStart').oninput = renderForecast;
  const previousPrint = renderPrint;
  renderPrint = function(...args) { previousPrint(...args); renderForecast(); };
  renderForecast();

  writeParams(ensureMonth(currentMonth).params);
})();

(() => {
  if (document.getElementById('shiftCalendar')) return;
  const kinds = {
    day: ['Д', 'Дневная', '08:00–20:00', 11.2, [[480,690],[740,1200]]],
    night: ['Н', 'Ночная', '19:00–07:00', 11.5, [[1140,1380],[1410,1860]]],
    short: ['8', 'Пятидневка', '08:00–16:50', 8, [[480,690],[740,1010]]]
  };
  const panel = document.createElement('section');
  panel.id = 'shiftCalendar';
  panel.className = 'card';
  panel.style.cssText = 'padding:14px;margin:12px 0';
  const style = document.createElement('style');
  style.textContent = `
    .sc-editor { background:#11263b;color:#f2f8ff;border:1px solid #4a708b;border-radius:16px;padding:18px;width:min(390px,92vw);box-sizing:border-box; }
    .sc-editor::backdrop { background:#0009; }
    .sc-choices { display:grid;gap:6px;margin:8px 0; }
    .sc-choices button, #scSchedule, .sc-editor button { padding:9px 12px;border-radius:10px;border:1px solid #47718b;background:#142f46;color:#edf9ff;text-align:left; }
    .sc-choices button::before { content:'○';display:inline-block;width:1.7em;color:#a8c7da; }
    .sc-choices button[aria-pressed="true"] { border-color:#60dccd;background:#16454d; }
    .sc-choices button[aria-pressed="true"]::before { content:'✔';color:#79ffe0;font-weight:bold; }
    #scGrid .sc-cell { user-select:none;-webkit-user-select:none; }
    #shiftCalendar { border-radius:18px; }
    #scGrid { display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:12px 0;text-align:center; }
    #scGrid .sc-cell { padding:2px;min-width:0;width:100%;height:auto;min-height:0;max-height:none;aspect-ratio:1 / 1;contain:size;align-self:start;box-sizing:border-box;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;
      align-items:center;justify-content:flex-start;gap:0;border:1px solid #aeb000;border-radius:10px;
      background:#d3d600;color:#282900;line-height:1.1; }
    #scGrid .sc-cell > span { flex-shrink:0; }
    #scGrid .sc-work { background:#0aa5d1;color:#ffffff;border-color:#168bb0; }
    #scGrid .sc-vacation { background:#f2b55c;color:#362308;border-color:#d99a3e; }
    #scVacation, #scVacationQuick { padding:12px 16px;border-radius:14px;border:1px solid #bd944f;background:#574022;color:#ffebc7;font:inherit;font-weight:650;margin-top:8px; }
    #scVacationDialog { max-height:90vh;overflow-y:auto; }
    #scVacationDialog form { display:grid;gap:12px; }
    #scVacationDialog button { min-height:44px;font:inherit;font-weight:650;text-align:center;border-radius:14px;padding:12px 16px; }
    #scVacationDialog .sc-vacation-save { background:#574022;border-color:#c59951;color:#ffebc7; }
    #scVacationDialog .sc-vacation-remove { background:#482a3c;border-color:#a56780;color:#ffd6e1; }
    #scVacationHelp { display:block;margin:8px 0;color:#ffdfad;font-size:12px;line-height:1.5; }
    #scGrid [aria-pressed="true"] { outline:2px solid #62daca;outline-offset:0; }
    #scGrid .sc-number { align-self:flex-start;font-size:9px;font-weight:600; }
    #scGrid .sc-hours { font-size:clamp(9px,2.5vw,14px);font-weight:700; }
    #scGrid .sc-kind { font-size:8px;max-width:100%;white-space:nowrap; }
    #scHelp { display:block;margin:5px 0 10px;color:#bdd1de; }
  `;
  document.head.appendChild(style);
  panel.innerHTML = `<h2>График смен</h2><b id="scMonth"></b><div id="scGrid"></div>
    <b id="scDate"></b><div id="scTypes" class="sc-choices"></div><button id="scSchedule" type="button">Настроить смену или заполнить график…</button> <button id="scVacation" type="button">Отпуск · отметить период</button><small id="scVacationHelp"></small>
    <label><input id="scUse" style="width:auto" type="checkbox"> Считать зарплату по графику</label>
    <small id="scHelp"></small>
    <details><summary>Как записать отгул в ночную смену?</summary>
    Ночь с 7-го на 8-е: нажми 7-е, выбери в журнале «Отгул — использован» и укажи время, например 02:00–07:00.
    Если вышел в выходной за деньги, добавь в журнал «Выходной — оплата».</details>`;
  document.querySelector('.wrap header').after(panel);
  const grid = el('scGrid');
  let selected = '', snapshot = '';
  function vacationDates(month) { return month.vacationDates || {}; }
  function scheduled(month) { return month.shiftCalendar || {}; }
  function types(month,date) { return vacationDates(month)[date] ? [] : (scheduled(month)[date] || []).filter(k => Object.hasOwn(kinds,k)); }
  function totals(month) {
    let hours = 0;
    const nightDates = [];
    for (const date of Object.keys(scheduled(month))) {
      for (const kind of types(month,date)) {
        hours += kinds[kind][3];
        if (kind === 'night') nightDates.push(date);
      }
    }
    return {hours: round2(hours), nights: nightDates.length, nightDates};
  }
  window.salaryShiftDetails = (month,date) => types(month,date).map(k=>{
    const [,label,time,paid]=kinds[k];
    return label+' · '+time+(k==='night'?' (+1 день)':'')+' · По графику '+qty(paid)+' ч'+(k==='night'?' · Ночные 7,5 ч':'');
  });
  window.salaryShiftTotals = totals;
  const extraBank = 'overtimeComp';
  typeLabels[extraBank] = 'Сверхурочные — за отгул';
  el('entryType').add(new Option(typeLabels[extraBank], extraBank));
  const previousContribution = entryContribution;
  entryContribution = function(entry) {
    const result = previousContribution(entry);
    if (entry.type === extraBank) result.compEarn = durationHours(entry.start, entry.end);
    return result;
  };
  const beforeMode = updateEntryMode;
  updateEntryMode = function(force) {
    beforeMode(force);
    const exact = el('entryType').value === extraBank;
    el('entryPaidHours').readOnly = exact;
    if (exact) {
      el('entryHoursLabel').textContent = 'В банк отгулов, ч';
      el('entryHoursHint').textContent = 'по фактическому времени';
      el('entryPaidHours').value = qty(durationHours(el('entryStart').value, el('entryEnd').value));
    }
  };
  const beforeValidate = validateEntry;
  validateEntry = function() {
    if (el('entryType').value === extraBank) {
      const clocks = [el('entryStart').value, el('entryEnd').value].map(normalizeClockValue);
      if (!clocks.every(v => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)) || !durationHours(...clocks)) {
        alert('Укажи начало и окончание сверхурочных.'); return null;
      }
      el('entryPaidHours').value = durationHours(...clocks);
    }
    return beforeValidate();
  };

  const quick = document.createElement('dialog');
  quick.id='scQuick';
  quick.setAttribute('aria-labelledby','scQuickTitle');
  quick.style.cssText='width:min(360px,92vw);box-sizing:border-box;padding:20px;background:#10253a;color:#edf6ff;border:1px solid #416381;border-radius:16px';
  quick.innerHTML = `<form style="display:grid;gap:12px">
    <h3 id="scQuickTitle"></h3><label>Вид записи<select id="scQuickType"></select></label><small>Дополнительный выход можно заменить новым вариантом. Использованный отгул учитывается отдельно.</small>
    <div style="display:flex;gap:12px"><label>С какого времени<input type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="2000 → 20:00" id="scFrom" required></label>
    <label>До какого времени<input type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="2200 → 22:00" id="scTo"></label></div>
    <button type="button" id="scSaveStart">Сохранить вход · завершить позже</button><small id="scPendingHint">До указания ухода выход хранится отдельно и ожидает завершения.</small><output id="scCredit" aria-live="polite"></output><button class="primary" type="submit">Записать в журнал</button>
    <button type="button" id="scVacationQuick">Отпуск · отметить период</button><button type="button" id="scConfigure">Расставить смены</button><button type="button" id="scCancel">Отмена</button>
    </form>`;
  document.body.append(quick);
  const quickStyle=document.createElement('style');
  quickStyle.textContent=`#scQuick{max-height:90vh;overflow-y:auto}#scQuick button,#scUnfinished button,.sc-start-button{appearance:none;min-height:44px;padding:12px 16px;border:1px solid #508c99;border-radius:14px;background:#193e50;color:#e4fffc;font:inherit;font-weight:650;line-height:1.3;cursor:pointer;box-sizing:border-box}#scQuick button:active,#scUnfinished button:active,.sc-start-button:active{filter:brightness(1.2)}#scQuick #scConfigure{background:#223c60;border-color:#6288b6}#scQuick #scCancel{background:#1a2d40;border-color:#526a82;color:#d2dfed}#scQuick #scSaveStart,.sc-start-button{background:#3a3359;border-color:#9282bd;color:#f2eaff}#scQuick .sc-existing{display:grid;gap:10px;padding:14px;margin-bottom:10px;background:#0b1b2b;border:1px solid #3e5872;border-radius:14px}#scQuick .sc-record-actions{display:flex;gap:8px;flex-wrap:wrap}#scQuick button.sc-delete,#scUnfinished button:last-child{background:#482a3c;border-color:#a56780;color:#ffd6e1}#scQuick [hidden]{display:none!important}#scQuick label{min-width:0}#scQuick input{width:100%;box-sizing:border-box}`;
  document.head.append(quickStyle);
  const categories = {weekend:'Выходной — за оплату',compEarn:'Выходной — за отгул',
    overtime:'Сверхурочные — за оплату',overtimeComp:typeLabels[extraBank]};
  const recordLabels={...categories,compUse:typeLabels.compUse||'Отгул — использован'};
  let pendingId = null;
  let extraEditId = null;
  // Entries belong to the shift's start date. Morning times are next-day offsets.
    const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
    function leaveSpan(row){
      if(![row.start,row.end].every(v=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)))return null;
      const a=minute(row.start),b=minute(row.end);
      if(a===b)return null;
      const offset=a<420?1440:0;
      return [a+offset,b+offset+(b<a?1440:0)];
    }
  function leaveDebit(month,row){
    const interval=leaveSpan(row);
    if(!interval)return null;
    const [start,end]=interval;
    for(const kind of types(month,row.date)){
      const [,,,norm,work]=kinds[kind];
      const first=work[0][0],last=work[work.length-1][1];
      if(start<first||end>last)continue;
      const minutes=work.reduce((total,[a,b])=>total+Math.max(0,Math.min(end,b)-Math.max(start,a)),0);
      return {kind,minutes,hours:start===first&&end===last?norm:minutes/60,actual:(end-start)/60};
    }
    return null;
  }
  // The shift recorded on explicit save keeps archive reads independent of today's calendar.
  const aggregateBeforeLeave=aggregate;
  aggregate=function(entries){
    const totals=aggregateBeforeLeave(entries);
    const groups=new Map();
    let legacy=0;
    for(const entry of entries){
      if(entry.type!=='compUse')continue;
      const span=leaveSpan(entry),kind=entry.leaveShiftV1;
      if(!Object.hasOwn(kinds,kind)||!span){legacy+=entryContribution(entry).compUsed;continue;}
      const key=entry.date+'/'+kind;
      if(!groups.has(key))groups.set(key,{kind,parts:[]});
      groups.get(key).parts.push(span);
    }
    if(!groups.size)return totals;
    let usedMinutes=0;
    for(const {kind,parts} of groups.values()){
      const [,,,norm,work]=kinds[kind];
      parts.sort((a,b)=>a[0]-b[0]);
      let covered=0;
      for(const [a,b] of work){
        let cursor=a;
        for(const [start,end] of parts){
          const right=Math.min(b,end);
          covered+=Math.max(0,right-Math.max(cursor,start));
          cursor=Math.max(cursor,right);
        }
      }
      const scheduled=work.reduce((sum,[a,b])=>sum+b-a,0);
      usedMinutes+=covered===scheduled?Math.round(norm*60):covered;
    }
    totals.compUsed=legacy+usedMinutes/60;
    return totals;
  };
  window.salaryLeaveMinutes=leaveDebit;
  function leaveProblem(month,e,id) {
    if(e.type!=='compUse')return '';
    const shifts=types(month,e.date);
    if(!shifts.length)return 'Нет штатной смены. Сначала укажите смену в графике.';
    const interval=leaveSpan(e);
    const debit=leaveDebit(month,e);
    if(!debit)return 'Укажите отгул целиком в пределах смены '+shifts.map(k=>kinds[k][2]).join(', ')+'. Время после полуночи относится к дате начала ночной смены.';
    if(!debit.minutes)return 'В интервале только неоплачиваемый обед. Списание из банка — 0 ч.';
    if((month.entries||[]).some(row=>{
      if(row.type!=='compUse'||row.date!==e.date||row===e||(id&&row.id===id))return false;
      const other=leaveSpan(row);
      return other&&interval[0]<other[1]&&other[0]<interval[1];
    }))return 'Этот интервал уже занят другим отгулом. Проверьте журнал.';
    return '';
  }
  window.salaryLeaveProblem=(month,row,id)=>{
    const issue=leaveProblem(month,row,id);
    if(issue||row.type!=='compUse')return issue;
    const debit=leaveDebit(month,row);
    return Math.abs(Number(row.paidHours)-debit.hours)>1e-8?'Сохранённое списание отличается от рабочего времени по текущему графику. Ожидается '+qty(debit.hours)+' ч.':'';
  };
  function isExtra(entry) { return Object.hasOwn(categories,entry.type); }
  async function saveExclusiveExtra(month, data, id) {
    const previous=month.entries.find(e=>e.id===id);
    if(data.type==='compUse'){
      const issue=leaveProblem(month,data,id);
      if(issue){el('scCredit').textContent=issue;return false;}
      const debit=leaveDebit(month,data);
      data.actualHours=debit.actual;
      data.paidHours=debit.hours;data.leaveShiftV1=debit.kind;
      const old=previous?.type==='compUse'?previous:null;
      month.entries=month.entries.filter(e=>e.id!==old?.id);
      month.entries.push({...old,...data,id:old?.id||Date.now().toString(36)+Math.random().toString(36).slice(2,7),createdAt:old?.createdAt||new Date().toISOString()});
      month.entries.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
      saveApp();return true;
    }
    if(previous?.type==='compUse')id=null;
    const others = month.entries.filter(e => e.date === data.date && isExtra(e) && e.id !== id);
    if (others.length && !await window.stAsk('На эту дату уже есть дополнительный выход. Заменить его выбранным вариантом?')) return false;
    const old = month.entries.find(e => e.id === id);
    const entry = {...old,...data,id:old?.id || Date.now().toString(36)+Math.random().toString(36).slice(2,7),
      createdAt:old?.createdAt || new Date().toISOString()};
    const entries = month.entries.filter(e => e.id !== id && !(e.date === data.date && isExtra(e)));
    entries.push(entry);
    entries.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
    return persistWork(month, {entries, pendingWork:pendingList(month).filter(p => p.date !== data.date)},
      quick.open ? el('scCredit') : unfinished);

  }
  // The original journal button captured its handler at startup.
  el('addEntryBtn').addEventListener('click', async event => {
    if (!Object.hasOwn(categories,el('entryType').value)) return;
    event.stopImmediatePropagation();
    const data = validateEntry();
    if (!data) return;
    if (await saveExclusiveExtra(ensureMonth(currentMonth),data,editingId)) {
      resetEntryForm();render();
    }
  },true);
  const existingWork = document.createElement('div');
  existingWork.id = 'scExistingWork';
  quick.querySelector('form').prepend(existingWork);
  function showExistingWork(date) {
    existingWork.replaceChildren();
    const month=ensureMonth(workMonth);
    for (const entry of month.entries.filter(e => e.date === date)) {
      const row=document.createElement('div');row.className='sc-existing';
      const text=document.createElement('span');
      const label = recordLabels[entry.type] || typeLabels[entry.type] || entry.type;
      text.textContent = label + (entry.start || entry.end ? ' · ' + (entry.start || '—') + '–' + (entry.end || '—') : '')
        + (entry.type !== 'note' ? ' · ' + qty(entry.paidHours) + ' ч' : '');
      if (entry.comment) text.textContent += ' · ' + entry.comment;
      const remove=document.createElement('button');
      remove.type='button';remove.textContent='Удалить';remove.className='sc-delete';
      remove.onclick=async()=>{
        if(!await window.stAsk('Удалить '+label+' за '+date+'?'))return;
        month.entries=month.entries.filter(e=>e.id!==entry.id);
        saveApp();quick.close();render();
      };
      const edit=document.createElement('button');edit.type='button';edit.textContent='Изменить';
      edit.onclick = () => {
        if (window.salaryRedesign) {
          quick.close();
          editEntry(entry.id);
          return;
        }
        extraEditId = entry.id;
        if (!Array.from(el('scQuickType').options).some(o => o.value === entry.type)) {
          el('scQuickType').add(new Option(label, entry.type));
        }
        el('scQuickType').value = entry.type;
        el('scFrom').value = entry.start;
        el('scTo').value = entry.end;
        previewWork();
      };
      const actions=document.createElement('div');actions.className='sc-record-actions';actions.append(edit,remove);
      row.append(text,actions);existingWork.append(row);
    }
  }

  let workMonth = '';
  let workDate = '';
  const unfinished = document.createElement('div');
  unfinished.id = 'scUnfinished';
  panel.append(unfinished);
  function pendingList(month) { return month.pendingWork || []; }
  // Persist the replacement before changing the live month. The legacy Fact
  // save routine swallows storage errors, so use the active store directly.
  function persistWork(month, changes, feedback) {
    const key = window.salaryActiveWorkKey();
    const monthKey = workMonthKey(month);
    try {
      const raw = localStorage.getItem(key);
      const database = raw ? JSON.parse(raw) : {...app, currentMonth};
      const saved = database.months[monthKey];
      if (saved && ['entries','pendingWork'].some(field =>
        JSON.stringify(saved[field] || []) !== JSON.stringify(month[field] || []))) {
        feedback.textContent = 'Журнал изменился в другой вкладке. Откройте сохранённую версию заново.';
        return false;
      }
      database.months = {...database.months, [monthKey]:{...(saved || month), ...changes}};
      localStorage.setItem(key, JSON.stringify(database));
    } catch (error) {
      feedback.textContent = 'Не удалось сохранить выход. Данные сохранены в прежнем состоянии. Повторите попытку.';
      return false;
    }
    Object.assign(month, changes);
    return true;
  }
  function workMonthKey(month) {
    return Object.keys(app.months).find(key => app.months[key] === month);
  }
  window.salaryResumeWork = function(date, finish) {
    const key = date.slice(0,7);
    if (key !== currentMonth) {
      el('monthPicker').value = key;
      el('monthPicker').dispatchEvent(new Event('change', {bubbles:true}));
    }
    selected = date;
    draw();
    openWork(date);
    el(finish ? 'scTo' : 'scFrom').focus();
  };
  window.salaryWorkLabel = type => categories[type] || type;
  function renderPending() {
    unfinished.replaceChildren();
    const month = ensureMonth(currentMonth);
    for (const item of pendingList(month)) {
      const row = document.createElement('div');
      row.style.cssText = 'padding:10px;margin:8px 0;border:1px solid #536b80;border-radius:10px';
      const resume = document.createElement('button');
      resume.type = 'button';
      resume.textContent = 'Завершить: '+item.date.split('-').reverse().join('.')+' · '+item.start+' · '+categories[item.type];
      resume.onclick = () => window.salaryResumeWork(item.date, true);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Удалить';
      remove.onclick = async () => {
        if (!await window.stAsk('Удалить незавершённый выход?')) return;
        const feedback = document.createElement('small');row.append(feedback);
        if (persistWork(month, {pendingWork:pendingList(month).filter(p => p.id !== item.id)}, feedback)) render();
      };
      row.append(resume, remove);
      unfinished.append(row);
    }
  }
  function savePendingStart() {
    if(el('scQuickType').value==='compUse')return;
    const start = normalizeClockValue(el('scFrom').value);
    const end = normalizeClockValue(el('scTo').value);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) {
      el('scCredit').textContent = 'Укажи время входа, например 1002.';return;
    }
    if (end) {
      el('scCredit').textContent = 'Для завершённого выхода нажми «Записать в журнал».';return;
    }
    const month = ensureMonth(workMonth);
    if (month.entries.some(e => e.date === workDate && isExtra(e))) {
      el('scCredit').textContent='На эту дату уже есть завершённый выход. Удали его перед сохранением нового входа.';return;
    }
    const item = {id:pendingId || Date.now().toString(36)+Math.random().toString(36).slice(2,7),
      date:workDate, type:el('scQuickType').value, start, end:'',createdAt:new Date().toISOString()};
    const pendingWork = [...pendingList(month).filter(p => p.date !== workDate),item];
    if (!persistWork(month, {pendingWork}, el('scCredit'))) return false;
    quick.close();render();
    return true;
  }
  el('scSaveStart').onclick = savePendingStart;
  const journalStart = document.createElement('button');
  journalStart.type = 'button';journalStart.className='sc-start-button';
  journalStart.textContent = 'Сохранить только вход';
  el('addEntryBtn').after(journalStart);
  journalStart.onclick = () => {
    const date = el('entryDate').value, type = el('entryType').value;
    if (editingId || !Object.hasOwn(categories,type) || date.slice(0,7) !== currentMonth) {
      alert('Для начала выхода выбери дату текущего месяца и выходной или сверхурочные.');return;
    }
    const start = el('entryStart').value;
    if (el('entryEnd').value.trim()) {alert('Окончание уже указано. Можно зафиксировать запись в журнале.');return;}
    selected = date;openWork(date);el('scQuickType').replaceChildren(new Option(categories[type],type));
    el('scQuickType').value=type;el('scFrom').value=start;
    if (savePendingStart()) window.salaryRedesign?.closeEntry();
  };
  function quickHours() {
    const start = normalizeClockValue(el('scFrom').value), end = normalizeClockValue(el('scTo').value);
    const actual = durationHours(start, end);
    const type = el('scQuickType').value;
    if(type==='compUse'){
      const debit=leaveDebit(ensureMonth(workMonth),{date:workDate,start,end});
      return {actual:Math.round(actual*60)/60,credit:debit?.hours??0};
    }
    const exact = Math.round(actual * 60) / 60;
    const old = ensureMonth(workMonth).entries.find(e => e.id === extraEditId);
    if (type === 'weekend' || type === 'overtime') {
      const unchanged = old?.type === type && old.start === start && old.end === end;
      return {actual: exact, credit: unchanged ? old.paidHours : exact};
    }
    return {actual, credit: type === 'compEarn' ? num(el('compEarnPerShift').value) || 11.2 : actual};
  }
  function previewWork() {
    if([el('scFrom'),el('scTo')].some(input=>input===document.activeElement&&/^\d{1,3}$/.test(input.value))){
      el('scCredit').textContent='Завершите ввод времени';return;
    }
    const {actual,credit} = quickHours();
    const used=el('scQuickType').value==='compUse';
    el('scSaveStart').hidden=used;el('scPendingHint').hidden=used;
    const bank = ['compEarn', extraBank].includes(el('scQuickType').value);
    el('scCredit').textContent = actual ? 'Факт: '+qty(actual)+' ч · '+(used?'Списать из банка: ':bank?'В банк: ':'К оплате: ')+qty(credit)+' ч' : 'Укажи время начала и окончания.';
    if(actual)el('scCredit').textContent+=' · '+normalizeClockValue(el('scFrom').value)+'–'+normalizeClockValue(el('scTo').value)+(normalizeClockValue(el('scTo').value)<normalizeClockValue(el('scFrom').value)?' (+1 день)':'');
    if(used&&actual){
      const issue=leaveProblem(ensureMonth(workMonth),{type:'compUse',date:workDate,start:normalizeClockValue(el('scFrom').value),end:normalizeClockValue(el('scTo').value)},extraEditId);
      if(issue)el('scCredit').textContent=issue;
    }
  }
  function openWork(date) {
    pendingId = null;
    extraEditId = null;
    workMonth = currentMonth;
    workDate = date;
    const assigned = types(ensureMonth(currentMonth),date);
    el('scQuickTitle').textContent = 'Запись на '+date.split('-').reverse().join('.');
    const options = el('scQuickType');
    options.replaceChildren();
    const allowed=assigned.length ? ['overtime',extraBank,'compUse'] : ['weekend','compEarn'];
    for (const key of allowed) options.add(new Option(recordLabels[key],key));
    el('scFrom').value = assigned.length ? kinds[assigned[assigned.length-1]][2].split('–')[1] : '';
    el('scTo').value = '';
    const pending = pendingList(ensureMonth(workMonth)).find(item => item.date === date);
    const existing=ensureMonth(workMonth).entries.find(e=>e.date===date&&isExtra(e));
    if (pending) {
      pendingId = pending.id;
      options.querySelector('option[value="compUse"]')?.remove();
      if (!Array.from(options.options).some(option => option.value === pending.type))
        options.add(new Option(recordLabels[pending.type] || pending.type, pending.type));
      options.value = pending.type;
      el('scFrom').value = pending.start;
      el('scTo').value = pending.end || '';
      el('scQuickTitle').textContent = 'Выход за '+date.split('-').reverse().join('.');
    } else if(existing){
      extraEditId=existing.id;
      el('scQuickType').value=allowed.includes(existing.type)?existing.type:allowed[0];
      el('scFrom').value=existing.start||'';
      el('scTo').value=existing.end||'';
    }else if(assigned.length)el('scQuickType').value='overtime';
    el('scVacationQuick').textContent=vacationDates(ensureMonth(workMonth))[date]?'Отпуск · изменить или убрать':'Отпуск · отметить период';
    showExistingWork(date);
    el('scQuickFullEntry')?.remove();
    if (window.salaryRedesign) {
      const single = document.createElement('button');
      single.type = 'button';
      single.id = 'scQuickFullEntry';
      single.textContent = 'Все виды записей';
      single.onclick = () => {
        const type = el('scQuickType').value;
        quick.close();
        window.salaryRedesign.openEntry(date, type);
      };
      el('scConfigure').before(single);
    }
    previewWork();if(!quick.open)quick.showModal();
  }
  for (const id of ['scFrom','scTo']) {
    el(id).addEventListener('blur', () => {
      el(id).value = normalizeClockValue(el(id).value);
      previewWork();
    });
  }
  quick.oninput = previewWork;
  el('scQuickType').onchange=()=>{
    const used=el('scQuickType').value==='compUse';
    const old=ensureMonth(workMonth).entries.find(e=>e.id===extraEditId);
    if(old&&((old.type==='compUse')!==used))extraEditId=null;
    if(used){const assigned=types(ensureMonth(workMonth),workDate);if(assigned.length){const times=kinds[assigned[0]][2].split('–');el('scFrom').value=times[0];el('scTo').value=times[1];}}
    previewWork();
  };
  el('scCancel').onclick = ()=>quick.close();
  el('scConfigure').onclick = ()=>{quick.close();editShift(workDate);};
  el('scVacationQuick').onclick=()=>{quick.close();openVacation(workDate);};
  quick.querySelector('form').onsubmit = async event=>{
    event.preventDefault();
    const clocks = ['scFrom','scTo'].map(id => normalizeClockValue(el(id).value));
    if (!clocks.every(value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))) {
      el('scCredit').textContent = 'Проверь время. Например, 2000 или 20:00.';
      return;
    }
    el('scFrom').value = clocks[0];
    el('scTo').value = clocks[1];
    const {actual,credit}=quickHours();
    if (!actual) {el('scCredit').textContent='Начало и окончание должны различаться.';return;}
    const work = ensureMonth(workMonth);
    if (pendingId && !pendingList(work).some(p => p.id === pendingId)) return;
    const data={date:workDate,type:el('scQuickType').value,start:el('scFrom').value,end:el('scTo').value,
      actualHours:actual,paidHours:credit,comment:work.entries.find(e=>e.id===extraEditId)?.comment||''};
    if(await saveExclusiveExtra(work,data,extraEditId)){
      quick.close();render();
    }
  };
  const shiftEditor=document.createElement('dialog');
  shiftEditor.className='sc-editor';
  shiftEditor.innerHTML='<h3 id="scEditDate"></h3><div class="sc-choices" id="scEditChoices"></div><p><label>График с выбранной даты<select id="scCycle"><option value="44">4/4 · день, день, ночь, ночь, 4 выходных</option><option value="22">2/2 · две дневные, два выходных</option><option value="52">5/2 · понедельник–пятница, по 8 ч</option></select></label></p><button type="button" id="scEditVacation">Отпуск · отметить период</button><p></p><button type="button" id="scApply">Заполнить до конца месяца</button> <button type="button" id="scDismiss">Закрыть</button>';
  panel.append(shiftEditor);
  function editShift(date){
    selected=date;draw();
    el('scEditDate').textContent='Смена на '+date.split('-').reverse().join('.');
    const month=ensureMonth(currentMonth), box=el('scEditChoices');
    box.replaceChildren();
    for(const key of [...Object.keys(kinds),'rest','off']){
      const b=document.createElement('button');
      b.type='button';b.textContent=key==='rest'?'Выходной':key==='off'?'Не заполнено':kinds[key][1]+' · '+qty(kinds[key][3])+' ч';
      b.setAttribute('aria-pressed',String(key==='rest'?!!month.scheduledDaysOff?.[date]:key==='off'?!month.scheduledDaysOff?.[date]&&!types(month,date).length:types(month,date).includes(key)));
      b.onclick=()=>{
        month.shiftCalendar ||= {};
        if(month.scheduledDaysOff) delete month.scheduledDaysOff[date];
        if(key==='rest'||key==='off'){
          delete month.shiftCalendar[date];
          if(key==='rest') (month.scheduledDaysOff ||= {})[date]=true;
        }else month.shiftCalendar[date]=[key];
        shiftEditor.close();render();
      };
      box.append(b);
    }
    shiftEditor.showModal();
  }
  function cycleShift(pattern,offset,weekday){
    if(pattern==='52')return weekday===0||weekday===6?null:'short';
    if(pattern==='22')return offset%4<2?'day':null;
    const phase=offset%8;return phase<2?'day':phase<4?'night':null;
  }
  el('scApply').onclick=async()=>{
    const month=ensureMonth(currentMonth),schedule={...scheduled(month)};
    const [year,m,first]=selected.split('-').map(Number);
    const last=new Date(year,m,0).getDate();
    if(Object.keys(schedule).some(date=>date>=selected)&&!await window.stAsk('Заменить расставленные смены с '+selected+' до конца месяца?'))return;
    for(let day=first;day<=last;day++){
      const date=currentMonth+'-'+String(day).padStart(2,'0');
      const kind=cycleShift(el('scCycle').value,day-first,new Date(year,m-1,day).getDay());
      month.scheduledDaysOff ||= {};
      if(kind){
        schedule[date]=[kind];
        delete month.scheduledDaysOff[date];
      } else {
        delete schedule[date];
        month.scheduledDaysOff[date]=true;
      }
    }
    month.shiftCalendar=schedule;shiftEditor.close();render();
  };
  el('scDismiss').onclick=()=>shiftEditor.close();
  el('scSchedule').onclick=()=>editShift(selected);
  const vacationDialog=document.createElement('dialog');
  vacationDialog.id='scVacationDialog';vacationDialog.className='sc-editor';
  vacationDialog.innerHTML=`<form><h3>Отпуск</h3>
    <label>Первый день<input id="scVacationFrom" type="date" required></label>
    <label>Последний день включительно<input id="scVacationTo" type="date" required></label>
    <small>Отпуск исключает смены за выбранные даты из обычных и ночных часов при расчёте по графику. Отпускные введи отдельно в расчёте месяца.</small>
    <output id="scVacationError" aria-live="polite"></output>
    <button class="sc-vacation-save" type="submit">Отметить отпуск</button>
    <button class="sc-vacation-remove" type="button" id="scVacationRemove">Убрать отпуск за период</button>
    <button type="button" id="scVacationCancel">Отмена</button></form>`;
  panel.append(vacationDialog);
  function openVacation(date){
    el('scVacationFrom').value=date;el('scVacationTo').value=date;
    el('scVacationError').textContent='';vacationDialog.showModal();
  }
  function vacationRange(from,to){
    const parse=value=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
      const date=new Date(value+'T12:00:00Z');
      return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?date:null;
    };
    const first=parse(from),last=parse(to);
    if(!first||!last||first>last)return null;
    const count=Math.round((last-first)/86400000)+1;
    if(count>366)return null;
    return Array.from({length:count},(_,i)=>new Date(first.getTime()+i*86400000).toISOString().slice(0,10));
  }
  function setVacationRange(mark){
    const dates=vacationRange(el('scVacationFrom').value,el('scVacationTo').value);
    if(!dates){el('scVacationError').textContent='Проверь даты: окончание не раньше начала, период — до 366 дней.';return;}
    saveCurrentParams();
    for(const date of dates){
      const month=mark?ensureMonth(date.slice(0,7)):app.months[date.slice(0,7)];
      if(!month)continue;
      month.vacationDates ||= {};
      if(mark)month.vacationDates[date]=true;else delete month.vacationDates[date];
    }
    saveApp();vacationDialog.close();render();document.dispatchEvent(new Event('change'));
  }
  el('scVacation').onclick=()=>openVacation(selected);
  el('scEditVacation').onclick=()=>{shiftEditor.close();openVacation(selected);};
  vacationDialog.querySelector('form').onsubmit=event=>{event.preventDefault();setVacationRange(true);};
  el('scVacationRemove').onclick=()=>setVacationRange(false);
  el('scVacationCancel').onclick=()=>vacationDialog.close();
  function bindDay(btn,date){
    let timer,held=false,x,y;
    const cancel=()=>clearTimeout(timer);
    btn.onpointerdown=e=>{
      cancel();held=false;if(e.button!==0)return;
      x=e.clientX;y=e.clientY;
      timer=setTimeout(()=>{held=true;editShift(date);},520);
    };
    btn.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>8)cancel();};
    btn.onpointerup=btn.onpointercancel=btn.onpointerleave=cancel;
    btn.oncontextmenu=e=>{e.preventDefault();cancel();if(!held){held=true;editShift(date);}};
    btn.onclick=()=>{if(held){held=false;return;}selected=date;if(!editingId)el('entryDate').value=date;draw();openWork(date);};
  }
  let drawnMonth;
  function draw() {
    const month = ensureMonth(currentMonth);
    if (!selected.startsWith(currentMonth+'-')) selected = currentMonth+'-01';
    const stamp = JSON.stringify([currentMonth,selected,month.pendingWork,scheduled(month),month.scheduledDaysOff,vacationDates(month),month.useShiftCalendar,(month.entries||[]).map(e=>[e.date,e.type,e.start,e.end,e.actualHours,e.paidHours])]);
    if (stamp === snapshot && drawnMonth === month) return;
    drawnMonth = month;
    snapshot = stamp;
    const [y,m] = currentMonth.split('-').map(Number);
    el('scMonth').textContent = monthTitle(currentMonth);
    grid.replaceChildren();
    for (const d of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']) {const x=document.createElement('small');x.textContent=d;grid.append(x);}
    for(let i=0;i<(new Date(y,m-1,1).getDay()+6)%7;i++)grid.append(document.createElement('span'));
    for(let i=1;i<=new Date(y,m,0).getDate();i++){
      const date=currentMonth+'-'+String(i).padStart(2,'0');
      const btn=document.createElement('button');
      const leave=(month.entries||[]).some(e=>e.type==='compUse'&&e.date===date);
      const shifts = types(month,date);
      const vacation=!!vacationDates(month)[date];
      btn.dataset.date = date;
      btn.className = 'sc-cell' + (shifts.length ? ' sc-work' : '') + (vacation ? ' sc-vacation' : '');
      btn.setAttribute('aria-pressed',String(date===selected));
      const lines = [['sc-number', String(i)]];
      for (const key of shifts) {
        lines.push(['sc-hours', qty(kinds[key][3])], ['sc-kind', {day:'День',night:'Ночь',short:'5/2'}[key]]);
      }
      for (const e of month.entries || []) {
        if (e.date === date && Object.hasOwn(categories,e.type)) {
          const caption = {weekend:'Вых.оплата',compEarn:'Вых.отгул',overtime:'Св.опл',overtimeComp:'Св.отгул'}[e.type];
          lines.push(['sc-kind', caption], ['sc-kind', '+'+qty(e.paidHours)+' ч']);
        }
      }
      if (leave) lines.push(['sc-kind','Отгул']);
      if (vacation) lines.push(['sc-kind','Отпуск']);
      btn.setAttribute('aria-label', [date, ...shifts.map(key => kinds[key][1]+' '+qty(kinds[key][3])+' ч'),
        shifts.length || vacation ? '' : 'Выходной', leave ? 'Отгул' : '', vacation ? 'Отпуск' : ''].filter(Boolean).join(', '));
      for (const [cls,label] of lines) {
        const line = document.createElement('span');
        line.className = cls;
        line.textContent = label;
        btn.append(line);
      }
      window.salaryRedesign?.calendarCell(btn, month, date);
      bindDay(btn,date);
      grid.append(btn);
    }
    el('scDate').textContent='Смены на '+selected.split('-').reverse().join('.');
    window.salaryRedesign?.selectedDay(month,selected);
    el('scTypes').replaceChildren();
    for(const [key,[,name,time,h]] of Object.entries(kinds)){
      const btn=document.createElement('button'), active=types(month,selected).includes(key);
      btn.textContent=name+' '+time+' · '+qty(h)+' ч';
      btn.setAttribute('aria-pressed',String(active));
      btn.onclick=()=>{
        month.shiftCalendar ||= {};
        const next=types(month,selected).filter(k=>k!==key && (key==='night'||k==='night'||active));
        if(!active)next.push(key);
        if(month.scheduledDaysOff) delete month.scheduledDaysOff[selected];
        if(next.length)month.shiftCalendar[selected]=next;else delete month.shiftCalendar[selected];
        render();
      };
      el('scTypes').append(btn);
    }
    for(const off of [true,false]){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=off?'Выходной':'Не заполнено';
      button.setAttribute('aria-pressed',String(!types(month,selected).length && !!month.scheduledDaysOff?.[selected]===off));
      button.onclick=()=>{
        if(month.shiftCalendar) delete month.shiftCalendar[selected];
        if(off) (month.scheduledDaysOff ||= {})[selected]=true;
        else if(month.scheduledDaysOff) delete month.scheduledDaysOff[selected];
        render();
      };
      el('scTypes').append(button);
    }
    const vacationCount=Object.keys(vacationDates(month)).filter(date=>date.startsWith(currentMonth+'-')&&vacationDates(month)[date]).length;
    el('scVacationHelp').textContent=vacationCount?'Отпуск в этом месяце: '+vacationCount+' дн. · смены в отпуске исключены из расчёта по графику.':'';
    el('scUse').checked=!!month.useShiftCalendar;
    el('scHelp').textContent = month.useShiftCalendar
      ? 'Часы для зарплаты берутся из отмеченных смен. Отгул списывается из банка. Тарифные часы сохраняются. В ночную смену уменьшается доплата за пропущенные ночные часы.'
      : 'Часы для зарплаты задаются вручную. Включи после заполнения графика, чтобы подставить часы и число ночных смен.';
  }
  el('scUse').onchange = () => {
    const month = ensureMonth(currentMonth);
    month.useShiftCalendar = el('scUse').checked;
    if (!month.useShiftCalendar) {
      for (const id of ['baseHours', 'nightShifts']) {
        el(id).value = String(month.params[id] ?? defaults[id]).replace('.', ',');
      }
    }
    render();
  };
  const originalRender = render;
  render = function() {
    originalRender();
    draw();
    renderPending();
  };
  const entryLabel=el('entryDate').closest('label')?.querySelector('.label span');
  if(entryLabel)entryLabel.textContent='Дата начала смены';
  const dateMode=document.createElement('select');
  dateMode.setAttribute('aria-label','Как учитывать дату отгула');
  dateMode.innerHTML='<option value="shift">Дата начала смены</option><option value="actual">Фактическая дата отгула</option>';
  el('entryDate').after(dateMode);
  const validateBeforeCalendar=validateEntry;
  validateEntry=function(){
    const input=el('entryDate'), picked=input.value;
    if(dateMode.value!=='actual' || el('entryType').value!=='compUse')return validateBeforeCalendar();
    const clock=normalizeClockValue(el('entryStart').value);
    if(!picked || !clock || clock>='07:00')return validateBeforeCalendar();
    const day=new Date(picked+'T12:00:00Z');
    day.setUTCDate(day.getUTCDate()-1);
    const shift=day.toISOString().slice(0,10);
    if(!types(app.months[shift.slice(0,7)]||{},shift).includes('night')){
      el('durationNote').textContent='На предыдущую дату не назначена ночная смена. Проверьте фактическую дату отгула.';
      return null;
    }
    if(shift.slice(0,7)!==currentMonth){alert('Эта ночь относится к '+monthTitle(shift.slice(0,7))+'. Открой этот месяц и выбери смену '+shift+'.');return null;}
    input.value=shift;
    try{return validateBeforeCalendar();}finally{input.value=picked;}
  };
  function formLeave(){
    let date=el('entryDate').value;
    const start=normalizeClockValue(el('entryStart').value),end=normalizeClockValue(el('entryEnd').value);
    if(!date)return {};
    if(dateMode.value==='actual'&&start&&start<'07:00'){
      const previous=new Date(date+'T12:00:00Z');
      previous.setUTCDate(previous.getUTCDate()-1);
      date=previous.toISOString().slice(0,10);
    }
    const month=app.months[date.slice(0,7)]||{};
    const row={date,start,end,type:'compUse'};
    return {debit:leaveDebit(month,row),issue:leaveProblem(month,row,editingId)};
  }
  window.salaryFormLeave=formLeave;
  const beforeLeaveMode=updateEntryMode;
  updateEntryMode=function(force){
    beforeLeaveMode(force);
    if(el('entryType').value!=='compUse')return;
    const {debit,issue}=formLeave();
    el('entryPaidHours').readOnly=true;
    el('entryPaidHours').value=debit?.hours??0;
    el('entryHoursHint').textContent='Рабочее время без обеда';
    el('durationNote').textContent=issue||('Рабочее время: '+debit.minutes+' мин · списание '+qty(debit.hours)+' ч');
  };
  const validateDated=validateEntry;
  validateEntry=function(){
    if(el('entryType').value==='compUse'){
      const {debit,issue}=formLeave();
      if(issue){el('durationNote').textContent=issue;return null;}
      el('entryPaidHours').value=debit.hours;
    }
    const row=validateDated();
    if(!row)return row;
    const issue=leaveProblem(app.months[currentMonth],row,editingId);
    if(!issue){
      if(row.type==='compUse'){
        const debit=leaveDebit(app.months[currentMonth],row);
        row.actualHours=debit.actual;row.paidHours=debit.hours;row.leaveShiftV1=debit.kind;
      }
      return row;
    }
    el('durationNote').textContent=issue;
    el('durationNote').setAttribute('role','alert');
    if(el('stEntryPreview'))el('stEntryPreview').textContent='';
    return null;
  };
  grid.addEventListener('click',()=>{dateMode.value='shift';});
  const editBeforeCalendar=editEntry;
  editEntry=function(id){dateMode.value='shift';editBeforeCalendar(id);};
  draw();
  render();
})();

(() => {
  const eyebrow=document.querySelector('.eyebrow');
  if(eyebrow)eyebrow.textContent='Зарплата · журнал факта · прогноз · v6.9 PWA';
  document.title='SalaryTracker 6.9 · Личный табель зарплаты';
  const PLAN_KEY='salaryTrackerPlanV1';
  const MODE_KEY='salaryTrackerModeV1';
  let mode='actual';
  const actualSave=saveApp;
  const controls=document.createElement('section');
  controls.id='salaryModes';
  controls.style.cssText='display:flex;gap:8px;flex-wrap:wrap;padding:12px 0';
  controls.innerHTML='<button type="button" id="salaryActual">Факт</button><button type="button" id="salaryPlan">План</button><span id="salaryModeHint" style="flex-basis:100%"></span>';
  document.querySelector('.wrap').prepend(controls);
  const style=document.createElement('style');
  style.textContent=`
    body[data-salary-mode="actual"] { background:#0b1b2d; }
    body[data-salary-mode="plan"] { background:#672c80; }
    body[data-salary-mode="plan"] .card,
    body[data-salary-mode="plan"] #monthArchiveCard { background:#492758; border-color:#b478c8; }
    body[data-salary-mode="plan"] .hero { background:#692b82; }
    #salaryModes button { padding:12px 24px;border-radius:12px;border:1px solid #7188a1;color:#f5f7ff;background:#182f46; }
    #salaryModes [aria-pressed="true"] { background:#216a86;border-color:#6ee7e4; }
    body[data-salary-mode="plan"] #salaryModes [aria-pressed="true"] { background:#704390;border-color:#d8a4ff; }
  `;
  document.head.append(style);
  function readStored(key) {
    const raw=localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }
  function paintMode() {
    document.body.dataset.salaryMode=mode;
    el('salaryActual').setAttribute('aria-pressed',String(mode==='actual'));
    el('salaryPlan').setAttribute('aria-pressed',String(mode==='plan'));
    el('salaryModeHint').textContent=mode==='actual'
      ? 'Факт · выполненные выходы и текущая ожидаемая зарплата.'
      : 'План · график из факта с твоими плановыми изменениями.';
  }
  window.salaryActiveWorkKey = () => mode === 'plan' ? PLAN_KEY : APP_KEY;
  saveApp=function(){
    app.currentMonth=currentMonth;
    if(mode==='actual')actualSave();
    else localStorage.setItem(PLAN_KEY,JSON.stringify(app));
  };
  function switchBase(next, selectedMonth = currentMonth, syncPlan = true) {
    if(next===mode)return true;
    saveCurrentParams();
    let target;
    try {
      target=readStored(next==='plan'?PLAN_KEY:APP_KEY);
      if(!target && next==='plan'){target=JSON.parse(JSON.stringify(app));for(const month of Object.values(target.months))delete month.pendingWork;}
      if(!target || typeof target.months!=='object' || !target.months || !target.presets)throw Error();
      // Persist the initial clone before switching so failed storage cannot overwrite fact.
      if(next==='plan' && syncPlan) {
        for(const [key,fact] of Object.entries(app.months)) {
          if(!target.months[key]){target.months[key]=JSON.parse(JSON.stringify(fact));delete target.months[key].pendingWork;}
          const plan=target.months[key];
          const source=fact.shiftCalendar || {};
          const previous=plan.factScheduleSnapshot || {};
          const schedule=plan.shiftCalendar || {};
          const daysOff=fact.scheduledDaysOff || {};
          const priorOff=plan.factDaysOffSnapshot || {};
          const localOff=plan.scheduledDaysOff || {};
          for(const date of new Set([...Object.keys(source),...Object.keys(previous),...Object.keys(daysOff),...Object.keys(priorOff)])) {
            if(!!localOff[date]!==!!priorOff[date]) continue;
            if(JSON.stringify(schedule[date])!==JSON.stringify(previous[date]))continue;
            if(daysOff[date]) localOff[date]=true; else delete localOff[date];
            if(source[date])schedule[date]=source[date].slice();
            else delete schedule[date];
          }
          if(fact.scheduledDaysOff || plan.factDaysOffSnapshot){
            plan.scheduledDaysOff=localOff;
            plan.factDaysOffSnapshot={...daysOff};
          }
          plan.shiftCalendar=schedule;
          plan.factScheduleSnapshot=JSON.parse(JSON.stringify(source));
          const factVacation=fact.vacationDates||{},previousVacation=plan.factVacationSnapshot||{};
          const planVacation=plan.vacationDates||{};
          for(const date of new Set([...Object.keys(factVacation),...Object.keys(previousVacation)])){
            if(!!planVacation[date]!==!!previousVacation[date])continue;
            if(factVacation[date])planVacation[date]=true;else delete planVacation[date];
          }
          plan.vacationDates=planVacation;
          plan.factVacationSnapshot=JSON.parse(JSON.stringify(factVacation));
        }
        localStorage.setItem(PLAN_KEY,JSON.stringify(target));
      }
    }catch(error){alert('Не удалось открыть базу. Текущие данные сохранены.');return false;}
    app=target;mode=next;
    currentMonth=(!syncPlan && target.currentMonth) || selectedMonth || browserMonth();
    const month=ensureMonth(currentMonth);
    el('monthPicker').value=currentMonth;
    writeParams(month.params);resetEntryForm();
    localStorage.setItem(MODE_KEY,mode);
    paintMode();render();
    document.dispatchEvent(new Event('change'));
    return true;
  }
  window.salarySwitchBase = switchBase;
  window.salaryPaintMode = paintMode;
  el('salaryActual').onclick=()=>switchBase('actual');
  el('salaryPlan').onclick=()=>switchBase('plan');
  paintMode();
  if(localStorage.getItem(MODE_KEY)==='plan') {
    if (!switchBase('plan', currentMonth, false)) localStorage.setItem(MODE_KEY, 'actual');
  }
})();

(() => {
  const stats=document.querySelector('.ledger-stats');
  if(stats){
    const box=document.createElement('div');
    box.className='stat';
    box.style.gridColumn='1 / -1';
    box.innerHTML='<span>Всего часов за месяц · смены + выходные + сверхурочные</span><b id="monthlyHoursLedger"></b>';
    stats.prepend(box);
  }
  const first=el('effectiveBaseHours')?.closest('.row');
  const anchor=first || el('effectiveBaseHours')?.parentElement;
  if(anchor){
    const row=document.createElement('div');
    row.className=anchor.className;
    row.innerHTML='<span>Всего часов за месяц</span><b id="monthlyHoursSummary"></b>';
    anchor.before(row);
  }
  const before=render;
  render=function(){
    before();
    const month=ensureMonth(currentMonth),p=effectiveParams(month.params,month.entries||[]);
    const total=round2(num(p.baseHours)+num(p.weekendHours)+num(p.overtimeHours));
    for(const id of ['monthlyHoursLedger','monthlyHoursSummary'])if(el(id))el(id).textContent=qty(total)+' ч';
  };
  render();
})();

(() => {
  // Vacation pay is a separate NET payment: do not tax it again or change salary due.
  defaults.vacationPayNet=0;
  defaults.vacationPayDate='';
  const fields=document.createElement('div');
  fields.id='vacationPayment';
  fields.style.cssText='grid-column:1 / -1;border:1px solid #a47f43;border-radius:16px;padding:14px;background:rgba(242,181,92,.07)';
  fields.innerHTML=`<h3 style="margin:0 0 12px">Отпускные · отдельная выплата</h3><div class="fields">
    <label><div class="label"><span>Отпускные на руки, ₽</span></div><input id="vacationPayNet" inputmode="decimal" placeholder="0" aria-describedby="vacationPayHint"></label>
    <label><div class="label"><span>Дата выплаты</span><span class="hint">необязательно</span></div><input id="vacationPayDate" type="date"></label></div>
    <p class="small" id="vacationPayHint" style="margin-bottom:0;line-height:1.5">Введи сумму, которая пришла на карту, уже после налога. Она добавится к общему доходу этого расчётного месяца и отобразится отдельно от зарплаты. Дата нужна для справки.</p>`;
  el('advance').closest('.fields').append(fields);
  const previousRead=readParams;
  readParams=function(){
    const p=previousRead(),net=round2(Math.max(0,num(el('vacationPayNet').value))),date=el('vacationPayDate').value||'';
    // Keep the payment outside params too: older bootstrap renders rebuild params.
    ensureMonth(currentMonth).vacationPayment={net,date};
    return {...p,vacationPayNet:net,vacationPayDate:date};
  };
  const previousWrite=writeParams;
  writeParams=function(p){
    previousWrite(p);
    const payment=app.months[currentMonth]?.vacationPayment;
    el('vacationPayNet').value=String(Math.max(0,num(payment?.net??p?.vacationPayNet))).replace('.',',');
    el('vacationPayDate').value=payment?.date??p?.vacationPayDate??'';
  };
  const previousCalculate=calculate;
  calculate=function(p,overrides={}){
    const r=previousCalculate(p,overrides);
    const vacationPayNet=round2(Math.max(0,num({...p,...overrides}.vacationPayNet)));
    return {...r,salaryInHand:r.totalInHand,vacationPayNet,totalInHand:round2(r.totalInHand+vacationPayNet)};
  };
  const hero=el('totalInHand').closest('.hero');
  hero.querySelector('.kicker').textContent='Всего на руки за месяц · зарплата, аванс и отпускные';
  el('payNow').previousElementSibling.textContent='Зарплата к выплате · без отпускных';
  el('gross').previousElementSibling.textContent='Начислено по зарплате';
  const advanceCard=document.createElement('div');advanceCard.className='mini';advanceCard.style.marginTop='10px';
  advanceCard.innerHTML='<span>Аванс · выплачено отдельно</span><b class="accent" id="advanceHero"></b>';
  el('payNow').closest('.mini').after(advanceCard);
  const received=document.createElement('div');received.className='mini';received.style.marginTop='10px';
  received.innerHTML='<span>Отпускные · отдельной выплатой</span><b class="accent" id="vacationPayHero"></b><small id="vacationPayDateHero" class="small"></small>';
  hero.append(received);
  const row=document.createElement('div');row.className='row';
  row.innerHTML='<span>Отпускные на руки · отдельно</span><b id="vacationPayOut" class="accent"></b>';
  el('mealOut').closest('.row').after(row);
  function paymentDate(p){
    const value=p.vacationPayDate||'';
    return /^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('.'):'';
  }
  const previousPrint=renderPrint;
  renderPrint=function(params,entries,effective,r){
    previousPrint(params,entries,effective,r);
    const report=el('printReport'),month=ensureMonth(currentMonth);
    const dates=Object.keys(month.vacationDates||{}).filter(date=>date.startsWith(currentMonth+'-')&&month.vacationDates[date]).sort();
    if(dates.length||r.vacationPayNet){
      const title=document.createElement('h2');title.textContent='Отпуск и отпускные';
      const note=document.createElement('p');note.className='p-muted';
      note.textContent='Отпускные на руки: '+money(r.vacationPayNet)+(paymentDate(effective)?' · выплата '+paymentDate(effective):'')+'. Отдельная выплата включена в общий доход; начисления и НДФЛ по зарплате её не содержат.';
      const days=document.createElement('p');days.className='p-muted';
      days.textContent=dates.length?'Отмеченные дни отпуска: '+dates.map(date=>date.split('-').reverse().join('.')).join(', ')+'. Смены в отпуске исключены из расчёта по графику.':'';
      report.querySelector('.p-total').before(title,note,days);
    }
    report.querySelector('.p-total').textContent='Всего на руки с авансом и отпускными: '+money(r.totalInHand);
    const box=report.querySelector('.p-summary .p-box:last-child');
    if(box?.firstChild?.nodeType===3)box.firstChild.textContent='Всего на руки с отпускными';
  };
  const previousRender=render;
  render=function(){
    previousRender();
    const month=ensureMonth(currentMonth),p=effectiveParams(month.params,month.entries||[]),r=calculate(p);
    el('advanceHero').textContent=money(p.advance);
    el('vacationPayHero').textContent=money(r.vacationPayNet);
    el('vacationPayOut').textContent=money(r.vacationPayNet);
    el('vacationPayDateHero').textContent=paymentDate(p)?'Дата выплаты: '+paymentDate(p):'';
  };
  for(const id of ['vacationPayNet','vacationPayDate'])el(id).addEventListener('input',()=>render());
  el('vacationPayNet').addEventListener('blur',()=>{el('vacationPayNet').value=String(Math.max(0,num(el('vacationPayNet').value))).replace('.',',');render();});
  writeParams(ensureMonth(currentMonth).params);
  render();
})();

(() => {
  const forecasts = el('extraHours')?.closest('.weekend');
  if (!forecasts || el('regularShiftForecast')) return;

  const shifts = [
    {icon: '☀️', label: 'Дневная смена', hours: 8, nightHours: 0},
    {icon: '☀️', label: 'Дневная смена', hours: 11.2, nightHours: 0},
    {icon: '🌙', label: 'Ночная смена', hours: 11.5, nightHours: 7.5}
  ];
  const section = document.createElement('section');
  section.id = 'regularShiftForecast';
  section.setAttribute('aria-labelledby', 'regularShiftHeading');
  section.style.marginTop = '16px';
  section.innerHTML = `
    <h3 id="regularShiftHeading" style="margin:0 0 4px">Стоимость обычной смены</h3>
    <p class="small" style="margin:0">Ориентировочная оплата на руки</p>
    <div>${shifts.map(({icon, label, hours, nightHours}) => `
      <div class="row">
        <span><span aria-hidden="true">${icon}</span> ${label} · ${qty(hours)} ч${nightHours
          ? `<br><small class="small">Включая ${qty(nightHours)} ночных ч</small>`
          : ''}</span>
        <b class="accent"></b>
      </div>`).join('')}
    </div>
    <p class="small" style="margin:6px 0 0">Ориентировочная сумма после НДФЛ, без учёта индивидуальных месячных удержаний</p>`;
  forecasts.append(section);
  const amounts = section.querySelectorAll('.row b');

  function renderRegularShiftForecast(params) {
    // Copy only shift-related rates. The exclusions cover both payroll engines.
    const shiftParams = {
      hourlyRate: params.hourlyRate,
      btkPct: params.btkPct,
      timePremiumPct: params.timePremiumPct,
      shopPremiumPct: params.shopPremiumPct,
      districtPct: params.districtPct,
      nightPct: params.nightPct,
      weekendHours: 0,
      overtimeHours: 0,
      overtimeExtraPct: 0,
      overtimeStimPct: 0,
      holidayBonus: 0,
      vacationPayNet: 0,
      advance: 0,
      mealCount: 0,
      mealEmployeePrice: 0,
      mealFullPrice: 0,
      mealSubsidyActual: 0,
      mealDeductionActual: 0,
      taxActualV35: 0,
      taxActual: 0,
      taxPct: 13
    };

    shifts.forEach(({hours, nightHours}, index) => {
      const result = calculate(shiftParams, {baseHours: hours, nightHoursActual: nightHours});
      amounts[index].textContent = money(result.totalInHand);
    });
  }

  // Legacy input listeners call the original render, which passes the active
  // month's parameters to renderLedger on every payroll recalculation.
  const previousRenderLedger = renderLedger;
  renderLedger = function(params, entries) {
    previousRenderLedger(params, entries);
    renderRegularShiftForecast(params);
  };
  renderRegularShiftForecast(app.months[currentMonth].params);
})();

window.salaryArchive?.install();

    window.salaryModules.night_patch = 'ready';
  } catch (error) {
    window.salaryModules.failed = 'night_patch';
    const retry = document.createElement('button');
    retry.textContent = 'Ошибка загрузки. Открыть заново';
    retry.onclick = () => location.reload();
    document.body.replaceChildren(retry);
    throw error;
  }
}
