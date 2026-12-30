// Every screen of the app, by the first part of its address.
import * as V from './views-learn.js';
import * as M from './views-farm.js';

export const ROUTES = {
  '': V.home, search: V.searchPage, learn: V.learn, lesson: V.lesson, species: V.species, emergency: V.emergency, water: V.water, health: V.health, disease: V.disease, screen: V.screening, safety: V.safety, hatchery: V.hatchery, protocols: V.protocols,
  feed: V.feed, ingredients: V.ingredients, livefood: V.livefood, shrimp: V.shrimp, modern: V.modern, assistant: V.assistant, refs: V.refs, reviews: V.reviewPage,
  calc: (p, q) => (p.length ? M.calc(p, q) : M.calcs()), r: M.records, edit: M.edit, ponds: M.ponds, pond: M.pond, stock: M.stockPage, business: M.business, reports: M.reports, settings: M.settings,
};
export const NAV = [['', 'হোম'], ['learn', 'শিখুন'], ['species', 'মাছ ও চিংড়ি'], ['hatchery', 'হ্যাচারি'], ['calc', 'ক্যালকুলেটর'], ['ponds', 'পুকুর ডায়েরি'], ['feed', 'খাদ্য ও পুষ্টি'], ['water', 'পানির মান'], ['health', 'মাছের স্বাস্থ্য'], ['shrimp', 'চিংড়ি চাষ'], ['modern', 'আধুনিক চাষ'], ['business', 'খামার ব্যবসা'], ['reports', 'প্রতিবেদন'], ['assistant', 'প্রশ্ন করুন'], ['settings', 'সেটিংস']];
/** Which menu item to highlight for screens that are not in the menu. */
export const PARENT = { lesson: 'learn', refs: 'settings', reviews: 'settings', protocols: 'hatchery', ingredients: 'feed', livefood: 'feed', disease: 'health', screen: 'health', safety: 'health', pond: 'ponds', r: 'ponds', edit: 'ponds', stock: 'business' };
