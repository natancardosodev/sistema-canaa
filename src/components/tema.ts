export type PreferenciaTema = 'sistema' | 'claro' | 'escuro';

export const CHAVE_TEMA = 'canaa-tema';

/** Roda no <head>, antes da página aparecer, para não piscar o tema errado. */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem('${CHAVE_TEMA}');if(t==='claro'||t==='escuro')document.documentElement.dataset.tema=t}catch(e){}`;
