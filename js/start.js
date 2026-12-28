// START: Erst die Sprache laden, dann die App. So erscheint nichts zuerst auf Deutsch.
import {loadLanguage} from './sprache.js';

loadLanguage().catch(() => {}).then(() => import('./app.js'));
