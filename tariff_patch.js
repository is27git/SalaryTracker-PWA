// One installation per document, including all independent legacy closures.
window.salaryModules ??= Object.create(null);
if (!window.salaryModules.tariff_patch && !window.salaryModules.failed) {
  window.salaryModules.tariff_patch = 'loading';
  try {
(() => {
  try {
    if (typeof app === 'undefined') return;
    if (typeof ensurePresets === 'function') ensurePresets();

    app.presets = app.presets || {};
    app.presets.gradeRates = app.presets.gradeRates || {};
    app.presets.servicePcts = app.presets.servicePcts || {};

    if (typeof defaults !== 'undefined') defaults.hourlyRate = 111.68;
    // Release presets are defaults. Rates and percentages entered for a month
    // or remembered by the user must survive restart and archive restoration.
    const rates = app.presets.gradeRates;
    rates['4'] ??= 111.68;
    rates['5'] ??= 123.71;
    rates['6'] ??= 133.7;
    app.presets.servicePcts['4'] ??= 40;

    if (typeof renderPrint === 'function' && !window.__salaryPrintPwaV44) {
      window.__salaryPrintPwaV44 = true;
      const prevRenderPrint = renderPrint;
      renderPrint = function(params, entries, effective, r) {
        prevRenderPrint(params, entries, effective, r);
        const tables = document.querySelectorAll('#printReport table');
        const tbody = tables.length ? tables[tables.length - 1].querySelector('tbody') : null;
        if (!tbody) return;
        const totalRow = Array.from(tbody.querySelectorAll('tr')).find(tr => (tr.cells[0]?.textContent || '').includes('Итого начислено'));
        if (!totalRow) return;
        const moneyFn = typeof money === 'function' ? money : (v => Number(v || 0).toFixed(2) + ' ₽');
        const addRow = (label, value) => {
          if (Math.abs(Number(value || 0)) < 0.005) return;
          const tr = document.createElement('tr');
          tr.innerHTML = `<td>${label}</td><td class="right">${moneyFn(value)}</td>`;
          totalRow.before(tr);
        };
        addRow('Общецеховая премия', r.shopPremium);
        addRow('Праздничные / прочее', effective.holidayBonus);
      };
    }

    const presetNote = Array.from(document.querySelectorAll('.note')).find(n => n.textContent.includes('Пресеты:'));
    if (presetNote) presetNote.innerHTML = '<b>Пресеты:</b> 4-й разряд = <b>111,68 ₽/ч</b>, 6-й = <b>133,7 ₽/ч</b>, 5-й = <b>123,71 ₽/ч</b>. Для 4 лет предлагается <b>40%</b>, но конкретный месяц можно оставить 35% или изменить вручную по расчётке.';

    const footer = document.querySelector('.footer');
    if (footer) footer.textContent = 'PWA 4.4 · помесячный JSON-архив · 4-й 111,68 ₽/ч · 5-й 123,71 ₽/ч · 6-й 133,7 ₽/ч · БТК вручную по месяцу · журнал · PDF.';

    if (typeof saveApp === 'function') saveApp();
    if (typeof updatePresetHints === 'function') updatePresetHints();
    if (typeof writeParams === 'function' && typeof ensureMonth === 'function' && typeof currentMonth !== 'undefined') writeParams(ensureMonth(currentMonth).params);
    if (typeof render === 'function') render();
  } catch (e) {
    console.error('PWA v4.4 migration', e);
  }
})();

    window.salaryModules.tariff_patch = 'ready';
  } catch (error) {
    window.salaryModules.failed = 'tariff_patch';
    const retry = document.createElement('button');
    retry.textContent = 'Ошибка загрузки. Открыть заново';
    retry.onclick = () => location.reload();
    document.body.replaceChildren(retry);
    throw error;
  }
}
