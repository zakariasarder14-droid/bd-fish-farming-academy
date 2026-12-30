// Drawn teaching figures. Each is a schematic, not a scale drawing.
import { html } from './ui.js';

const fig = (caption, body) => html`<figure class="figure">${body}<figcaption>${caption}</figcaption></figure>`;
const flow = (caption, steps) => fig(caption, html`<ol class="flow">${steps.map(([a, b]) => html`<li><b>${a}</b>${b && html`<span>${b}</span>`}</li>`)}</ol>`);

const pond = fig('পুকুরের আড়াআড়ি ছবি: পাড় উঁচু, ঢাল ১:১.৫, পানি ৫–৭ ফুট। নকশা, মাপে আঁকা নয়।', html`<svg viewBox="0 0 640 230" role="img" aria-label="পুকুরের আড়াআড়ি ছবি">
  <path d="M0 70H70L110 40H150L250 190H390L490 40H530L570 70H640V230H0Z" fill="#8a6a45"/><path d="M170 70L250 190H390L470 70Z" fill="#7fc4cc"/>
  <path d="M110 40H150M490 40H530" stroke="#3f7d3a" stroke-width="8"/><path d="M320 76V184" stroke="#0b4a45" stroke-width="2"/><path d="M314 82L320 74L326 82M314 178L320 186L326 178" fill="none" stroke="#0b4a45" stroke-width="2"/>
  <text x="332" y="136">৫–৭ ফুট</text><text x="96" y="26">পাড় ও ঘাস</text><text x="8" y="100" fill="#fff">বন্যার সর্বোচ্চ দাগের</text><text x="8" y="122" fill="#fff">ওপরে পাড় তুলুন</text><text x="256" y="216" fill="#fff">দোআঁশ মাটির তলা</text></svg>`);

const secchi = fig('সেকি ডিস্ক: যে গভীরতায় থালা অদৃশ্য হয়, সেটিই স্বচ্ছতা।', html`<svg viewBox="0 0 640 240" role="img" aria-label="সেকি ডিস্কের তিনটি পাঠ">
  ${[[110, 95, '#4c8f4a', '৪০ সেমির কম', 'সার বন্ধ, রাতে নজর'], [320, 130, '#6fb7a5', '৪০–৬০ সেমি', 'ভালো'], [530, 178, '#a9dbe6', '৬০ সেমির বেশি', 'প্রাকৃতিক খাদ্য কম']].map(([x, y, c, a, b]) => html`<rect x="${x - 90}" y="50" width="180" height="150" fill="${c}"/><path d="M${x} 20V${y}" stroke="#17302e" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="34" ry="10" fill="#fff" stroke="#17302e"/><path d="M${x} ${y}L${x - 34} ${y}A34 10 0 0 1 ${x} ${y - 10}ZM${x} ${y}L${x + 34} ${y}A34 10 0 0 1 ${x} ${y + 10}Z" fill="#17302e"/><text x="${x}" y="218" text-anchor="middle">${a}</text><text x="${x}" y="236" text-anchor="middle">${b}</text>`)}</svg>`);

const oxygen = fig('একদিনে অক্সিজেনের ওঠানামার ধরন। বিকালে বেশি, ভোরে সবচেয়ে কম। আসল মান আপনার পুকুরে মাপুন।', html`<svg viewBox="0 0 640 230" role="img" aria-label="দিনে অক্সিজেনের ওঠানামা">
  <rect x="50" y="20" width="135" height="160" fill="#e3e9ee"/><rect x="455" y="20" width="135" height="160" fill="#e3e9ee"/><path d="M50 180H590" stroke="#17302e"/><path d="M50 130C110 160 150 168 185 165S300 60 390 52S520 90 590 130" fill="none" stroke="#257de0" stroke-width="3"/>
  <circle cx="180" cy="166" r="6" fill="#c2410c"/><text x="196" y="172">ভোর: বিপদের সময়</text><text x="390" y="42" text-anchor="middle">বিকাল: সবচেয়ে বেশি</text>
  ${[[50, 'রাত ১২টা'], [185, 'ভোর ৬টা'], [320, 'দুপুর ১২টা'], [455, 'সন্ধ্যা ৬টা'], [590, 'রাত ১২টা']].map(([x, l]) => html`<text x="${x}" y="204" text-anchor="middle">${l}</text>`)}</svg>`);

const biofloc = fig('বায়োফ্লক ট্যাংক: চারদিকে বায়ু, মাঝে ঢাল ও নিকাশ। নকশা, মাপে আঁকা নয়।', html`<svg viewBox="0 0 640 250" role="img" aria-label="বায়োফ্লক ট্যাংকের আড়াআড়ি ছবি">
  <path d="M150 50H490V180L320 204L150 180Z" fill="#c9a877"/><path d="M150 36V180L320 204L490 180V36" fill="none" stroke="#17302e" stroke-width="4"/><path d="M320 204V232H420" fill="none" stroke="#17302e" stroke-width="8"/>
  ${[190, 250, 390, 450].map(x => html`<path d="M${x} 12V166" stroke="#0f766e" stroke-width="3"/><rect x="${x - 8}" y="162" width="16" height="10" fill="#17302e"/>${[0, 1, 2].map(i => html`<circle cx="${x + (i % 2 ? 9 : -9)}" cy="${146 - i * 28}" r="${4 + i}" fill="#fff"/>`)}`)}
  <path d="M190 12H560" stroke="#0f766e" stroke-width="3"/><text x="566" y="18">ব্লোয়ার</text><text x="428" y="238">স্লাজ বের হয়</text><text x="20" y="110">বাদামি পানি,</text><text x="20" y="132">ভাসমান ফ্লক</text><text x="500" y="130">এয়ার স্টোন</text><path d="M496 134L460 162" stroke="#17302e"/></svg>`);

const bag = fig('পোনার ব্যাগ: এক ভাগ পানি, দুই ভাগ অক্সিজেন। ছাড়ার আগে ১৫–২০ মিনিট ভাসান।', html`<svg viewBox="0 0 640 220" role="img" aria-label="অক্সিজেন ব্যাগের ভাগ">
  <rect x="220" y="36" width="150" height="160" rx="18" fill="#e4f3f6" stroke="#17302e" stroke-width="3"/><path d="M222 146H368V178A18 18 0 0 1 350 194H240A18 18 0 0 1 222 178Z" fill="#7fc4cc"/><path d="M280 36L288 14H302L310 36" fill="#e4f3f6" stroke="#17302e" stroke-width="3"/>
  <text x="392" y="98">অক্সিজেন, ২ ভাগ</text><text x="392" y="174">পানি ও পোনা, ১ ভাগ</text>${[250, 285, 320].map((x, i) => html`<path d="M${x} ${166 + i % 2 * 10}q10 -8 20 0q-10 8 -20 0l-7 -5v10z" fill="#0b4a45"/>`)}</svg>`);

const hatchery = flow('হ্যাচারিতে পানি ও কাজের ক্রম', [['নলকূপ', 'পানির উৎস'], ['বায়ু মেশানো', 'গ্যাস বের হয়'], ['ফিল্টার', 'আয়রন ও কণা আটকায়'], ['ওভারহেড ট্যাংক', 'নিজে নিচে নামে'], ['প্রজনন ট্যাংক', 'ব্রুড'], ['হ্যাচিং ট্যাংক', 'ডিম'], ['নার্সারি পুকুর', 'রেণু ও ধানী']]);
const life = flow('রুইজাতীয় মাছের ডিম থেকে আঙুলে পোনা (FAO)', [['নিষিক্ত ডিম', '১৪–১৮ ঘণ্টা'], ['রেণু', '২–৩ দিন হাপা বা ট্যাংকে'], ['ধানী', '১৫–২০ দিন, ২০–২৫ মিমি'], ['আঙুলে পোনা', '২–৩ মাস, ৮০–১০০ মিমি']]);
const ras = flow('আরএএসে পানি এই ক্রমে ঘুরে আবার মাছের ট্যাংকে আসে', [['মাছের ট্যাংক', 'বর্জ্য তৈরি হয়'], ['যান্ত্রিক ফিল্টার', 'মল ও কণা'], ['বায়োফিল্টার', 'অ্যামোনিয়া'], ['গ্যাস টাওয়ার', 'CO₂ বের হয়'], ['UV', 'জীবাণু কমে'], ['অক্সিজেন', 'আবার ট্যাংকে']]);
const nitrogen = flow('বর্জ্য থেকে নাইট্রেট: নাইট্রিফিকেশন', [['খাদ্য ও মল', 'নাইট্রোজেনের উৎস'], ['অ্যামোনিয়া', 'বিষাক্ত, pH বাড়লে বেশি'], ['নাইট্রাইট', 'বিষাক্ত, রক্ত বাদামি করে'], ['নাইট্রেট', 'তুলনামূলক কম বিষাক্ত']]);
const prep = flow('পুকুর প্রস্তুতির ক্রম', [['শুকানো', 'রাক্ষুসে মাছ দূর'], ['চুন', 'চাষের ২–৩ দিন পর'], ['৭ দিন অপেক্ষা', 'কমপক্ষে'], ['সার', 'রোদে, সকাল ১০–১২টা'], ['হালকা সবুজ পানি', 'প্রাকৃতিক খাদ্য'], ['পোনা ছাড়া', 'সকাল বা বিকাল']]);

const MAP = { p01: pond, a01: pond, a05: secchi, g02: secchi, g01: secchi, g03: oxygen, a06: oxygen, p04: oxygen, x02: biofloc, x01: biofloc, p03: bag, s02: bag, h01: hatchery, h02: hatchery, h03: life, h06: life, i01: life, i09: life, i10: life, i11: life, r01: ras, r02: ras, r04: ras, r03: nitrogen, x05: nitrogen, p02: prep };
export const figure = id => MAP[id] ?? '';
export const FIGURE_COUNT = new Set(Object.values(MAP)).size;
export const fish = (cls = '') => html`<svg class="fish ${cls}" viewBox="0 0 60 26" aria-hidden="true"><path d="M2 13C12 1 30 0 44 11L57 3Q53 13 57 23L44 15C30 26 12 25 2 13Z"/><circle cx="11" cy="11" r="1.8"/></svg>`;
