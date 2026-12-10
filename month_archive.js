// One installation per document, including all independent legacy closures.
window.salaryModules ??= Object.create(null);
if (!window.salaryModules.month_archive && !window.salaryModules.failed) {
  window.salaryModules.month_archive = 'loading';
  try {
(() => {
  if (window.salaryArchive) return;

  const PLAN = 'salaryTrackerPlanV1';
  const MODE = 'salaryTrackerModeV1';
  const PAYROLL = 'salaryTrackerPayrollV1';
  const VIEW = 'salaryTrackerPayrollViewV1';
  const BACKUP = 'salaryTrackerBackupBeforeImportV1';
  const PENDING = 'salaryTrackerImportPendingV1';
  const KEYS = [APP_KEY, PLAN, MODE, PAYROLL, VIEW];
  const MODES = {actual: 'Факт', plan: 'План', payroll: 'Расчётка'};
  const FULL = 'salarytracker-full';
  const MONTH = 'salarytracker-month';
  const VERSION = 2;
  const MAX_FILE_BYTES = 16 * 1024 * 1024;
  const clone = value => JSON.parse(JSON.stringify(value));
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const read = key => JSON.parse(localStorage.getItem(key) ?? 'null');
  const android = typeof normalizeParams !== 'function';
  const mealFields = android ? ['mealEmployeePrice', 'mealFullPrice', 'taxActualV35']
    : ['mealSubsidyActual', 'mealDeductionActual', 'taxActual'];
  const standardMeal = {mode: 'manual', subsidyPerMeal: 209, costPerMeal: 305, hasManual: true};

  // Each id is shared by the official form, archive, and analytical comparison.
  const groups = [
    ['Часы', 'h', [
      ['baseHours', 'Обычные тарифные часы'], ['totalHours', 'Тарифные с выходными'],
      ['weekendHours', 'Выходные'], ['overtimeHours', 'Сверхурочные'],
      ['nightHours', 'Ночные'], ['holidayHours', 'Праздничные часы'],
    ]],
    ['Параметры', '%', [
      ['hourlyRate', 'Часовой тариф', 'money'], ['grade', 'Разряд', 'text'],
      ['btkPct', 'БТК'], ['timePremiumPct', 'Премия повременщикам'],
      ['shopPremiumPct', 'Общецеховая премия'], ['districtPct', 'Районный коэффициент'],
      ['nightPct', 'Ночная доплата'], ['overtimeExtraPct', 'Доплата к сверхурочным'],
      ['overtimeStimPct', 'Стимулирующие сверхурочные'], ['taxPct', 'Расчётная ставка НДФЛ'],
    ]],
    ['Начисления', 'money', [
      ['basePay', 'Оплата по тарифу'], ['timePremium', 'Премия повременщикам'],
      ['districtPay', 'Районный коэффициент'], ['weekendPay', 'Оплата выходных'],
      ['holidayBonus', 'Начисление за праздники'], ['overtimeBase', 'Основная оплата сверхурочных'],
      ['overtimeExtra', 'Доплата за сверхурочные'], ['overtimeStim', 'Стимулирующие сверхурочные'],
      ['nightPay', 'Ночные'], ['btkPay', 'БТК'], ['shopPremium', '400 · Общецеховая премия'],
      ['mealSubsidy', 'Дотация на питание'], ['otherIncome', 'Прочие начисления'],
    ]],
    ['Удержания и итоги', 'money', [
      ['tax', 'НДФЛ'], ['advance', 'Аванс'], ['mealDeduction', 'Удержание за питание'],
      ['otherDeduction', 'Прочие удержания'], ['gross', 'Начислено'], ['payNow', 'К выплате'],
      ['totalInHand', 'Всего на руки'], ['vacationPayNet', 'Отпускные · отдельная выплата'],
    ]],
  ];
  const fields = new Map(groups.flatMap(([, unit, rows]) =>
    rows.map(([id, title, custom]) => [id, {title, unit: custom || unit}])));
  const display = (value, kind) => value === undefined ? '—' : kind === 'money' ? money(value)
    : kind === 'text' ? String(value)
    : new Intl.NumberFormat('ru-RU', {maximumFractionDigits: kind === 'h' ? 6 : 4}).format(value)
      + (kind === 'h' ? ' ч' : ' %');

  function requireValue(test, message) {
    if (!test) throw new Error(message);
  }

  function monthKey(value) {
    return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
  }

  function dateKey(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function numberValue(value, label, min = 0, strings = false) {
    let n = value;
    if (strings && typeof value === 'string' && /^[+-]?\d+(?:[,.]\d+)?$/.test(value.trim())) {
      n = Number(value.trim().replace(',', '.'));
    }
    requireValue(typeof n === 'number' && Number.isFinite(n) && n >= min && Math.abs(n) <= 1e10,
      label + ' — недопустимое число');
    return n;
  }

  function checkJson(value, depth = 0) {
    requireValue(depth < 40, 'Слишком глубокая структура');
    if (typeof value === 'number') requireValue(Number.isFinite(value), 'Число вне допустимого диапазона');
    if (value === null || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      requireValue(!['__proto__', 'constructor', 'prototype'].includes(key), 'Недопустимый ключ');
      checkJson(item, depth + 1);
    }
  }

  function checkClock(value, label, optional) {
    if (optional && (value == null || value === '')) return;
    requireValue(typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value), label + ' — неверное время');
  }

  function validateEntry(entry, key, pending) {
    const label = key + ' · запись журнала';
    requireValue(object(entry) && typeof entry.id === 'string' && /^[\w.:-]{1,128}$/.test(entry.id)
      && dateKey(entry.date) && entry.date.startsWith(key + '-'), label + ' — неверная дата или идентификатор');
    const types = pending ? ['weekend', 'overtime', 'compEarn', 'overtimeComp']
      : [...Object.keys(typeLabels), 'baseMinus', 'overtimeComp'];
    requireValue(types.includes(entry.type), label + ' — неизвестный вид записи');
    if(entry.leaveShiftV1!=null)requireValue(['day','night','short'].includes(entry.leaveShiftV1),label+' — неизвестная смена отгула');
    checkClock(entry.start, label, !pending);
    checkClock(entry.end, label, true);
    for (const name of ['actualHours', 'paidHours']) {
      if (entry[name] != null) entry[name] = numberValue(entry[name], label, 0, true);
    }
    requireValue(entry.comment == null || typeof entry.comment === 'string', label + ' — неверный комментарий');
    return entry;
  }

  function validateMeal(value, key) {
    requireValue(object(value) && ['auto', 'manual'].includes(value.mode)
      && typeof value.hasManual === 'boolean' && (value.mode !== 'manual' || value.hasManual),
      key + ' — неверный режим питания');
    return {
      mode: value.mode,
      hasManual: value.hasManual,
      subsidyPerMeal: numberValue(value.subsidyPerMeal, key + ' · дотация за обед'),
      costPerMeal: numberValue(value.costPerMeal, key + ' · стоимость обеда')
    };
  }

  function normalizeMealParams(p, target) {
    // v6.9 Android totals use the historical field names with a marker.
    // Older per-meal exports without the marker used prices, rather than monthly sums.
    const nativeAndroid = p.__mealV34 === true;
    const legacyPrices = !nativeAndroid && !own(p, 'mealSubsidyActual') && !own(p, 'mealDeductionActual');
    const count = Math.max(0, num(p.mealCount));
    const perMeal = num(p.mealEmployeePrice);
    const fullPerMeal = Math.max(perMeal, num(p.mealFullPrice));
    const subsidy = nativeAndroid ? p.mealEmployeePrice : legacyPrices
      ? p.mealMode === 'payroll' ? round2(count * (fullPerMeal - perMeal)) : 0
      : p.mealSubsidyActual;
    const deduction = nativeAndroid ? p.mealFullPrice : legacyPrices
      ? round2(count * (p.mealMode === 'payroll' ? fullPerMeal : perMeal)) : p.mealDeductionActual;
    const tax = nativeAndroid ? p.taxActualV35 : p.taxActual ?? p.taxActualV35;
    for (const key of ['mealEmployeePrice', 'mealFullPrice', 'mealMode', '__mealV34', 'taxActualV35',
      'mealSubsidyActual', 'mealDeductionActual', 'taxActual']) delete p[key];
    if (target === 'android') {
      Object.assign(p, {mealMode: 'payroll', __mealV34: true,
        mealEmployeePrice: num(subsidy), mealFullPrice: num(deduction), taxActualV35: num(tax)});
    } else {
      Object.assign(p, {mealSubsidyActual: num(subsidy), mealDeductionActual: num(deduction), taxActual: num(tax)});
    }
    return p;
  }

  function validateMonth(month, key) {
    requireValue(object(month) && object(month.params), key + ' — отсутствуют параметры месяца');
    const p = month.params;
    const nonnegative = new Set(['baseHours', 'weekendHours', 'nightHoursActual', 'nightHoursPerShift',
      'nightShifts', 'overtimeHours', 'mealCount', 'mealEmployeePrice', 'mealFullPrice', 'mealSubsidyActual',
      'mealDeductionActual', 'taxActual', 'taxActualV35', 'hourlyRate', 'advance', 'serviceYears',
      'compEarnPerShift', 'extraHours', 'vacationPayNet']);
    for (const name of new Set([...numericIds, ...nonnegative])) {
      if (p[name] != null) p[name] = numberValue(p[name], key + ' · ' + name,
        nonnegative.has(name) ? 0 : -1e10, true);
    }
    for (const name of ['payrollHours', 'nightAutoV45', '__mealV34']) {
      if (p[name] != null) requireValue(typeof p[name] === 'boolean', key + ' — неверный переключатель ' + name);
    }
    if (p.grade != null) requireValue(typeof p.grade === 'string' && p.grade.length <= 40, key + ' — неверный разряд');
    if (p.mealMode != null) requireValue(['simple', 'payroll'].includes(p.mealMode), key + ' — неверный режим питания');
    if (p.mealSettings != null) p.mealSettings = validateMeal(p.mealSettings, key);
    if (p.vacationPayDate != null && p.vacationPayDate !== '') {
      requireValue(dateKey(p.vacationPayDate), key + ' — неверная дата отпускных');
    }
    if (month.vacationPayment != null) {
      requireValue(object(month.vacationPayment), key + ' — неверные отпускные');
      month.vacationPayment.net = numberValue(month.vacationPayment.net, key + ' · отпускные', 0, true);
      requireValue(month.vacationPayment.date == null || month.vacationPayment.date === '' || dateKey(month.vacationPayment.date),
        key + ' — неверная дата отпускных');
    }
    if (month.useShiftCalendar != null) requireValue(typeof month.useShiftCalendar === 'boolean', key + ' — неверный режим графика');
    for (const name of ['shiftCalendar', 'factScheduleSnapshot', 'vacationDates', 'factVacationSnapshot', 'scheduledDaysOff', 'factDaysOffSnapshot']) {
      if (month[name] == null) continue;
      requireValue(object(month[name]), key + ' — повреждён график');
      for (const [date, value] of Object.entries(month[name])) {
        if(name==='scheduledDaysOff' || name==='factDaysOffSnapshot'){
          const shifts=name==='scheduledDaysOff'?month.shiftCalendar:month.factScheduleSnapshot;
          requireValue(dateKey(date) && date.startsWith(key+'-') && value===true && !shifts?.[date]?.length, key+' — неверный выходной');
          continue;
        }
        const isVacation = name === 'vacationDates' || name === 'factVacationSnapshot';
        requireValue(dateKey(date) && date.startsWith(key + '-') && (isVacation
          ? typeof value === 'boolean'
          : Array.isArray(value) && new Set(value).size === value.length && value.every(kind => ['night','day','short'].includes(kind))),
        key + ' — неверная запись графика');
      }
    }
    for (const name of ['entries', 'pendingWork']) {
      if (name === 'pendingWork' && month[name] == null) continue;
      if (month[name] == null) month[name] = [];
      requireValue(Array.isArray(month[name]), key + ' — повреждён журнал');
      const ids = new Set();
      for (const entry of month[name]) {
        validateEntry(entry, key, name === 'pendingWork');
        requireValue(!ids.has(entry.id), key + ' — повтор идентификатора записи');
        ids.add(entry.id);
      }
    }
    return month;
  }

  function validatePresets(presets) {
    if (presets == null) return {gradeRates: {}, servicePcts: {}};
    requireValue(object(presets), 'Неверные тарифные пресеты');
    for (const name of ['gradeRates', 'servicePcts']) {
      if (presets[name] == null) presets[name] = {};
      requireValue(object(presets[name]), 'Неверные тарифные пресеты');
      for (const [key, value] of Object.entries(presets[name])) {
        requireValue(/^\d+(?:\.\d+)?$/.test(key), 'Неверный ключ тарифного пресета');
        presets[name][key] = numberValue(value, 'Тарифный пресет', 0, true);
      }
    }
    return presets;
  }

  function validateBase(value) {
    requireValue(object(value) && object(value.months), 'Отсутствует база месяцев');
    if (value.currentMonth != null && value.currentMonth !== '') {
      requireValue(monthKey(value.currentMonth), 'Неверный выбранный месяц');
    }
    for (const [key, month] of Object.entries(value.months)) {
      requireValue(monthKey(key), 'Неверный ключ месяца');
      validateMonth(month, key);
    }
    value.presets = validatePresets(value.presets);
    return value;
  }

  function officialValue(id, value, strings = false) {
    const {title, unit} = fields.get(id);
    if (unit === 'text') {
      requireValue(typeof value === 'string' && value.trim().length > 0 && value.length <= 40, title + ' — неверный разряд');
      return value.trim();
    }
    const signed = ['gross', 'payNow', 'totalInHand', 'otherIncome', 'otherDeduction'].includes(id);
    const n = numberValue(value, title, signed ? -1e10 : 0, strings);
    if (unit === 'money') requireValue(Math.abs(n * 100 - Math.round(n * 100)) < 0.0002, title + ' — максимум две цифры после запятой');
    return n;
  }

  function validatePayrollMonth(data) {
    requireValue(object(data) && object(data.values), 'Отсутствуют поля расчётки');
    for (const [id, entry] of Object.entries(data.values)) {
      requireValue(fields.has(id) && object(entry) && ['official', 'draft'].includes(entry.source), 'Неверное поле расчётки');
      entry.value = officialValue(id, entry.value);
    }
    return data;
  }

  function validatePayroll(base) {
    requireValue(object(base) && base.version === 1 && object(base.months), 'Не поддерживается схема базы расчёток');
    for (const [key, month] of Object.entries(base.months)) {
      requireValue(monthKey(key), 'Неверный месяц расчётки');
      validatePayrollMonth(month);
    }
    return base;
  }

  function selection(value) {
    requireValue(object(value) && own(MODES, value.mode) && monthKey(value.month)
      && ['actual','plan'].includes(value.calculationMode)
      && (value.mode === 'payroll' || value.mode === value.calculationMode), 'Неверный активный режим или месяц');
    return value;
  }

  function parseArchive(input, native = false) {
    checkJson(input);
    requireValue(object(input), 'Ожидается JSON-объект SalaryTracker');
    if (input.format === FULL && input.schemaVersion === VERSION) {
      const {bases} = input;
      requireValue(object(bases) && own(bases, 'plan'), 'Отсутствуют базы архива');
      validateBase(bases.actual);
      if (bases.plan !== null) validateBase(bases.plan);
      validatePayroll(bases.payroll);
      const view = selection(input.selection);
      requireValue(view.calculationMode !== 'plan' || bases.plan !== null, 'В архиве отсутствует активный План');
      return {bases, view, replace: true};
    }
    if (input.format === MONTH && input.schemaVersion === VERSION) {
      requireValue(own(MODES, input.mode) && monthKey(input.month), 'Неверный режим или месяц экспорта');
      const validate = input.mode === 'payroll' ? validatePayrollMonth : validateMonth;
      return {data: validate(input.data, input.month), month: input.month, target: input.mode};
    }
    requireValue(input.schemaVersion == null || input.schemaVersion === 1, 'Неподдерживаемая версия архива');
    if (native && typeof input[APP_KEY] === 'string') {
      const actual = JSON.parse(input[APP_KEY]);
      const plan = input[PLAN] == null ? null : JSON.parse(input[PLAN]);
      checkJson(actual);
      checkJson(plan);
      validateBase(actual);
      if (plan !== null) validateBase(plan);
      const mode = input[MODE] === 'plan' && plan ? 'plan' : 'actual';
      const selected = (mode === 'plan' ? plan : actual).currentMonth || actual.currentMonth || browserMonth();
      return {bases: {actual, plan}, view: {mode, calculationMode: mode, month: selected}, replace: true};
    }
    const mode = ['actual', 'plan'].includes(input.mode) ? input.mode : null;
    if (input.format === MONTH) {
      requireValue(monthKey(input.month), 'Неверный месяц экспорта');
      return {data: validateMonth(input.data, input.month), month: input.month, target: mode};
    }
    requireValue(input.format === FULL || input.format == null, 'Файл другого формата');
    const base = input.format === FULL ? input.app : input.months ? input : input.app;
    return {base: validateBase(base), target: mode};
  }

  function rawSnapshot() {
    return Object.fromEntries(KEYS.map(key => [key, localStorage.getItem(key)]));
  }

  function writeRaw(key, value) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }

  function savedRaw() {
    const saved = read(BACKUP);
    requireValue(object(saved) && KEYS.every(key => own(saved, key)
      && (saved[key] === null || typeof saved[key] === 'string')), 'Копия перед импортом повреждена');
    return saved;
  }

  function rollback() {
    if (!localStorage.getItem(PENDING)) return false;
    const saved = savedRaw();
    const changed = KEYS.filter(key => localStorage.getItem(key) !== saved[key]);
    // Free space before putting back the previous values after a quota failure.
    changed.forEach(key => localStorage.removeItem(key));
    changed.forEach(key => writeRaw(key, saved[key]));
    localStorage.removeItem(PENDING);
    return true;
  }

  function transaction(writes) {
    requireValue(!localStorage.getItem(PENDING), 'Сначала необходимо восстановить предыдущий импорт');
    const previous = rawSnapshot();
    // If the copy cannot be written, no database writes have started.
    localStorage.setItem(BACKUP, JSON.stringify(previous));
    requireValue(JSON.stringify(savedRaw())===JSON.stringify(previous),'Не удалось проверить копию. Сброс отменён.');
    localStorage.setItem(PENDING, '1');
    try {
      for (const key of KEYS) if (own(writes, key)) writeRaw(key, writes[key]);
      localStorage.removeItem(PENDING);
    } catch (error) {
      try { rollback(); }
      catch (_) { throw new Error('Восстановление ожидает записи. Не очищай данные приложения.'); }
      throw new Error('Импорт отменён. Исходные данные восстановлены.');
    }
  }

  function payrollBase() {
    return read(PAYROLL) ?? {version: 1, months: {}};
  }

  function mapBase(base, target) {
    if (!base) return null;
    const transformed = clone(base);
    for (const month of Object.values(transformed.months)) normalizeMealParams(month.params, target);
    return transformed;
  }

  function dbFor(mode) {
    return mode === 'payroll' ? payrollBase() : read(mode === 'plan' ? PLAN : APP_KEY);
  }

  function liveSelection() {
    const saved = read(VIEW);
    const underlying = localStorage.getItem(MODE) === 'plan' ? 'plan' : 'actual';
    return saved?.mode === 'payroll' ? {mode: 'payroll', calculationMode: underlying, month: saved.month}
      : {mode: underlying, calculationMode: underlying, month: currentMonth};
  }

  function snapshot() {
    requireValue(!localStorage.getItem(PENDING), 'Восстановление импорта ещё не завершено');
    return {format: FULL, schemaVersion: VERSION, exportedAt: new Date().toISOString(),
      selection: liveSelection(),
      bases: {actual: mapBase(dbFor('actual'), 'portable'),
        plan: mapBase(dbFor('plan'), 'portable'), payroll: payrollBase()}};
  }

  function mergePresets(existing, incoming) {
    return {
      gradeRates: {...existing?.gradeRates, ...incoming.gradeRates},
      servicePcts: {...existing?.servicePcts, ...incoming.servicePcts},
    };
  }

  function diffMonths(mode, oldBase, nextBase, describeMissing) {
    const old = Object.keys(oldBase?.months ?? {});
    const incoming = nextBase?.months ?? {};
    const replaced = old.filter(key => own(incoming, key)).sort();
    const removed = describeMissing ? old.filter(key => !own(incoming, key)).sort() : [];
    return [replaced.length ? MODES[mode] + ' — заменить месяцы ' + replaced.map(monthTitle).join(', ') : '',
      removed.length ? MODES[mode] + ' — удалить отсутствующие в копии месяцы ' + removed.map(monthTitle).join(', ') : ''].filter(Boolean);
  }

  function prepareImport(parsed, target) {
    const result = {}, changes = [];
    const storage = {actual: APP_KEY, plan: PLAN, payroll: PAYROLL};
    const today = browserMonth();
    const before = liveSelection();
    const nativeTarget = android ? 'android' : 'portable';
    const setBase = (mode, base) => {
      const existing = dbFor(mode);
      changes.push(...diffMonths(mode, existing, base, parsed.replace));
      const data = mode === 'payroll' ? base : mapBase(base, nativeTarget);
      result[storage[mode]] = data === null ? null : JSON.stringify(data);
    };
    if (parsed.bases) {
      for (const mode of Object.keys(storage)) if (own(parsed.bases, mode)) setBase(mode, parsed.bases[mode]);
    } else {
      requireValue(own(storage, target), 'Выбери целевой режим');
      const current = dbFor(target) ?? (target === 'payroll' ? {version: 1, months: {}}
        : {version: app.version, currentMonth: today, months: {}, presets: {gradeRates: {}, servicePcts: {}}});
      const incoming = parsed.base ?? {months: {[parsed.month]: parsed.data}};
      changes.push(...diffMonths(target, current, incoming, false));
      const imported = target === 'payroll' ? incoming : mapBase(incoming, nativeTarget);
      current.months = {...current.months, ...imported.months};
      if (incoming.presets) current.presets = mergePresets(current.presets, incoming.presets);
      result[storage[target]] = JSON.stringify(current);
    }
    const view = parsed.view ?? before;
    result[MODE] = view.calculationMode;
    result[VIEW] = view.mode === 'payroll' ? JSON.stringify({mode: 'payroll', month: view.month}) : null;
    if (parsed.view && view.mode !== 'payroll') {
      const key = storage[view.calculationMode];
      const data = JSON.parse(result[key]);
      data.currentMonth = view.month;
      result[key] = JSON.stringify(data);
    }
    const message = changes.length ? changes.join('\n') : 'Добавить данные из архива?';
    return {result, message};
  }

  function saveFile(name, data) {
    if(window.salaryLab?.active)return;
    const text = JSON.stringify(data, null, 2);
    if (window.AndroidBridge?.saveTextFile) {
      window.AndroidBridge.saveTextFile(name, text);
      return;
    }
    const url = URL.createObjectURL(new Blob([text], {type:'application/json;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function prepareNative(input) {
    return prepareImport(parseArchive(input, true), null);
  }

  const resetHistoryKey='salaryMonthResetHistoryV1';
  const resetKeys={actual:APP_KEY,plan:PLAN,payroll:PAYROLL};
  function resetHistory(){
    const history=read(resetHistoryKey)??[];
    requireValue(Array.isArray(history),'История копий повреждена');
    return history;
  }
  async function digest(value){
    const bytes=new TextEncoder().encode(JSON.stringify(value));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function monthOperation(mode,month,kind,before,after,expectedRaw){
    const key=resetKeys[mode];
    const record={id:crypto.randomUUID(),created:new Date().toISOString(),mode,month,kind,
      fields:Object.keys(before??{}),before,afterHash:await digest(after)};
    const hash=await digest(record);
    requireValue(!localStorage.getItem(PENDING)&&localStorage.getItem(key)===expectedRaw,'Данные изменились. Откройте месяц заново.');
    const db=JSON.parse(expectedRaw);
    if(after===null)delete db.months[month];else db.months[month]=after;
    const history=resetHistory();history.push({record,hash});
    const saved=JSON.stringify(history);
    localStorage.setItem(resetHistoryKey,saved);
    requireValue(localStorage.getItem(resetHistoryKey)===saved,'Копия не прошла проверку');
    localStorage.setItem(key,JSON.stringify(db));
    location.reload();
  }
  function sameResetSelection(selection){
    const live=liveSelection();
    return ['month','mode','calculationMode'].every(key=>live[key]===selection[key]);
  }
  async function inspectReset(id,selection){
    const item=resetHistory().find(item=>item.record.id===id);
    requireValue(item&&await digest(item.record)===item.hash,'Нарушена целостность копии');
    const {mode,month,before}=item.record;
    requireValue(mode===selection.mode&&month===selection.month&&sameResetSelection(selection),'Изменился выбранный месяц');
    if(before!==null){
      checkJson(before);
      if(mode==='payroll')validatePayrollMonth(clone(before));else validateMonth(clone(before),month);
    }
    const raw=localStorage.getItem(resetKeys[mode]);
    const current=JSON.parse(raw).months[month]??null;
    return {record:item.record,raw,current,conflict:await digest(current)!==item.record.afterHash};
  }

  window.salaryArchive = {
    snapshot,
    resetCopies(selection){
      return resetHistory().map(item=>item.record).filter(r=>r.mode===selection.mode&&r.month===selection.month).reverse();
    },
    inspectReset,
    async restoreReset(id,selection,confirmedRaw){
      const {record,raw,current}=await inspectReset(id,selection);
      requireValue(raw===confirmedRaw,'Данные изменились после подтверждения');
      await monthOperation(record.mode,record.month,'restore',current,record.before,raw);
    },
    async resetSelected(kind,selection){
      requireValue(sameResetSelection(selection),'Изменился выбранный месяц');
      const {mode,month}=selection;
      const key={actual:APP_KEY,plan:PLAN,payroll:PAYROLL}[mode];
      const raw=localStorage.getItem(key),db=JSON.parse(raw),m=db?.months?.[month];
      const before=m?clone(m):null;
      requireValue(m&&['journal','schedule','full'].includes(kind),'Нет сохранённых данных для сброса');
      if(mode==='payroll'){
        requireValue(kind==='full','Для Расчётки доступен только полный сброс');
        delete db.months[month];
      }else if(kind==='full'){
        db.months[month]=makeMonth();
      }else{
        m.entries=[];delete m.pendingWork;
        if(kind==='schedule'){
          m.shiftCalendar={};m.scheduledDaysOff={};m.vacationDates={};
        }
      }
      await monthOperation(mode,month,kind,before,db.months[month]??null,raw);
    },
    previewNative: input => prepareNative(input).message,
    restoreNative: input => { if(window.salaryLab?.active)return false; transaction(prepareNative(input).result); return true; },
    install,
    readView() {
      const selected = liveSelection();
      const official = dbFor('payroll').months[selected.month]?.values ?? {};
      return {
        ...selected,
        official,
        derived: derivedTotals(official),
        factMonth: dbFor('actual')?.months[selected.month],
      };
    },
  };

  let needsRecovery = false;
  let installed = false;
  try { needsRecovery = rollback(); }
  catch (_) { needsRecovery = true; }
  if (needsRecovery && !localStorage.getItem(PENDING)) location.reload();

  function install() {
    if (installed) return;
    installed = true;
    if (needsRecovery) {
      if (localStorage.getItem(PENDING)) {
        const message = document.createElement('p');
        message.className = 'card';
        message.textContent = 'Не удалось восстановить импорт. Перезапусти приложение, не очищая данные.';
        document.querySelector('.wrap').replaceChildren(message);
      }
      return;
    }
    installMeals();
    installViews();
  }

  function installMeals() {
    const [subsidyId, deductionId] = mealFields;
    const count = el('mealCount'), subsidy = el(subsidyId), deduction = el(deductionId);
    const panel = document.createElement('details');
    panel.id = 'mealSettingsPanel';
    panel.className = 'card';
    panel.style.gridColumn = '1 / -1';
    panel.innerHTML = `<summary>Питание <span id="mealSettingsSummary"></span></summary>
      <div class="fields">
        <label><span>Дотация за обед, ₽</span><input id="mealSubsidyPerMeal" inputmode="decimal"></label>
        <label><span>Полная стоимость обеда, ₽</span><input id="mealCostPerMeal" inputmode="decimal"></label>
      </div>
      <label id="mealManualLabel"><input id="mealManual" type="checkbox"> Ввести суммы вручную по расчётке</label>
      <div id="mealMonthly" class="fields"></div>
      <p class="small" id="mealOwnPart"></p>
      <p class="small" id="mealValueWarning" role="status"></p>`;
    count.closest('label').before(panel);
    panel.querySelector('.fields').prepend(count.closest('label'));
    panel.querySelector('#mealMonthly').append(subsidy.closest('label'), deduction.closest('label'));
    const manual = el('mealManual'), price = el('mealCostPerMeal'), aid = el('mealSubsidyPerMeal');
    const parseAmount = value => round2(Math.max(0, Math.min(1e8, num(value))));
    const portions = value => Math.max(0, Math.min(1e6, Math.floor(num(value))));
    const decimal = value => String(value).replace('.', ',');
    const settings = p => p.mealSettings ?? standardMeal;
    const monthly = p => {
      const plan = settings(p);
      const n = portions(p.mealCount);
      return plan.mode === 'auto' ? [round2(n * plan.subsidyPerMeal), round2(n * plan.costPerMeal)]
        : [num(p[subsidyId]), num(p[deductionId])];
    };
    const previousCalculate = calculate;
    calculate = function(params, overrides = {}) {
      const p = {...params, ...overrides};
      if (!p.mealSettings) return previousCalculate(p);
      const [calculatedSubsidy, calculatedDeduction] = monthly(p);
      return previousCalculate({...p, [subsidyId]: calculatedSubsidy, [deductionId]: calculatedDeduction});
    };
    const previousMakeMonth = makeMonth;
    makeMonth = function(fromParams) {
      const month = previousMakeMonth(fromParams);
      if (fromParams) {
        month.params.mealSettings = {...settings(fromParams)};
        for (const id of ['mealCount', subsidyId, deductionId]) month.params[id] = num(fromParams[id]);
      }
      return month;
    };
    const previousEnsureMonth = ensureMonth;
    ensureMonth = function(key) {
      const existing = app.months[key];
      const month = previousEnsureMonth(key);
      if (!existing) {
        const previous = Object.keys(app.months).filter(candidate => candidate < key).sort().at(-1);
        const prices = settings(app.months[previous]?.params ?? {});
        month.params.mealSettings = {...prices, mode: 'auto', hasManual: false};
        for (const id of ['mealCount', subsidyId, deductionId]) month.params[id] = 0;
      }
      return month;
    };
    const previousRead = readParams;
    readParams = function() {
      const p = previousRead();
      const saved = app.months[currentMonth]?.params ?? {};
      p.mealCount = portions(count.value);
      p[subsidyId] = manual.checked ? parseAmount(subsidy.value) : num(saved[subsidyId]);
      p[deductionId] = manual.checked ? parseAmount(deduction.value) : num(saved[deductionId]);
      p.mealSettings = {
        mode: manual.checked ? 'manual' : 'auto',
        hasManual: manual.checked || settings(saved).hasManual,
        subsidyPerMeal: parseAmount(aid.value),
        costPerMeal: parseAmount(price.value)
      };
      return p;
    };
    const paintMeals = (p, report) => {
      const {mode} = settings(p);
      const [aidTotal, priceTotal] = report ? [report.mealSubsidy, report.mealDeduction] : monthly(p);
      if (mode === 'auto') {
        subsidy.value = decimal(aidTotal);
        deduction.value = decimal(priceTotal);
      }
      subsidy.readOnly = deduction.readOnly = mode === 'auto';
      el('mealSettingsSummary').textContent = '· ' + (mode === 'auto' ? 'автоматически' : 'вручную');
      const ownPart = round2(priceTotal - aidTotal);
      el('mealOwnPart').textContent = 'Собственная часть до НДФЛ · ' + money(ownPart);
      el('mealValueWarning').textContent = ownPart < 0
        ? 'Удержание меньше дотации. В расчёте используются обе суммы как введены.' : '';
      const n = portions(p.mealCount);
      if (el('mealAvgFull')) el('mealAvgFull').textContent = n + ' / ' + money(n ? priceTotal / n : 0);
      if (el('mealAvgOwn')) el('mealAvgOwn').textContent = money(n ? ownPart / n : 0);
    };
    const previousWrite = writeParams;
    writeParams = function(p) {
      previousWrite(p);
      const config = settings(p);
      manual.checked = config.mode === 'manual';
      aid.value = decimal(config.subsidyPerMeal);
      price.value = decimal(config.costPerMeal);
      paintMeals(p);
    };
    const previousPrint = renderPrint;
    renderPrint = function(params, entries, effective, result) {
      previousPrint(params, entries, effective, result);
      paintMeals(params, result);
    };
    for (const input of [price, aid]) input.addEventListener('input', () => render());
    count.addEventListener('blur', () => { count.value = portions(count.value); });
    manual.addEventListener('change', () => {
      const saved = app.months[currentMonth].params;
      if (manual.checked) {
        const [s, d] = settings(saved).hasManual ? [saved[subsidyId], saved[deductionId]] : monthly(saved);
        subsidy.value = decimal(num(s));
        deduction.value = decimal(num(d));
      }
      render();
    });
    writeParams(ensureMonth(currentMonth).params);
    render();
  }

  function calculatedFields(mode, key) {
    const base = dbFor(mode), month = base?.months[key];
    if (!month) return {};
    const p = effectiveParams({...defaults, ...month.params,
      vacationPayNet: month.vacationPayment?.net ?? month.params.vacationPayNet}, month.entries ?? [], month,
    {months: base.months, monthKey: key});
    const result = calculate(p);
    const fromParams = ['baseHours', 'weekendHours', 'overtimeHours', 'hourlyRate', 'grade', 'btkPct',
      'timePremiumPct', 'shopPremiumPct', 'districtPct', 'nightPct', 'overtimeExtraPct', 'overtimeStimPct',
      'taxPct', 'holidayBonus', 'advance'];
    const values = Object.fromEntries(fromParams.map(id => [id, p[id]]));
    for (const id of fields.keys()) if (own(result, id)) values[id] = result[id];
    return values;
  }

  function derivedTotals(values) {
    const get = id => values[id]?.source === 'official' ? values[id].value : undefined;
    const earningIds = groups[2][2].map(([id]) => id);
    const allKnown = inputs => inputs.every(value => typeof value === 'number');
    const earned = earningIds.map(get);
    const gross = get('gross') ?? (allKnown(earned) ? round2(earned.reduce((sum, value) => sum + value, 0)) : undefined);
    const deductions = [get('tax'), get('advance'), get('mealDeduction'), get('otherDeduction')];
    const due = get('payNow') ?? (gross !== undefined && allKnown(deductions)
      ? round2(deductions.reduce((sum, value) => sum - value, gross)) : undefined);
    const received = [due, get('advance'), get('vacationPayNet')];
    const total = get('totalInHand') ?? (allKnown(received) ? round2(received.reduce((sum, value) => sum + value, 0)) : undefined);
    return {gross, payNow: due, totalInHand: total};
  }

  function installViews() {
    const controls = el('salaryModes');
    const wrap = document.querySelector('.wrap');
    if (!controls || el('salaryPayroll')) return;
    const style = document.createElement('style');
    style.textContent = `
      #salaryModes {display:flex;flex-wrap:wrap}
      #salaryModes button {min-height:44px;padding:8px 14px;flex:0 1 auto}
      #salaryPayrollPanel,#monthArchiveCard {margin:14px 0}
      #salaryPayrollPanel [hidden],#monthArchiveCard [hidden] {display:none!important}
      #salaryPayrollPanel .body {display:grid;gap:12px}
      #salaryPayrollPanel details,#mealSettingsPanel {padding:10px 12px}
      #salaryPayrollPanel summary,#mealSettingsPanel summary {padding:8px 0;cursor:pointer;font-weight:650}
      #salaryPayrollPanel .fields {margin:10px 0}
      #salaryPayrollPanel .fields label {min-width:0}
      #salaryPayrollPanel p {margin:6px 0}
      #salaryPayrollPanel .actions,#monthArchiveCard .actions {display:flex;gap:8px;flex-wrap:wrap}
      #salaryPayrollPanel button,#monthArchiveCard button {min-height:44px}
      #salaryPayrollPanel label small {display:block}
      #salaryCompare {width:100%;border-collapse:collapse;font-size:.94rem}
      #salaryCompare td,#salaryCompare th {padding:8px 5px;text-align:right;overflow-wrap:anywhere;white-space:normal}
      #salaryCompare [scope="row"] {text-align:left}
      #salaryCompare [colspan] {text-align:left;padding-top:16px}
      #salaryCompare .salary-status {display:block;font-size:.75rem}
      #salaryComparePairLabel {display:none}
      #mealManualLabel {display:flex;align-items:center;gap:6px;margin:10px 0}
      #mealManualLabel input {width:auto}
      #salaryImportDialog {width:min(440px,92vw);max-height:85vh;color:#f5f7ff;background:#142a40;border:1px solid #6f899e;border-radius:12px}
      #salaryImportDialog::backdrop {background:#0009}
      #salaryImportDialog pre {font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}
      #salaryImportDialog form {display:grid;gap:12px}
      body[data-salary-mode=payroll] .wrap > main,body[data-salary-mode=payroll] #shiftCalendar,
      body[data-salary-mode=payroll] .month-info,
      body[data-salary-mode=payroll] #printBtn,body[data-salary-mode=payroll] #resetMonthBtn {display:none!important}
      @media(max-width:620px) {
        #salaryComparePairLabel {display:block}
        #salaryCompare,#salaryCompare thead,#salaryCompare tbody {display:block}
        #salaryCompare thead tr,#salaryCompare tbody tr[data-field] {
          display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 10px
        }
        #salaryCompare thead tr th:first-child,#salaryCompare.hide-plan .plan,
        #salaryCompare.hide-fact .actual,#salaryCompare.hide-payroll .payroll {display:none}
        #salaryCompare tbody tr[data-field] {padding:8px 0;border-bottom:1px solid rgba(145,166,189,.2)}
        #salaryCompare [scope="row"] {grid-column:1/-1}
        #salaryCompare td,#salaryCompare th {text-align:left;padding:4px 0}
        #salaryCompare .salary-status {hyphens:auto}
      }
      @media(max-width:360px) {
        #salaryPayrollPanel .fields {grid-template-columns:minmax(0,1fr)}
      }
    `;
    document.head.append(style);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'salaryPayroll';
    toggle.textContent = MODES.payroll;
    controls.insertBefore(toggle, el('salaryModeHint'));
    const sheet = document.createElement('section');
    sheet.id = 'salaryPayrollPanel';
    sheet.className = 'card';
    sheet.hidden = true;
    sheet.innerHTML = `<div class="card-head"><h2>Расчётка</h2></div>
      <div class="body">
        <p id="salaryPayrollStatus" role="status"></p>
        <div class="actions">
          <button type="button" class="primary" id="salaryPayrollCreate">Создать пустую расчётку</button>
          <button type="button" class="ghost" id="salaryPayrollCopy">Заполнить из Факта</button>
          <button type="button" class="ghost" id="salaryPayrollConfirm">Подтвердить предварительные суммы</button>
        </div>
        <details id="sheetControl"><summary>Контроль официальных сумм</summary><div id="sheetChecks"></div></details><div id="salaryOfficialFields"></div>
        <details id="salaryCompareSection"><summary>Сверка начислений</summary>
          <label id="salaryComparePairLabel"><span>Сравнить</span><select id="salaryComparePair">
            <option value="hide-plan">Расчётка и Факт</option>
            <option value="hide-fact">Расчётка и План</option>
            <option value="hide-payroll">План и Факт</option>
          </select></label>
          <p id="salaryDifferenceDirection">Разница · Расчётка − Факт</p>
          <div class="st-compare-overview" id="salaryComparisonTotals"></div>
          <div class="st-compare-controls">
            <label><span>Раздел</span><select id="salaryCompareGroup">
              <option value="">Все показатели</option><option value="Часы">Часы</option>
              <option value="Параметры">Параметры</option><option value="Начисления">Начисления</option>
              <option value="Удержания">Удержания</option><option value="Итоги">Итоги</option>
            </select></label>
            <label class="st-checkbox"><input type="checkbox" id="salaryOnlyDifferences"> Только расхождения</label>
          </div>
          <p id="salaryCompareEmpty" hidden>По выбранному фильтру расхождений нет.</p>
          <table id="salaryCompare"><thead><tr><th>Показатель</th><th class="plan">План</th>
            <th class="actual">Факт</th><th class="payroll">Расчётка</th><th>Разница</th></tr></thead><tbody></tbody></table>
        </details>
      </div>`;
    wrap.querySelector('main').before(sheet);
    const archive = document.createElement('section');
    archive.id = 'monthArchiveCard';
    archive.className = 'card';
    archive.innerHTML = `<div class="card-head"><h2>Архив и резервные копии</h2></div>
      <div class="body">
        <p id="salaryArchiveSelection" class="small"></p>
        <div class="actions">
          <button type="button" class="ghost" id="monthArchiveSave">Экспорт этого месяца</button>
          <button type="button" class="ghost" id="monthArchiveSaveAll">Экспорт всех трёх баз</button>
          <button type="button" class="ghost" id="monthArchiveOpen">Импорт JSON</button>
          <button type="button" class="ghost" id="salaryRestoreImportBackup">Копия до импорта</button>
        </div>
        <label>Сохранённые месяцы <select id="salarySavedMonths"></select></label>
        <input id="monthArchiveFileInput" type="file" accept="application/json,.json" hidden>
      </div>`;
    (wrap.querySelector('.footer') ?? sheet).before(archive);
    const dialog = document.createElement('dialog');
    dialog.id = 'salaryImportDialog';
    dialog.innerHTML = `<form>
      <h2>Импорт архива</h2>
      <label id="salaryLegacyTarget">Сохранить старый архив в режиме
        <select id="salaryImportTarget"><option value="">Выбери режим</option><option value="actual">Факт</option>
          <option value="plan">План</option></select>
      </label>
      <pre id="salaryImportPreview"></pre>
      <div class="actions"><button type="button" id="salaryImportCancel">Отмена</button>
        <button type="submit" class="primary" id="salaryImportApply">Импортировать</button></div>
    </form>`;
    wrap.append(dialog);

    const picker = el('monthPicker');
    const status = el('salaryPayrollStatus');
    let view = false, sheetKey = null;
    function showChecks(values) {
      const panel = el('sheetChecks');
      panel.replaceChildren();
      const [year,month]=sheetKey.split('-').map(Number);
      for(const [id,record] of Object.entries(values)){
        if(fields.get(id)?.unit!=='h'||record.value<=new Date(year,month,0).getDate()*24)continue;
        const warning=document.createElement('p');
        warning.textContent='⚠ '+fields.get(id).title+' · больше часов, чем в месяце. Проверьте, не введена ли сумма в рублях. Значение сохранено.';
        warning.style.color='#F4C77D';
        panel.append(warning);
      }
      const officialValue = id => values[id]?.source === 'official' ? values[id].value : undefined;
      function check(title, ids, target, sign) {
        const known = ids.filter(id => officialValue(id) !== undefined);
        const sum = known.reduce((total,id) => total + Math.round(officialValue(id)*100),0);
        const line = document.createElement('p');
        line.textContent = title + ' · ' + known.length + '/' + ids.length + ' · ' + (known.length ? money(sum/100) : 'нет данных');
        const expected = officialValue(target);
        if (expected !== undefined) line.textContent += ' · по расчётке ' + money(expected);
        if (known.length !== ids.length || expected === undefined) {
          line.textContent += ' · неполные данные';
        } else {
          const delta = sign * sum - Math.round(expected*100);
          line.textContent += delta ? ' · ⚠ расхождение ' + money(delta/100) : ' · совпадает';
          if (delta) line.style.color = '#F4C77D';
        }
        panel.append(line);
      }
      check('Сумма начислений',groups[2][2].map(([id])=>id),'gross',1);
      const deductions = ['tax','advance','mealDeduction','otherDeduction'];
      const gross = officialValue('gross');
      const due = officialValue('payNow');
      const known = deductions.filter(id => officialValue(id) !== undefined);
      const total = known.reduce((n,id)=>n+Math.round(officialValue(id)*100),0);
      const line = document.createElement('p');
      line.textContent = 'Удержания и аванс · '+known.length+'/4 · '+(known.length ? money(total/100) : 'нет данных');
      if (known.length === 4 && gross !== undefined && due !== undefined) {
        const control = Math.round(gross*100)-total;
        const delta = control-Math.round(due*100);
        line.textContent += ' · к выплате по расчёту '+money(control/100)+' · официально '+money(due);
        line.textContent += delta ? ' · ⚠ расхождение '+money(delta/100) : ' · совпадает';
        if(delta) line.style.color='#F4C77D';
      } else line.textContent += ' · неполные данные';
      panel.append(line);
    }
    let pendingImport = null, previewState = null;
    const inputs = new Map(), sheetDerived = new Map(), badges = new Map();
    const official = key => payrollBase().months[key];
    for (const [title, , rows] of groups) {
      const section = document.createElement('details');
      section.innerHTML = '<summary></summary><div class="fields"></div>';
      section.firstChild.textContent = title;
      const form = section.lastChild;
      for (const [id] of rows) {
        const field = fields.get(id);
        const label = document.createElement('label');
        const name = document.createElement('span');
        name.textContent = field.title + (field.unit === 'text' ? '' : field.unit === 'money' ? ', ₽' : ', ' + (field.unit === 'h' ? 'ч' : '%'));
        const input = document.createElement('input');
        input.id = 'official-' + id;
        input.inputMode = field.unit === 'text' ? 'text' : 'decimal';
        input.autocomplete = 'off';
        const badge = document.createElement('small');
        badge.id = input.id + '-state';
        input.setAttribute('aria-describedby', badge.id);
        label.append(name, input, badge);
        if (['gross', 'payNow', 'totalInHand'].includes(id)) {
          const note = document.createElement('small');
          sheetDerived.set(id, note);
          label.append(note);
        }
        input.addEventListener('change', () => saveField(id, input));
        inputs.set(id, input);
        badges.set(id, badge);
        form.append(label);
      }
      el('salaryOfficialFields').append(section);
    }

    function savePayroll(base) {
      localStorage.setItem(PAYROLL, JSON.stringify(base));
      paintSheet();
      paintArchive();
    }

    function saveField(id, input) {
      const db = payrollBase();
      const month = db.months[sheetKey];
      if (!month) return;
      try {
        const value = input.value.trim();
        if (value) month.values[id] = {value: officialValue(id, value, true), source: 'official'};
        else delete month.values[id];
        savePayroll(db);
      } catch (error) {
        paintSheet();
        status.textContent = error.message || 'Не удалось сохранить поле';
      }
    }

    function compareRow(id, a, b, row, derived, pair) {
      const {title, unit} = fields.get(id);
      const tr = document.createElement('tr');
      tr.dataset.field = id;
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = title;
      tr.append(th);
      for (const [mode, value] of [['plan', a], ['actual', b], ['payroll', row?.value ?? derived]]) {
        const cell = document.createElement('td');
        cell.className = mode;
        cell.textContent = display(value, unit);
        if (mode === 'payroll' && (row?.source === 'draft' || (row == null && derived !== undefined))) {
          cell.textContent += row ? ' · предварительно' : ' · расчётный';
        }
        tr.append(cell);
      }
      const cell = document.createElement('td');
      cell.className = 'difference';
      const referenceIsPlan = pair !== 'hide-plan';
      const reference = referenceIsPlan ? a : b;
      const compareFact = pair === 'hide-payroll';
      const compared = compareFact ? b : row?.value;
      let state = compareFact ? 'Нет данных Факта' : 'Нет официальных данных';
      tr.dataset.differs = 'false';
      if (!compareFact && row?.source === 'draft') state = 'Предварительное значение';
      if (compared !== undefined && (compareFact || row?.source === 'official')) {
        if (reference === undefined) state = referenceIsPlan ? 'Нет данных Плана' : 'Нет данных Факта';
        else {
          const equal = unit === 'text' ? compared === reference : unit === 'money'
            ? round2(compared - reference) === 0 : Math.abs(compared - reference) < 1e-8;
          state = equal ? 'Совпадает' : 'Расхождение';
          tr.dataset.differs = String(!equal);
          cell.textContent = unit === 'text' ? '—' :
            display(unit === 'money' ? round2(compared - reference) : compared - reference, unit);
        }
      }
      const description = document.createElement('span');
      description.className = 'salary-status';
      description.textContent = state;
      cell.append(description);
      tr.append(cell);
      return tr;
    }

    const narrowComparison = window.matchMedia('(max-width:620px)');
    function paintComparison() {
      const {month} = liveSelection();
      const values = official(month)?.values ?? {}, derived = derivedTotals(values);
      const plan = calculatedFields('plan', month);
      const fact = calculatedFields('actual', month);
      const table = el('salaryCompare');
      const pair = el('salaryComparePair').value;
      table.className = pair;
      el('salaryDifferenceDirection').textContent = 'Разница · ' + ({
        'hide-plan': 'Расчётка − Факт', 'hide-fact': 'Расчётка − План', 'hide-payroll': 'Факт − План'
      })[pair];
      const totals = el('salaryComparisonTotals');
      totals.replaceChildren();
      for (const [id, label] of [['gross', 'Разница начислений'], ['totalInHand', 'Разница на руки']]) {
        const reference = (pair === 'hide-plan' ? fact : plan)[id];
        const compared = pair === 'hide-payroll' ? fact[id]
          : values[id]?.source === 'official' ? values[id].value : undefined;
        const metric = document.createElement('div'), name = document.createElement('span');
        const number = document.createElement('b');
        name.textContent = label;
        const amount = reference !== undefined && compared !== undefined ? round2(compared - reference) : undefined;
        number.textContent = amount === undefined ? 'Нет данных' : (amount > 0 ? '+' : '') + money(amount);
        metric.append(name, number);
        totals.append(metric);
      }
      const body = table.tBodies[0];
      body.replaceChildren();
      const selectedGroup = el('salaryCompareGroup').value;
      const differences = el('salaryOnlyDifferences').checked;
      const sections = groups.flatMap(([title, , rows]) => title === 'Удержания и итоги'
        ? [['Удержания', rows.filter(([id]) => ['tax', 'advance', 'mealDeduction', 'otherDeduction'].includes(id))],
           ['Итоги', rows.filter(([id]) => !['tax', 'advance', 'mealDeduction', 'otherDeduction'].includes(id))]]
        : [[title, rows]]);
      for (const [title, rows] of sections) {
        if (selectedGroup && title !== selectedGroup) continue;
        const visible = rows.map(([id]) => compareRow(id, plan[id], fact[id], values[id], derived[id], pair))
          .filter(row => !differences || row.dataset.differs === 'true');
        if (!visible.length) continue;
        const head = body.insertRow().insertCell();
        head.colSpan = 5;
        head.textContent = title;
        body.append(...visible);
      }
      el('salaryCompareEmpty').hidden = body.rows.length > 0;
    }
    window.salaryArchive.refreshComparison = paintComparison;

    function paintSheet() {
      const month = official(sheetKey), values = month?.values ?? {};
      const derived = derivedTotals(values);
      const drafts = Object.values(values).filter(row => row.source === 'draft').length;
      status.textContent = !month ? 'За этот месяц расчётка ещё не создана.'
        : drafts ? 'Предварительных полей · ' + drafts : 'Месяц открыт для ввода.';
      el('salaryPayrollCreate').hidden = !!month;
      el('salaryPayrollConfirm').hidden = drafts === 0;
      el('sheetControl').hidden = !month;
      showChecks(values);
      el('salaryOfficialFields').hidden = !month;
      for (const [id, input] of inputs) {
        const record = values[id];
        input.value = record ? String(record.value).replace('.', ',') : '';
        badges.get(id).textContent = record?.source === 'draft' ? 'Предварительно'
          : record?.source === 'official' ? 'Официальное значение' : '';
        if (sheetDerived.has(id)) sheetDerived.get(id).textContent = !record && derived[id] !== undefined
          ? 'Расчётный · ' + display(derived[id], 'money') : '';
      }
      if (el('salaryCompareSection').open) paintComparison();
    }

    function paintArchive() {
      const active = liveSelection();
      el('salaryArchiveSelection').textContent = MODES[active.mode] + ' · ' + active.month;
      el('monthArchiveSave').disabled = !dbFor(active.mode)?.months[active.month];
      el('salaryRestoreImportBackup').hidden = !localStorage.getItem(BACKUP);
      const saved = el('salarySavedMonths');
      saved.replaceChildren(new Option('Открыть месяц…', ''));
      for (const key of Object.keys(dbFor(active.mode)?.months ?? {}).sort().reverse()) saved.add(new Option(key, key));
    }

    function setSheetMonth(key) {
      if (!monthKey(key)) return;
      try {
        localStorage.setItem(VIEW, JSON.stringify({mode: 'payroll', month: key}));
        sheetKey = key;
        picker.value = key;
        paintSheet();
        paintArchive();
      } catch (error) {
        picker.value = sheetKey || currentMonth;
        status.textContent = error.message || 'Не удалось выбрать месяц';
      }
    }

    function openSheet(key) {
      if (!view) saveCurrentParams();
      setSheetMonth(key);
      if (read(VIEW)?.mode !== 'payroll') return;
      view = true;
      sheet.hidden = false;
      document.body.dataset.salaryMode = 'payroll';
      toggle.setAttribute('aria-pressed', 'true');
      el('salaryActual').setAttribute('aria-pressed', 'false');
      el('salaryPlan').setAttribute('aria-pressed', 'false');
      el('salaryModeHint').textContent = 'Официальные значения работодателя';
    }

    toggle.onclick = () => openSheet(view ? sheetKey : currentMonth);
    toggle.setAttribute('aria-pressed', 'false');
    for (const [mode, button] of [['actual', el('salaryActual')], ['plan', el('salaryPlan')]]) {
      const previous = button.onclick;
      button.onclick = event => {
        if (!view) {
          previous.call(button, event);
          paintArchive();
          return;
        }
        // Open the calculation database before discarding the official view.
        if (!window.salarySwitchBase(mode)) return;
        localStorage.removeItem(VIEW);
        view = false;
        sheet.hidden = true;
        toggle.setAttribute('aria-pressed', 'false');
        window.salaryPaintMode();
        picker.value = sheetKey;
        switchMonth(sheetKey);
        paintArchive();
      };
    }

    picker.addEventListener('change', event => {
      if (!view) return;
      event.stopImmediatePropagation();
      setSheetMonth(picker.value);
    }, true);
    picker.addEventListener('change', paintArchive);
    el('salarySavedMonths').onchange = event => {
      const key = event.target.value;
      if (view) setSheetMonth(key);
      else if (monthKey(key)) { picker.value = key; switchMonth(key); paintArchive(); }
    };
    el('salaryPayrollCreate').onclick = () => {
      try {
        const db = payrollBase();
        if (!db.months[sheetKey]) db.months[sheetKey] = {values: {}};
        savePayroll(db);
        el('salaryOfficialFields').querySelector('details').open = true;
      } catch (error) { status.textContent = error.message; }
    };
    el('salaryPayrollCopy').onclick = async () => {
      try {
        const fact = calculatedFields('actual', sheetKey);
        const applicable = Object.entries(fact).filter(([id, value]) => value != null
          && (typeof value !== 'number' || fields.get(id).unit === 'money' || value >= 0));
        if (!applicable.length) { status.textContent = 'За этот месяц нет данных Факта.'; return; }
        const db = payrollBase(), month = db.months[sheetKey] ?? {values: {}};
        if (applicable.some(([id]) => own(month.values, id))
          && !await window.stAsk('Заменить заполненные поля, которые есть в Факте? Скопированные значения станут предварительными.')) return;
        for (const [id, value] of applicable) {
          const retained = fields.get(id).unit === 'money' ? round2(value) : value;
          month.values[id] = {value: officialValue(id, retained), source: 'draft'};
        }
        db.months[sheetKey] = month;
        savePayroll(db);
      } catch (error) { status.textContent = error.message; }
    };
    el('salaryPayrollConfirm').onclick = async () => {
      if (!await window.stAsk('Подтвердить все предварительные значения как сверенные с расчётным листком?')) return;
      try {
        const db = payrollBase();
        for (const record of Object.values(db.months[sheetKey].values)) record.source = 'official';
        savePayroll(db);
      } catch (error) { status.textContent = error.message; }
    };
    el('salaryCompareSection').ontoggle = () => { if (el('salaryCompareSection').open) paintComparison(); };
    for (const id of ['salaryComparePair', 'salaryCompareGroup', 'salaryOnlyDifferences']) el(id).onchange = paintComparison;
    narrowComparison.addEventListener('change', () => { if (el('salaryCompareSection').open) paintComparison(); });

    const exportAll = () => {
      if (!view) saveCurrentParams();
      saveFile('SalaryTracker-full-v2.json', snapshot());
    };
    const exportMonth = () => {
      if (!view) saveCurrentParams();
      const {mode, month} = liveSelection();
      let data = dbFor(mode)?.months[month];
      if (!data) return;
      if (mode !== 'payroll') {
        data = clone(data);
        normalizeMealParams(data.params, 'portable');
      }
      saveFile('SalaryTracker-' + mode + '-' + month + '.json', {format: MONTH, schemaVersion: VERSION,
        mode, month, data, exportedAt: new Date().toISOString()});
    };
    const importButton = () => el('monthArchiveFileInput').click();
    // Route the original toolbar and file input through the validated importer.
    for (const [id, fn] of [['exportBtn', exportAll], ['importBtn', importButton]]) {
      el(id).addEventListener('click', event => { event.stopImmediatePropagation(); fn(); }, true);
    }
    const startImport = async event => {
      event.stopImmediatePropagation();
      if(window.salaryLab?.active)return;
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try {
        requireValue(file.size <= MAX_FILE_BYTES, 'Архив слишком большой');
        pendingImport = parseArchive(JSON.parse(await file.text()));
        el('salaryLegacyTarget').hidden = Boolean(pendingImport.target || pendingImport.bases);
        el('salaryImportTarget').value = '';
        updatePreview();
        dialog.showModal();
      } catch (error) {
        alert('Импорт отклонён. ' + error.message);
      }
    };
    for (const id of ['monthArchiveFileInput','importFile']) el(id).addEventListener('change', startImport, true);
    function updatePreview() {
      const target = pendingImport.target || el('salaryImportTarget').value;
      const allowed = Boolean(target || pendingImport.bases);
      el('salaryImportApply').disabled = !allowed;
      previewState = allowed ? JSON.stringify(rawSnapshot()) : null;
      el('salaryImportPreview').textContent = allowed ? prepareImport(pendingImport, target).message
        : 'Выбери, в какой режим сохранить архив старого формата.';
    }
    el('salaryImportTarget').onchange = updatePreview;
    el('salaryImportCancel').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = event => {
      event.preventDefault();
      try {
        const {result, message} = prepareImport(pendingImport, pendingImport.target || el('salaryImportTarget').value);
        requireValue(message === el('salaryImportPreview').textContent
          && JSON.stringify(rawSnapshot()) === previewState, 'Данные изменились. Проверь обновлённый список.');
        transaction(result);
        dialog.close();
        location.reload();
      } catch (error) {
        updatePreview();
        alert(error.message);
      }
    };
    el('monthArchiveSave').onclick = exportMonth;
    el('monthArchiveOpen').onclick = importButton;
    el('monthArchiveSaveAll').onclick = exportAll;
    el('salaryRestoreImportBackup').onclick = async () => {
      if (!await window.stAsk('Восстановить все режимы из копии перед импортом? Текущее состояние станет новой резервной копией.')) return;
      try { transaction(savedRaw()); location.reload(); }
      catch (error) { alert(error.message); }
    };

    const savedView = read(VIEW);
    if (savedView?.mode === 'payroll' && monthKey(savedView.month)) openSheet(savedView.month);
    paintArchive();
  }
})();

    window.salaryModules.month_archive = 'ready';
  } catch (error) {
    window.salaryModules.failed = 'month_archive';
    const retry = document.createElement('button');
    retry.textContent = 'Ошибка загрузки. Открыть заново';
    retry.onclick = () => location.reload();
    document.body.replaceChildren(retry);
    throw error;
  }
}
