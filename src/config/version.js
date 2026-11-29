/* ══════════════════════════════════════
   Version und „Was ist neu"

   Bei jeder Veröffentlichung: GAME_VERSION erhöhen und oben in CHANGELOG
   einen Eintrag ergänzen. Das Startmenü zeigt die Neuigkeiten einmal von
   selbst, danach über den Knopf unten links.
   ══════════════════════════════════════ */

const GAME_VERSION = '7';

const CHANGELOG = [
  {
    version: '7', date: 'November 2026', title: 'Feinschliff',
    items: [
      '🏗️ Das Bau-Menü zeigt Bilder und sagt, wozu jedes Gebäude gut ist.',
      '↩️ Rückgängig: Verkauft oder abgerissen aus Versehen? Ein Knopf holt es zurück.',
      '↔️ Tiere umsetzen: Im Stall-Fenster kann ein Tier in einen anderen Stall ziehen.',
      '🌅 Abendrot, Sterne und Morgensonne beim Tageswechsel.',
      '🪙 Münzen fliegen zur Geldanzeige, ein großes Banner beim Level-Aufstieg.',
      '🚶 Auf dem Hof ist etwas los: Besucher kommen zum Laden und zum Reitplatz.',
      '🐕 Bello zeigt neuen Farmen in fünf Schritten, wie alles geht.',
      '🧸 Einfacher Modus für die Kleinen (Menü → Extras).',
      '🧮 Rechenaufgaben, englische Wörter und Steckbriefe zu allen Tieren.',
      '📈 Statistik und 📷 Foto der Farm (Menü → Extras).',
      '✏️ Neue runde Schrift und ein lebendiger Startbildschirm.',
    ],
  },
  {
    version: '6.1', date: 'November 2026', title: 'Schärfer',
    items: [
      '🔍 Schrift und Bilder sind jetzt scharf, auf dem Laptop und auf dem iPad.',
      '🐄 Die Tiere haben glatte Kanten statt Treppchen.',
    ],
  },
  {
    version: '6', date: 'November 2026', title: 'Lebendiger Hof',
    items: [
      '🤚 Streicheln: Streichle deine Tiere im Stall. Nach 10-mal sind sie zutraulich.',
      '🐕 Aufgaben: Hund, Katze, Esel, Schwein und Kaninchen helfen jetzt auf dem Hof.',
      '🍄 Schweine finden manchmal einen wertvollen Trüffel.',
      '🦊 Ereignisse: Mal kommt der Fuchs, mal eine Schulklasse, mal ist Markttag.',
      '🌸 Jede Jahreszeit bringt etwas: Schafschur, Ferienzeit, Erntezeit, Wintermarkt.',
      '🌷 Dekoration: Blumenbeet, Brunnen, Pavillon … Ein schöner Hof lockt Besucher.',
    ],
  },
  {
    version: '5', date: 'November 2026', title: 'Bequemer spielen',
    items: [
      '☀️ Morgen-Runde: ein Knopf füttert alle Tiere satt, kauft fehlendes Futter und züchtet.',
      '📋 Meine Tiere: alle Tiere in einer Liste. Wer hat Hunger? Wer bekommt ein Baby?',
      '📖 Sammelalbum: Sammle alle Fellfarben und verdiene Abzeichen.',
      '🌻 Gnadenhof: Alte Tiere sterben nicht mehr. Sie ziehen auf den Gnadenhof.',
      '📋 Du kannst jetzt 3 Aufträge gleichzeitig annehmen.',
      '⏪ Frühere Tage: Im Startmenü kannst du bis zu 5 Tage zurückgehen.',
      '✏️ Namen gibst du jetzt in einem eigenen Fenster ein.',
      '💰 „Babys" und „Alte" verkaufen steht jetzt bei „Meine Tiere" und fragt vorher nach.',
    ],
  },
  {
    version: '4', date: 'November 2026', title: 'Mehr zu tun',
    items: [
      '📰 Tagesbericht am Morgen.',
      '🎯 Ziele mit Belohnung, links oben.',
      '🏛️ Große Bauprojekte: Windmühle, Streichelzoo, Reithalle, Ferienhof.',
      '🧀 Käserei, Bäckerei und Spinnerei machen aus deiner Ware mehr.',
      '✨ Fellfarben: Babys erben die Farbe ihrer Eltern. Manche Farben sind selten!',
      '🏆 Reitturnier alle 6 Tage.',
    ],
  },
  {
    version: '3', date: 'November 2026', title: 'Schöner',
    items: [
      '🎨 Gezeichnete Tiere, die frei herumlaufen.',
      '🌦️ Regen, Schnee, Sonne und Regenbogen.',
      '🔊 Töne und Musik.',
      '🔍 Größere Schrift und Knöpfe.',
    ],
  },
  {
    version: '2', date: 'November 2026', title: 'Sicherer',
    items: [
      '💾 Jede Farm speichert sich von selbst.',
      '⬇️ Spielstand als Datei sichern und wieder laden.',
      '🔬 Die Forschung wirkt jetzt wirklich.',
    ],
  },
];

const NewsSetting = {
  seen() {
    try { return localStorage.getItem('meineFarm_seenVersion') === GAME_VERSION; } catch (e) { return true; }
  },
  markSeen() {
    try { localStorage.setItem('meineFarm_seenVersion', GAME_VERSION); } catch (e) { /* ignore */ }
  },
};
