// Species-specific feeding tables and ingredient composition. A species without a table gets no suggested rate.
// rows: [weight from (g), weight to (g), low % per day, high % per day, printed size class when it has no number]
export const FEED_TABLES = {
  carp: { label: 'রুইজাতীয় মাছের মিশ্র চাষ', species: ['rui', 'catla', 'mrigal', 'kalibaus'], refs: ['csisa'], note: 'হাতে তৈরি সম্পূরক খাদ্যের জন্য। পানিতে প্রাকৃতিক খাদ্য আছে ধরে নেওয়া হয়েছে।', meals: '২ বার: সকাল ১০–১১টা, বিকাল ৩–৪টা',
    rows: [[1, 5, 10, 10], [5, 10, 5, 5], [10, 50, 4, 4], [50, 500, 3, 3]] },
  common: { label: 'কমন কার্প (পানি ২৩–২৬°C)', species: ['common', 'mirror'], refs: ['fao-feed'], note: 'উৎসে এটিকে পরীক্ষামূলক নির্দেশিকা বলা হয়েছে। পানি ২৬°C এর বেশি হলে মূল সারণিতে হার আরও বেশি। প্রথম ধাপটি উৎসে “>5” ছাপা; এখানে ৫ গ্রাম পর্যন্ত ধরা হয়েছে।', meals: 'উৎসে উল্লেখ নেই',
    rows: [[1, 5, 12, 12], [5, 20, 10, 10], [20, 50, 8, 8], [50, 100, 6, 6], [100, 300, 5, 5], [300, 1000, 4, 4]] },
  tilapia: { label: 'তেলাপিয়া (২৫% আমিষের খাদ্য, ২৪°C)', species: ['tilapia', 'gift', 'monosex'], refs: ['fao-feed'], note: 'একক চাষ, ২৫% আমিষ ও ২৪°C পানির হিসাব। আপনার খাদ্যের আমিষ বা তাপমাত্রা আলাদা হলে কোম্পানির নির্দেশিকা দেখুন।', meals: 'উৎসে উল্লেখ নেই',
    rows: [[5, 10, 5, 10], [10, 20, 4, 8], [20, 50, 3.2, 8], [50, 70, 2.9, 4], [70, 100, 2.4, 3.4], [100, 150, 1.8, 2.7], [150, 200, 1.5, 2], [200, 300, 1.2, 1.9], [300, 400, 1.1, 1.5], [400, 500, 1, 1.3], [500, 600, 1, 1.2]] },
  bagda: { label: 'বাগদা চিংড়ি (পেলেট)', species: ['bagda'], shrimp: true, refs: ['fao-feed'], note: '১৯৮৪ সালের একটি খাদ্য কোম্পানির সারণি। খাদ্য ট্রে দেখে প্রতিদিন সমন্বয় করুন। উৎসে প্রথম ধাপ “পিএল৩০” থেকে এবং শেষ ধাপ “বাজার আকার” পর্যন্ত; হিসাবে ০.০২ ও ৬০ গ্রাম এই অ্যাপের ধরা সীমা।', meals: 'নিবিড় চাষে ৪–৫ বার (FAO)',
    rows: [[0.02, 0.6, 16, 20, 'পিএল৩০–০.৬'], [0.6, 5, 9, 16], [5, 10, 7, 9], [10, 20, 5, 7], [20, 60, 3, 5, '২০ থেকে বাজার আকার']] },
};

/** Returns { table, row } for a species and weight, or null when no verified row exists. */
export function feedRate(speciesId, grams) {
  const table = Object.values(FEED_TABLES).find(x => x.species.includes(speciesId));
  const row = table?.rows.find(([lo, hi]) => grams >= lo && grams < hi) ?? (table && grams === table.rows.at(-1)[1] ? table.rows.at(-1) : null);
  return row ? { table, row } : null;
}

// dm = % as fed. cp, fat, fibre = % of dry matter. ge = MJ/kg dry matter. sure=false: value seen only in a page summary.
export const INGREDIENTS = [
  { id: 'fishmeal65', name: 'ফিশমিল (৬৫ গ্রেড)', dm: 92.1, cp: 70.7, fat: 10, fibre: 0, ge: 20.5, sure: false },
  { id: 'fishmeal45', name: 'ফিশমিল (নিম্নমান, ৪০–৫০% আমিষ)', dm: 90.8, cp: 49.4, fat: 12.3, fibre: 2, ge: 17.3, sure: false },
  { id: 'soymeal', name: 'সয়াবিন মিল (৪৪–৪৬ গ্রেড)', dm: 87.7, cp: 49.5, fat: 1.9, fibre: 7.2, ge: 19.5, sure: false },
  { id: 'mustardcake', name: 'সরিষা/রেপসিড খৈল (মেশিনে ভাঙা)', dm: 92, cp: 33.7, fat: 12.8, fibre: 12.7, ge: 21.4, sure: false },
  { id: 'sesamecake', name: 'তিলের খৈল (মেশিনে ভাঙা)', dm: 92.8, cp: 44.9, fat: 11.3, fibre: 7.3, ge: 20.6, sure: true },
  { id: 'ricebran', name: 'চালের কুঁড়া (আঁশ ৪–১১%)', dm: 90.1, cp: 14.8, fat: 17.2, fibre: 8.6, ge: 21.2, sure: true },
  { id: 'ricebranfibre', name: 'চালের কুঁড়া (আঁশ ১১–২০%)', dm: 90.2, cp: 12.7, fat: 14.4, fibre: 16.3, ge: 20.2, sure: true },
  { id: 'wheatbran', name: 'গমের ভুসি', dm: 87, cp: 17.3, fat: 3.9, fibre: 10.4, ge: 18.9, sure: true },
  { id: 'maize', name: 'ভুট্টা', dm: 87.2, cp: 9.7, fat: 4.2, fibre: 2.6, ge: 18.7, sure: false },
].map(x => ({ ...x, refs: ['feedipedia'] }));

// Minimum dietary crude protein (%) for clear-water intensive systems, Tacon 1987 Tables 16 and 18.
export const PROTEIN_NEED = {
  refs: ['tacon'], note: 'স্বচ্ছ পানির নিবিড় ব্যবস্থার (ট্যাংক, খাঁচা) জন্য ন্যূনতম মান। মাটির পুকুরের জন্য উৎসে আলাদা মান দেওয়া হয়নি।',
  fish: [['রেণু ০–০.৫ গ্রাম', 42], ['আঙুলে ০.৫–১০ গ্রাম', 39], ['কিশোর ১০–৫০ গ্রাম', 37], ['বাড়ন্ত ৫০ গ্রামের বেশি', 35], ['ব্রুড', 37]],
  shrimp: [['লার্ভা', 55], ['পিএল ১–২৫', 50], ['পিএল ২৫ – ১ গ্রাম', 45], ['কিশোর ১–১০ গ্রাম', 40], ['বাড়ন্ত ১০ গ্রামের বেশি', 35], ['ব্রুড', 45]],
};
