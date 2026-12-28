// KONTO: Die Adresse deines Firebase-Projekts. Solange hier nichts steht, zeigt die App keine Anmeldung.
// Beides ist kein Geheimnis: Es sagt nur, welches Projekt gemeint ist. Wer was lesen darf, regelt firestore.rules.
export const firebase = {apiKey: 'AIzaSyBshGEG-QmxDNTrP63ll1YbKc8Ur2v3FlY', projectId: 'verskarten'};
// false = Es gibt nur die Anmeldung. Dann muss das Anlegen neuer Konten auch bei Firebase ausgeschaltet sein.
export const newAccounts = true;
