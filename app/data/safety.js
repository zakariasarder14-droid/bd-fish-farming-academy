// Medicine, chemical and pest-control safety. No dose is given for any medicine.
// status: 'banned', 'restricted', 'unverified'. No product is 'approved' here: no official approval list was found.
export const NOT_VERIFIED = 'অনুমোদনের অবস্থা যাচাই হয়নি। সংশ্লিষ্ট মৎস্য কর্তৃপক্ষের নিশ্চয়তা ছাড়া ব্যবহার করবেন না।';
export const NOT_VERIFIED_EN = 'Approval status not verified — do not use without confirmation from the relevant fisheries authority.';
export const STATUS = { banned: 'নিষিদ্ধ', restricted: 'বিশেষ সতর্কতা', unverified: 'যাচাই হয়নি' };

const c = (id, name, en, group, status, why, x = {}) => ({ id, name, en, group, status, why, refs: [], ...x });
export const CHEMICALS = [
  c('feed-antibiotic', 'মাছের খাদ্যে অ্যান্টিবায়োটিক', 'Antibiotics in feed', 'অ্যান্টিবায়োটিক', 'banned', 'মৎস্যখাদ্য ও পশুখাদ্য আইন ২০১০ অনুযায়ী মাছ ও পশুখাদ্যে অ্যান্টিবায়োটিক নিষিদ্ধ। প্রতিরোধী জীবাণু তৈরি হয়।', { refs: ['bd-antibiotic', 'bd-feed-act'] }),
  c('feed-hormone', 'বৃদ্ধির হরমোন', 'Growth hormones', 'হরমোন', 'banned', 'খাদ্যে বৃদ্ধির হরমোন নিষিদ্ধ। ব্রুড মাছের প্রজনন হরমোন আলাদা বিষয় এবং শুধু হ্যাচারিতে।', { refs: ['bd-antibiotic', 'bd-feed-act'] }),
  c('feed-insecticide', 'খাদ্যে কীটনাশক', 'Insecticides in feed', 'কীটনাশক', 'banned', 'খাদ্যে কীটনাশক মেশানো নিষিদ্ধ।', { refs: ['bd-antibiotic', 'bd-feed-act'] }),
  c('nitrofuran', 'নাইট্রোফুরান', 'Nitrofurans', 'অ্যান্টিবায়োটিক', 'banned', 'মৎস্যখাদ্য বিধিমালা ২০১১ এর নিষিদ্ধ উপাদানের তালিকায় আছে বলে গবেষণায় উল্লেখ আছে। রপ্তানির চালান বাতিল হয়।', { refs: ['bd-residue'] }),
  c('chloramphenicol', 'ক্লোরামফেনিকল', 'Chloramphenicol', 'অ্যান্টিবায়োটিক', 'banned', 'খাদ্যপ্রাণীতে নিষিদ্ধ অবশিষ্ট হিসেবে পরীক্ষা করা হয়। মানুষের মারাত্মক রক্তরোগ হতে পারে।', { refs: ['bd-residue'] }),
  c('malachite', 'ম্যালাকাইট গ্রিন', 'Malachite green', 'রং ও ছত্রাকনাশক', 'banned', 'বিষাক্ত রং; ভোক্তার শরীরে জমে। মাছ ও ডিমে ব্যবহার করবেন না।', { refs: ['bd-residue', 'msd-para'] }),
  c('formalin-food', 'মাছ সংরক্ষণে ফরমালিন', 'Formalin as preservative', 'সংরক্ষক', 'banned', 'নিরাপদ খাদ্য আইন ২০১৩ অনুযায়ী খাদ্যে ফরমালিন মেশানো অপরাধ। এটি ক্যানসারের ঝুঁকিও তৈরি করে।', { refs: ['bd-food-act'] }),
  c('agri-pesticide', 'কৃষি কীটনাশক', 'Agricultural pesticides', 'কীটনাশক', 'banned', 'মাছের পুকুরে অনুমোদন নেই এমন কীটনাশক কখনও নয়। উকুন বা পোকা মারতেও নয়।'),
  c('fish-poison', 'মাছ মারার বিষ (গ্যাস ট্যাবলেটসহ)', 'Fish poisons, phosphine tablets', 'বিষ', 'banned', 'ফসফিন গ্যাসে মানুষ মারা যায়। রাক্ষুসে মাছ সরাতে পুকুর শুকান ও জাল টানুন।'),
  c('rotenone', 'রোটেনন', 'Rotenone', 'বিষ', 'restricted', 'সরকারি পুরনো ম্যানুয়ালে উল্লেখ আছে, কিন্তু বর্তমান অনুমোদন যাচাই হয়নি। অ্যাপ মাত্রা দেখায় না।', { refs: ['csisa', 'dof-poly'] }),
  c('copper', 'তুঁতে (কপার সালফেট)', 'Copper sulphate', 'শৈবাল ও পরজীবীনাশক', 'restricted', 'কম ক্ষারত্বের পানিতে মাছ মারে। শৈবাল একসঙ্গে মরে অক্সিজেন শেষ করে।', { refs: ['srac466'] }),
  c('formalin-bath', 'ফরমালিন গোসল (পরজীবী)', 'Formalin bath', 'পরজীবীনাশক', 'restricted', 'বিষাক্ত ও চোখ-ফুসফুসের ক্ষতিকর। শুধু বিশেষজ্ঞের উপস্থিতিতে।', { refs: ['msd-para'] }),
  c('kmno4', 'পটাশ (পটাশিয়াম পারম্যাঙ্গানেট)', 'Potassium permanganate', 'জীবাণুনাশক', 'restricted', 'বেশি হলে ফুলকা পোড়ে। বিশেষজ্ঞের পরামর্শ ও মেপে ওজন ছাড়া নয়।', { refs: ['msd-para', 'bd-antibiotic'] }),
  c('bleach', 'ব্লিচিং পাউডার', 'Bleaching powder', 'জীবাণুনাশক', 'restricted', 'শুধু মাছ-ছাড়া পুকুর বা যন্ত্র জীবাণুমুক্ত করতে। অ্যাসিডের সঙ্গে মিশলে বিষাক্ত ক্লোরিন গ্যাস হয়।', { refs: ['fao-disease', 'bd-antibiotic'] }),
  c('lime', 'চুন', 'Lime', 'পুকুর ব্যবস্থাপনা', 'restricted', 'বহুল ব্যবহৃত। চোখ ও ত্বক পোড়ায়। অ্যামোনিয়া বেশি থাকলে দেবেন না। হিসাব ক্যালকুলেটরে।', { refs: ['csisa', 'srac463'], calc: 'lime' }),
  c('salt', 'খাবার লবণ', 'Common salt', 'পানি ব্যবস্থাপনা', 'restricted', 'নাইট্রাইটের জন্য ক্লোরাইডের উৎস। আগে ক্লোরাইড মাপুন। ধানখেতে লবণাক্ত পানি ছাড়বেন না।', { refs: ['srac462'], calc: 'nitrite-salt' }),
  c('gypsum', 'জিপসাম', 'Gypsum', 'পানি ব্যবস্থাপনা', 'restricted', 'কাদার ঘোলা কমাতে WorldFish ম্যানুয়ালে ১.৫–২ কেজি/শতাংশ উল্লেখ আছে।', { refs: ['csisa'] }),
  c('oxytet', 'অক্সিটেট্রাসাইক্লিন ও অন্য অ্যান্টিবায়োটিক', 'Oxytetracycline and others', 'অ্যান্টিবায়োটিক', 'unverified', 'ল্যাব রিপোর্ট ও লিখিত ব্যবস্থাপত্র ছাড়া নয়। withdrawal মানতে হয়।', { refs: ['bd-antibiotic', 'msd-bact'] }),
  c('oxygen-tab', 'অক্সিজেন ট্যাবলেট বা পাউডার', 'Oxygen-releasing products', 'পানি ব্যবস্থাপনা', 'unverified', 'এয়ারেটরের বিকল্প নয়। পণ্যের নিবন্ধন ও লেবেল দেখুন।'),
  c('zeolite', 'জিওলাইট ও গ্যাসনাশক পণ্য', 'Zeolite, gas-control products', 'পানি ব্যবস্থাপনা', 'unverified', 'কার্যকারিতার যাচাই করা উৎস এই অ্যাপে নেই। আগে খাদ্য কমান ও বায়ু দিন।'),
  c('premix', 'ভিটামিন-খনিজ প্রিমিক্স', 'Vitamin-mineral premix', 'খাদ্য উপাদান', 'unverified', 'লেবেলে নিবন্ধন নম্বর ও উপাদান দেখুন।', { refs: ['bd-feed-law'] }),
];
export const SAFETY_RULES = [
  'রোগ নিশ্চিত না হলে ওষুধ নয়।', 'লেবেলে নিবন্ধন নম্বর, উপাদান, মেয়াদ ও withdrawal না থাকলে কিনবেন না।', 'হাতমোজা, মাস্ক ও চশমা পরুন। খালি হাতে গোলাবেন না।', 'দুটি রাসায়নিক একসঙ্গে মেশাবেন না।', 'শিশু, খাবার ও পশুখাদ্য থেকে দূরে তালাবদ্ধ রাখুন।', 'withdrawal শেষ হওয়ার আগে মাছ বিক্রি বা খাওয়া যাবে না।', 'খালি প্যাকেট পুকুর বা খালে ফেলবেন না।', 'বিষক্রিয়া হলে লেবেলসহ দ্রুত হাসপাতালে যান। জরুরি নম্বর ৯৯৯।',
];
