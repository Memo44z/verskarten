// NETZ: Anfragen an GitHub und Firebase, wo dein Stand liegen kann.
//
// Jeder Fehler bekommt eine Art (kind). Daran erkennt der Abgleich, was zu tun ist:
// offline = später noch einmal versuchen, token = neu anmelden, neuer = ein anderes Gerät war schneller, fehler = alles andere
export class SyncError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}
export async function send(url, {method = 'GET', headers = {}, body, keepalive = false} = {}) {
  try {
    return await fetch(url, {
      method, keepalive, cache: 'no-store',
      headers: {...(body ? {'Content-Type': 'application/json'} : {}), ...headers},
      body: body && JSON.stringify(body),
    });
  } catch { throw new SyncError('offline', 'Gerade keine Verbindung. Der Abgleich holt das später nach.'); }
}
