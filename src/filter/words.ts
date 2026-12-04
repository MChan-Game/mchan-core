/**
 * Palabras bloqueadas por idioma, ya normalizadas (minúsculas, sin acentos, sin letras repetidas).
 * Un "*" final indica prefijo: bloquea cualquier palabra que empiece así.
 * Cada cliente puede ampliar la lista con `extraWords`.
 */
export const BLOCKED_WORDS: Record<'es' | 'en' | 'de' | 'pt', string[]> = {
  es: [
    'puta', 'putas', 'puto', 'putos', 'putero*', 'hijoputa*', 'joputa*', 'mierda*', 'cabron*', 'gilipol*', 'gilipoy*',
    'imbecil*', 'subnormal*', 'mongolo*', 'retrasad*', 'maricon*', 'marica', 'polla', 'pollas', 'coño', 'cono', 'zorra*',
    'follar*', 'folla', 'follo', 'cojon*', 'capullo*', 'pendejo*', 'verga', 'chingar*', 'chinga*', 'malparid*', 'guarra*',
    'cerdo', 'cerda', 'pajer*', 'mamon*', 'tonto', 'idiota*', 'estupid*', 'basura',
  ],
  en: [
    'fuck*', 'fck*', 'motherfuck*', 'shit*', 'bitch*', 'bastard*', 'asshole*', 'ass', 'dick', 'dicks', 'dickhead*', 'cunt*',
    'pussy*', 'whore*', 'slut*', 'fag', 'fags', 'faggot*', 'retard*', 'nigger*', 'nigga*', 'wanker*', 'twat*', 'prick*',
    'cock', 'cocks', 'bollock*', 'moron*', 'idiot*', 'stupid',
  ],
  de: [
    'scheis*', 'scheiß*', 'arschloch*', 'arsch', 'fotze*', 'hure*', 'hurensohn*', 'wichser*', 'fick*', 'schlampe*',
    'missgeburt*', 'spast*', 'schwuchtel*', 'idiot*', 'depp*', 'trottel*', 'vollidiot*', 'mistkerl*', 'penner*',
  ],
  pt: [
    'porra*', 'caralho*', 'merda*', 'foda*', 'foder*', 'fodase*', 'puta', 'putas', 'puto', 'filhodaputa*', 'cabrao*',
    'cabra', 'buceta*', 'cona', 'conas', 'otario*', 'idiota*', 'estupid*', 'paneleiro*', 'viado*', 'arrombad*', 'corno*',
  ],
};
