/** Thème de l'accueil et de la documentation : « clair » ou « sombre » (par défaut), gardé dans le navigateur. */
export const CLE_THEME = "theme-public"

/** Lancé dans <head>, avant le premier affichage : pas d'éclair noir pour qui a choisi le clair. */
export const SCRIPT_THEME = `try{if(localStorage.getItem("${CLE_THEME}")==="clair")document.documentElement.dataset.public="clair"}catch(e){}`
