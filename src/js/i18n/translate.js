const t = (k, ...a) => { const v = T[LANG][k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v ?? k; };
const locale = () => (LANG === 'de' ? 'de-DE' : 'en-US');
const num1 = (x) => x.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pct = (x) => (LANG === 'de' ? `${x.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %` : `${x.toLocaleString('en-US', { maximumFractionDigits: 1 })}%`);

