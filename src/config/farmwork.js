/* ══════════════════════════════════════
   Hof-Arbeit: Café-Speisekarte, Laden-Regal, Gemüsebeete, Helfer,
   Wetter-Vorsorge, Gesundheit, Futterspeicher, Post, Zeit

   Reine Daten. Die Regeln dazu stehen in src/systems/:
   EconomySystem (Café, Regal, Speicher), BedSystem, HelperSystem,
   CareSystem (Wetter, Gesundheit), MailSystem.
   ══════════════════════════════════════ */

import { PRODUCT_CONFIG } from './animals.js';
import { BUILDING_CONFIG } from './buildings.js';
import { ENGLISH_WORDS } from './learn.js';

/* ─── Wirtschaft (gemessen mit tests/simulate.js) ─── */
// Futter kostet je Tier schon 10–35 % seines Ertrags; das bleibt.
// Wolle war zu wenig wert: Ein Schaf brachte 10 € am Tag, ein Huhn 18 €.
PRODUCT_CONFIG.wolle.sellPrice = 14;
PRODUCT_CONFIG.lamawolle.sellPrice = 18;

/* ─── Café: Speisekarte ─── */
// Das Café verdient mehr, wenn es etwas Besonderes anbietet. Dafür
// verbraucht es jeden Tag Zutaten (Menge × Stufe des Cafés). Fehlen sie,
// gibt es an dem Tag nur Getränke.
export const CAFE_MENU = {
  drinks:   { name: 'Nur Getränke', emoji: '☕', mult: 1, needs: {} },
  pancakes: { name: 'Pfannkuchen',  emoji: '🥞', mult: 3, needs: { ei: 4, milch: 2 } },
  cake:     { name: 'Kuchen-Theke', emoji: '🍰', mult: 4, needs: { kuchen: 2 } },
  cheese:   { name: 'Käseplatte',   emoji: '🧀', mult: 4, needs: { kaese: 2 } },
};
export const CAFE_EURO_PER_GUEST = 8;       // für die Anzeige „so viele Gäste"

/* ─── Gemüsebeete ─── */
// Säen, jeden Tag gießen (Regen gießt mit), nach ein paar Tagen ernten.
// Ohne Wasser wächst an dem Tag nichts. Im Winter kann man nicht säen.
export const CROP_CONFIG = {
  karotte:     { name: 'Karotten',     emoji: '🥕', seed: 10, days: 2, amount: 6, minLevel: 2 },
  sonnenblume: { name: 'Sonnenblumen', emoji: '🌻', seed: 15, days: 3, amount: 5, minLevel: 4 },
  kuerbis:     { name: 'Kürbisse',     emoji: '🎃', seed: 25, days: 5, amount: 3, minLevel: 6 },
};
Object.assign(PRODUCT_CONFIG, {
  karotte:     { name: 'Karotten',     emoji: '🥕', sellPrice: 9,  crop: true },
  sonnenblume: { name: 'Sonnenblumen', emoji: '🌻', sellPrice: 16, crop: true },
  kuerbis:     { name: 'Kürbisse',     emoji: '🎃', sellPrice: 55, crop: true },
});
BUILDING_CONFIG.beet = { name: 'Gemüsebeet', emoji: '🥕', cap: 0, types: [], price: 120, minLevel: 2, buildDays: 0, asset: null, isBed: true };

/* ─── Helfer ─── */
// Übernehmen Routine und bekommen dafür jeden Morgen ihren Lohn.
// Reicht das Geld nicht, machen sie an dem Tag frei.
export const HELPER_CONFIG = {
  stall: { name: 'Stallhilfe',    emoji: '👩‍🌾', wage: 60,  minLevel: 5, text: 'Füttert jeden Morgen alle Tiere, kauft fehlendes Futter, gießt die Beete und fährt vor Regen das Heu ein.' },
  sales: { name: 'Verkäuferin',   emoji: '👩‍💼', wage: 80,  minLevel: 7, text: 'Nimmt Aufträge an und liefert sie aus, sobald die Ware da ist.' },
  care:  { name: 'Tierpflegerin', emoji: '👩‍⚕️', wage: 100, minLevel: 9, text: 'Streichelt jeden Tag alle Tiere, behandelt kranke und bringt sie vor einem Sturm in den Stall.' },
};

export function defaultHelpers() {
  const h = {};
  for (const key of Object.keys(HELPER_CONFIG)) h[key] = false;
  return h;
}

/* ─── Wetter-Vorsorge ─── */
// Für welchen Tag schon vorgesorgt ist (0 = für keinen)
export function defaultPrep() {
  return { hay: 0, shelter: 0 };
}

export const RAIN_WEATHER = ['regen', 'schlecht'];   // bei diesem Wetter wird Heu nass
export const STORM_WEATHER = 'schlecht';
export const STORM_SCARE = 10;              // so viel Glück verlieren Tiere, die im Sturm draußen sind

/* ─── Gesundheit ─── */
export const SICK_CHANCE = 0.004;           // je Tier und Tag
export const SICK_CHANCE_NEGLECTED = 0.02;  // hungrig (unter 30 %) oder unglücklich (unter 40 %)
export const SICK_CURE_COST = 25;
export const SICK_UNHAPPY = 5;              // so viel Glück verliert ein krankes Tier am Tag
export const VET_SICK_MULT = 0.5;           // Tierarzt-Forschung: halb so oft krank, über Nacht gesund

/* ─── Futterspeicher ─── */
export const STORAGE_PACK_MULT = 1.5;       // mit Speicher ist jede gekaufte Packung um die Hälfte größer

/* ─── Post zwischen den Farmen auf einem Gerät ─── */
export const MAIL_MONEY = [100, 500, 2000];
export const MAIL_MAX = 20;                 // so viele Geschenke passen in einen Briefkasten

/* ─── Zeit läuft von selbst ─── */
// Sekunden bis zum nächsten Tag (0 = aus: der Tag wechselt nur per Knopf)
export const AUTO_DAY_OPTIONS = [
  { seconds: 0,   name: 'aus' },
  { seconds: 180, name: 'gemächlich (alle 3 Minuten)' },
  { seconds: 60,  name: 'flott (jede Minute)' },
];

// Englische Wörter für die neuen Waren
Object.assign(ENGLISH_WORDS, { karotte: 'carrots', sonnenblume: 'sunflowers', kuerbis: 'pumpkins' });
