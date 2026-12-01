'use strict';
/* =========================================================
   90_main.js — inicialização
   ========================================================= */
window.addEventListener('error', e => { try { console.error(e.error || e.message); } catch (x) { /* ok */ } });
window.addEventListener('unhandledrejection', e => { try { console.error(e.reason); } catch (x) { /* ok */ } });

function boot() {
  Settings.load();
  UI.init();
  Stage.init();
  FX.init();
  Settings.apply();
  Snd.init();
  Music.init();
  // destrava o áudio no primeiro toque/tecla (política de autoplay dos navegadores)
  const unlock = () => { Snd.unlock(); };
  document.addEventListener('pointerdown', unlock, { capture: true });
  document.addEventListener('keydown', unlock, { capture: true });
  // vozes do navegador carregam de forma assíncrona
  try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch (e) { /* ok */ }
  document.addEventListener('visibilitychange', () => {
    try { if (document.hidden) Snd.ctx && Snd.ctx.suspend(); else Snd.ctx && Snd.ctx.resume(); } catch (e) { /* ok */ }
  });
  Intro.run();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
