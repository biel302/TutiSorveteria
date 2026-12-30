export const AVISO = "convite-instalar";
/** O navegador pode oferecer a instalação antes de o React ligar: este trecho roda no começo da página e guarda a oferta. */
export const GUARDAR_CONVITE = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.conviteInstalar=e;dispatchEvent(new Event("${AVISO}"))});addEventListener("appinstalled",function(){window.conviteInstalar=null;dispatchEvent(new Event("${AVISO}"))})`;
