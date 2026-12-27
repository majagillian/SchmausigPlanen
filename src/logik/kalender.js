// Erstellt eine Kalenderdatei (.ics) für den eigenen Kalender
const sauber = (t) => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

export function kalenderText(event) {
  const tag = event.datum.replaceAll('-', '');
  const start = `${tag}T${event.uhrzeit.replace(':', '')}00`;
  const jetzt = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SchmausigPlanen//DE', 'BEGIN:VEVENT',
    `UID:${event.id}@schmausigplanen`, `DTSTAMP:${jetzt}`, `DTSTART:${start}`, 'DURATION:PT4H',
    `SUMMARY:${sauber(event.titel)}`, `LOCATION:${sauber(event.ort)}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export function kalenderLaden(event) {
  const url = URL.createObjectURL(new Blob([kalenderText(event)], { type: 'text/calendar' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'event.ics' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
