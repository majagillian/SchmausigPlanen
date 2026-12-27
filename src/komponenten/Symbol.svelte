<script>
  // Kleine Liniensymbole. Rein dekorativ: der Text daneben trägt die Bedeutung.
  let { name, groesse = 22 } = $props();
  const pfade = {
    start: 'M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-5h4v5',
    kalender: 'M4 6h16v14H4zM4 10h16M8 3.5V7M16 3.5V7',
    profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.500-6s6.700 2 7.500 6',
    menue: 'M4 7h16M4 12h16M4 17h16',
    zu: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    haken: 'M5 12.500l4.500 4.500L19 7.500',
    zurueck: 'M15 5l-7 7 7 7',
    weiter: 'M9 5l7 7-7 7',
    uhr: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2',
    ort: 'M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    leute: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c.6-3.700 3.200-5.500 6.500-5.500s5.900 1.800 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .8 3.200 2.600 3.500 5.200',
    warnung: 'M12 4L2.800 20h18.400zM12 10v4.500M12 17.200v.1',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.500M12 7.700v.1',
    offen: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17z',
    korb: 'M3.500 10h17l-1.800 10H5.300zM8 10l3-6M16 10l-3-6',
    glocke: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4',
    teilen: 'M12 15V4M8 7.500L12 3.500l4 4M5 12v8h14v-8',
    link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1',
    stift: 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500',
    kopie: 'M8 8h12v12H8zM16 8V4H4v12h4',
    muell: 'M4.500 7h15M9 7V4h6v3M6.500 7l1 13h9l1-13',
    blatt: 'M5 19c0-9 5-14 15-14 0 10-5 14-11 14-2 0-3-1-3-3M5 19c2-5 5-8 9-10',
    raclette: 'M3 8.500h12v4.500a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM15 11h6.500M6 5.500c0-1 1-1 1-2M10.500 5.500c0-1 1-1 1-2',
    grillen: 'M3.500 9h17a8.500 7 0 0 1-17 0zM8.500 15.500L6 21M15.500 15.500L18 21M8 6c0-1 1-1 1-2.500M12 6c0-1 1-1 1-2.500M16 6c0-1 1-1 1-2.500',
    bueffet: 'M3 17h18M4.500 17a7.500 7.500 0 0 1 15 0M12 9.500V7.500M2.500 20h19',
  };
</script>

<svg width={groesse} height={groesse} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path d={pfade[name]} />
</svg>

<style>
  svg { flex: none; }
</style>
