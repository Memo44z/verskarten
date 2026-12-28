// ERINNERUNG: Ein täglicher Kalendereintrag. Dafür braucht es keinen Server und keine Benachrichtigungs-Erlaubnis.
import {isAppleMobile} from './geraet.js';
import {t} from './sprache.js';

const two = n => String(n).padStart(2, '0');
const stamp = (date, time) => date.getFullYear() + two(date.getMonth() + 1) + two(date.getDate()) + 'T' + time.replace(':', '') + '00';
const page = () => location.origin + location.pathname;

export function calendarText(time, minutes, now = new Date()) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Verskarten//DE', 'BEGIN:VEVENT',
    'UID:verskarten-' + time.replace(':', '') + '@memo44z.github.io',
    'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART:' + stamp(now, time), 'DURATION:PT' + minutes + 'M', 'RRULE:FREQ=DAILY',
    'SUMMARY:' + t('Verskarten: ' + minutes + ' Minuten lernen'), 'DESCRIPTION:' + page(), 'URL:' + page(),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + t('Zeit für deine Verse'), 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function addToCalendar(time, minutes) {
  const text = calendarText(time, minutes);
  const link = document.createElement('a');
  if (isAppleMobile()) link.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text); // öffnet auf dem iPhone den Kalender
  else {
    link.href = URL.createObjectURL(new Blob([text], {type: 'text/calendar;charset=utf-8'}));
    link.download = 'verskarten-erinnerung.ics';
  }
  link.click();
  if (link.download) setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function googleLink(time, minutes, now = new Date()) {
  const [hour, minute] = time.split(':').map(Number);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute + minutes);
  const query = new URLSearchParams({
    action: 'TEMPLATE', text: t('Verskarten: ' + minutes + ' Minuten lernen'), details: page(), recur: 'RRULE:FREQ=DAILY',
    dates: stamp(now, time) + '/' + stamp(end, two(end.getHours()) + ':' + two(end.getMinutes())),
  });
  return 'https://calendar.google.com/calendar/render?' + query;
}
