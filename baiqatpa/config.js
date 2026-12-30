// Осында ойынның негізгі баптаулары. Кейіпкерлердің атын осы жерден өзгертуге болады.
export const API = 'https://wvcgujechinbmsteagji.supabase.co/rest/v1/rpc/';
export const KEY = 'sb_publishable_HFjVwuWp68iw4XNU9dyccg_rQ3pFezk'; // ашық кілт: тек рейтинг функцияларын шақыра алады

export const STAFF = {
  zavuch:   { name: 'Завуч ағай',      say: 'Қайда барасың? Сабаққа қайт!',     coat: 0x6d7683, legs: 0x4a515c, tie: 0x2f6fb0, hair: 0x2a2320 },
  tarbie:   { name: 'Тәрбие завучі',    say: 'Тәрбие сағатында сөйлесеміз!',     coat: 0x5a4b8a, legs: 0x2b2b35, hair: 0x2a2320, long: true },
  director: { name: 'Директор',        say: 'Кабинетіме жүр, сөйлесеміз!',      coat: 0x20242c, legs: 0x20242c, tie: 0xc5362b, hair: 0x55504c, big: 1.1 },
  guard:    { name: 'Күзетші',         say: 'Рұқсат қағазың қайда?',            coat: 0x2c4a3a, legs: 0x1f2f27, cap: 0x1f2f27, hair: 0x2a2320 },
  duty:     { name: 'Кезекші мұғалім', say: 'Қай топтансың? Журналды ашайық!',  coat: 0x8a3f5c, legs: 0x2b2b35, hair: 0x3a2318, long: true },
};

export const TICKER = [
  'JIHC-ге қош келдіңіз!',
  'Сабақ кезінде дәлізде жүруге болмайды',
  'Асханада бүгін: ыстық самса',
  'Рейтингте тобыңды бірінші орынға шығар',
];
