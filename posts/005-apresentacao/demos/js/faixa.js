// Faixa "MODO DEMONSTRAÇÃO" (mesma das demonstrações em Python).
(() => {
  function poe() {
    if (!document.documentElement || document.getElementById('__tcc_demo_faixa')) return;
    const d = document.createElement('div'); d.id = '__tcc_demo_faixa';
    d.textContent = 'MODO DEMONSTRAÇÃO · nada é gravado';
    d.style.cssText = 'all:initial;position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;'
      + 'background:#c00000;color:#fff;font:bold 13px Arial;padding:4px 14px;border-radius:0 0 6px 6px;pointer-events:none;';
    document.documentElement.appendChild(d);
  }
  poe(); document.addEventListener('DOMContentLoaded', poe); setInterval(poe, 1000);
})();
