/* ============================================================
   Настройки по умолчанию и декоративные данные
   ============================================================ */
window.LOVE_DEFAULTS = {
  his: 'Анатолий',
  her: 'Марина',
  startDate: '2025-10-31',
  hearts: 0,
  reasons: [
    'За твою улыбку, от которой у меня внутри всё расцветает.',
    'За то, как ты заботишься о самых маленьких мелочах.',
    'За твои объятия, в которых хочется остаться навсегда.',
    'За то, что с тобой даже просто молчать уютно.',
    'За твои глаза, в которых я каждый раз теряюсь.',
    'За то, что ты — это ты. И за это я люблю тебя ещё сильнее.'
  ],
  letter:
    'Любимая Марина,\n\n' +
    'Спасибо, что ты есть. За твою улыбку, за тёплые объятия, за каждый день, который ты делаешь светлее. Я люблю в тебе всё: и то, как ты смеёшься, и то, как молчишь, и даже то, как ты сердишься.\n\n' +
    'Ты — моё самое любимое место на земле. Я хочу собирать с тобой рассветы, смеяться над глупостями и прожить ещё тысячу таких же счастливых дней.\n\n' +
    'Я тебя люблю. Больше, чем вчера. Меньше, чем завтра.',
  sign: 'Твой Анатолий'
};

window.LOVE_DATA = {
  phrases: [
    'Люблю тебя до луны и обратно!',
    'Ты — моё самое любимое место на земле.',
    'С тобой даже обычный день — праздник.',
    'Ты моё сердце. Серьёзно, оно твоё.',
    'Хочу прожить с тобой тысячу жизней.',
    'Твоя улыбка — моя любимая мелодия.',
    'Ещё один повод сказать: я тебя люблю.',
    'Ты — моя вселенная.',
    'Обнимаю тебя крепко-крепко. Чувствуешь?',
    'Спасибо, что ты есть.'
  ],
  phrasesWithHer: [
    'Люблю тебя, {her}!',
    '{her}, ты — моё сердце.',
    'Самая любимая на свете — это {her}.'
  ],
  marquee: [
    'ты — моё любимое место на земле',
    'люблю твою улыбку',
    'с тобой даже обычный день — праздник',
    'ты моё сердце',
    'хочу собирать с тобой рассветы',
    'обнимаю тебя крепко-крепко',
    'спасибо, что ты есть',
    'и ещё миллион любимых моментов'
  ],
  placeholderCaptions: [
    'наше любимое фото',
    'тот самый день',
    'мы вместе',
    'ещё один момент',
    'наша улыбка',
    'поймано на память'
  ],
  photoCaptions: [
    'наш любимый момент',
    'тот самый день',
    'мы вместе',
    'ещё одно воспоминание',
    'наша улыбка',
    'поймано на память'
  ],
  tapes: [
    'rgba(255, 224, 170, 0.82)',
    'rgba(255, 194, 208, 0.8)',
    'rgba(207, 231, 214, 0.85)',
    'rgba(224, 211, 250, 0.82)',
    'rgba(255, 211, 186, 0.82)'
  ],
  ratios: ['4 / 5', '3 / 4', '1 / 1', '4 / 5', '3 / 4', '4 / 5', '1 / 1', '3 / 4'],
  tilts: [-2.2, 1.7, -1.1, 2.1, -1.5, 1.2, -1.9, 1.5, -0.9, 2.2],
  tapeTilts: [-3, 2.5, -2, 3.5, -2.5, 1.8],
  reasonPalettes: [
    ['#ffe6e6', '#ffd0dc'],
    ['#fff3d4', '#ffe0ad'],
    ['#e4f1e5', '#cde4d3'],
    ['#eee4ff', '#dccdfa'],
    ['#ffe9d9', '#ffd2bc'],
    ['#ffe1e8', '#ffc5d4'],
    ['#e3eef8', '#c9dff3'],
    ['#fdebd2', '#f7d5b3']
  ],
  emptySlotCount: 6,
  maxPhotos: 30
};

/* ============================================================
   Иллюстрации для пустых мест под фото (6 штук)
   ============================================================ */
window.LOVE_PLACEHOLDERS = [
  {
    // Закат и холмы
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: закат над холмами">
      <defs>
        <linearGradient id="ph1-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffe0d6"/><stop offset=".55" stop-color="#ffb9aa"/><stop offset="1" stop-color="#f38d92"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph1-sky)"/>
      <circle cx="200" cy="228" r="128" fill="#fff2d6" opacity=".22"/>
      <circle cx="200" cy="228" r="84" fill="#fff3da" opacity=".92"/>
      <path d="M0 346 C 78 306, 150 318, 218 352 S 336 318, 400 342 V500 H0Z" fill="#e78792" opacity=".62"/>
      <path d="M0 392 C 92 348, 168 370, 250 402 S 348 372, 400 388 V500 H0Z" fill="#b8536d" opacity=".78"/>
      <path d="M0 438 C 108 404, 198 420, 278 447 S 368 430, 400 440 V500 H0Z" fill="#7c2e4c"/>
      <path d="M116 156 q 13 -13 26 0 M150 138 q 9 -9 18 0" fill="none" stroke="#9a4659" stroke-width="3" stroke-linecap="round" opacity=".65"/>
      <g fill="#fff4ee" opacity=".85">
        <path d="M330 116 c 2 -7 11 -7 13 0 c 2 -7 11 -7 13 0 c 0 8 -13 15 -13 15 s -13 -7 -13 -15z" transform="translate(-10 0) scale(.85)"/>
        <circle cx="92" cy="112" r="3"/><circle cx="322" cy="76" r="2.5"/><circle cx="270" cy="132" r="2"/>
      </g>
    </svg>`
  },
  {
    // Облако из сердечек
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: сердечки">
      <defs>
        <linearGradient id="ph2-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff2ec"/><stop offset=".55" stop-color="#ffe0e2"/><stop offset="1" stop-color="#ffd0db"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph2-bg)"/>
      <circle cx="200" cy="252" r="142" fill="#fff" opacity=".42"/>
      <circle cx="200" cy="252" r="166" fill="none" stroke="#e6788f" stroke-width="1.6" stroke-dasharray="4 9" opacity=".45"/>
      <path d="M200 352 C 148 316 102 282 102 232 C 102 202 124 182 152 182 C 172 182 190 192 200 210 C 210 192 228 182 248 182 C 276 182 298 202 298 232 C 298 282 252 316 200 352Z" fill="#fff" opacity=".7"/>
      <path d="M200 330 C 160 302 124 276 124 238 C 124 216 140 202 160 202 C 175 202 190 210 200 226 C 210 210 225 202 240 202 C 260 202 276 216 276 238 C 276 276 240 302 200 330Z" fill="#ee6683" opacity=".9"/>
      <g fill="#e75474">
        <path d="M82 130 c 3 -11 17 -11 20 0 c 3 -11 17 -11 20 0 c 0 12 -20 23 -20 23 s -20 -11 -20 -23z"/>
        <path d="M286 106 c 2 -7 11 -7 13 0 c 2 -7 11 -7 13 0 c 0 8 -13 15 -13 15 s -13 -7 -13 -15z" fill="#f39aab"/>
        <path d="M312 338 c 2 -6 9 -6 11 0 c 2 -6 9 -6 11 0 c 0 7 -11 13 -11 13 s -11 -6 -11 -13z" fill="#d9974b"/>
        <path d="M70 340 c 2 -7 10 -7 12 0 c 2 -7 10 -7 12 0 c 0 8 -12 14 -12 14 s -12 -6 -12 -14z" fill="#f39aab"/>
        <path d="M128 404 c 2 -6 8 -6 10 0 c 2 -6 8 -6 10 0 c 0 6 -10 12 -10 12 s -10 -6 -10 -12z" fill="#c62a52" opacity=".7"/>
        <path d="M276 410 c 2 -6 8 -6 10 0 c 2 -6 8 -6 10 0 c 0 6 -10 12 -10 12 s -10 -6 -10 -12z" fill="#c62a52" opacity=".55"/>
      </g>
      <g fill="#e8b06c">
        <path d="M150 100 l 5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z" opacity=".8"/>
        <path d="M242 384 l 4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z" opacity=".8"/>
        <path d="M318 190 l 3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" opacity=".7"/>
        <circle cx="84" cy="250" r="4" opacity=".6"/><circle cx="330" cy="258" r="3" opacity=".6"/>
      </g>
    </svg>`
  },
  {
    // Полароид-камера
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: фотоаппарат">
      <defs>
        <linearGradient id="ph3-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f0e6ff"/><stop offset=".55" stop-color="#e2d3fb"/><stop offset="1" stop-color="#f6d5e8"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph3-bg)"/>
      <circle cx="200" cy="256" r="150" fill="#fff" opacity=".32"/>
      <circle cx="330" cy="112" r="46" fill="#fff" opacity=".35"/>
      <circle cx="72" cy="400" r="34" fill="#fff" opacity=".28"/>
      <g transform="translate(82 160)">
        <rect x="42" y="-2" width="88" height="40" rx="13" fill="#fffaf7" stroke="#5c4572" stroke-width="4"/>
        <rect x="8" y="24" width="228" height="164" rx="32" fill="#fffaf7" stroke="#5c4572" stroke-width="4"/>
        <rect x="162" y="44" width="42" height="20" rx="9" fill="#d8c2f2" stroke="#5c4572" stroke-width="3.5"/>
        <circle cx="122" cy="108" r="52" fill="#f1e6ff" stroke="#5c4572" stroke-width="4"/>
        <circle cx="122" cy="108" r="33" fill="#c7a6eb" stroke="#5c4572" stroke-width="3.5"/>
        <path d="M122 121 c -13 -9 -21 -16 -21 -26 c 0 -7 5 -12 12 -12 c 4 0 8 2 9 6 c 1 -4 5 -6 9 -6 c 7 0 12 5 12 12 c 0 10 -8 17 -21 26z" fill="#fffaf7"/>
        <circle cx="48" cy="54" r="8" fill="#ffd0a0" stroke="#5c4572" stroke-width="3.5"/>
        <path d="M34 136 h26 M176 136 h26" stroke="#5c4572" stroke-width="4" stroke-linecap="round" opacity=".45"/>
      </g>
      <g fill="#fff" opacity=".85">
        <path d="M96 112 l 6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6z"/>
        <path d="M310 344 l 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z"/>
        <circle cx="316" cy="196" r="4"/><circle cx="74" cy="302" r="3.5"/>
      </g>
      <path d="M62 438 q 34 -24 68 0 t 68 0 t 68 0 t 68 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>
    </svg>`
  },
  {
    // Луна и звёзды
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: луна и звёзды">
      <defs>
        <linearGradient id="ph4-bg" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stop-color="#cfc2f3"/><stop offset=".5" stop-color="#9b8bce"/><stop offset="1" stop-color="#6c5ca3"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph4-bg)"/>
      <circle cx="200" cy="248" r="152" fill="#fff" opacity=".12"/>
      <path d="M252 148 a 98 98 0 1 0 66 150 a 82 82 0 1 1 -66 -150z" fill="#fff3d2"/>
      <circle cx="250" cy="226" r="14" fill="#f0dfc0" opacity=".55"/>
      <circle cx="296" cy="282" r="8" fill="#f0dfc0" opacity=".5"/>
      <circle cx="222" cy="170" r="6" fill="#f0dfc0" opacity=".5"/>
      <g fill="#fff6dc">
        <path d="M105 122 l 6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6z"/>
        <path d="M322 104 l 4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4z" opacity=".9"/>
        <path d="M98 314 l 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" opacity=".8"/>
        <circle cx="300" cy="390" r="4"/><circle cx="128" cy="212" r="3"/><circle cx="336" cy="208" r="3.5"/><circle cx="68" cy="238" r="2.5"/>
        <circle cx="240" cy="78" r="3.5"/><circle cx="168" cy="404" r="3"/>
      </g>
      <g fill="#ffd0dc" opacity=".9">
        <path d="M196 336 c 2 -8 12 -8 14 0 c 2 -8 12 -8 14 0 c 0 8 -14 16 -14 16 s -14 -8 -14 -16z"/>
        <path d="M112 410 c 2 -6 9 -6 11 0 c 2 -6 9 -6 11 0 c 0 7 -11 13 -11 13 s -11 -6 -11 -13z" opacity=".8"/>
        <path d="M306 436 c 2 -6 8 -6 10 0 c 2 -6 8 -6 10 0 c 0 6 -10 12 -10 12 s -10 -6 -10 -12z" opacity=".65"/>
      </g>
      <g fill="#fff" opacity=".28">
        <circle cx="84" cy="452" r="36"/><circle cx="330" cy="336" r="20"/>
      </g>
    </svg>`
  },
  {
    // Цветы-сердечки
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: цветы и сердечки">
      <defs>
        <linearGradient id="ph5-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f4f5e8"/><stop offset=".6" stop-color="#e2eedd"/><stop offset="1" stop-color="#cfe3ce"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph5-bg)"/>
      <circle cx="200" cy="210" r="116" fill="#fff" opacity=".4"/>
      <circle cx="298" cy="118" r="46" fill="#ffe8b8" opacity=".7"/>
      <path d="M0 412 C 98 372, 178 394, 256 420 S 352 392, 400 406 V500 H0Z" fill="#b9d5bd" opacity=".8"/>
      <path d="M0 452 C 104 426, 190 440, 270 460 S 360 444, 400 454 V500 H0Z" fill="#93b89b"/>
      <g fill="none" stroke="#5f8668" stroke-width="5" stroke-linecap="round">
        <path d="M136 448 C 132 392, 136 344, 130 290"/>
        <path d="M204 454 C 204 380, 214 322, 210 238"/>
        <path d="M278 446 C 280 390, 262 346, 274 300"/>
      </g>
      <g fill="#7ba383">
        <path d="M134 404 C 104 392, 92 372, 92 356 C 114 360, 132 376, 134 404z"/>
        <path d="M206 410 C 236 394, 246 370, 244 352 C 222 360, 208 380, 206 410z"/>
        <path d="M270 394 C 296 382, 306 362, 304 344 C 284 350, 272 370, 270 394z"/>
      </g>
      <g>
        <path d="M130 238 c -16 -24 -48 -38 -48 -66 c 0 -19 15 -32 34 -32 c 13 0 24 6 30 17 c 6 -11 17 -17 30 -17 c 19 0 34 13 34 32 c 0 28 -32 42 -48 66 c -8 12 -24 12 -32 0z" fill="#f07d96"/>
        <path d="M130 226 c -10 -16 -30 -26 -30 -44 c 0 -11 9 -19 20 -19 c 8 0 15 4 18 11 c 3 -7 10 -11 18 -11 c 11 0 20 8 20 19 c 0 18 -20 28 -30 44 c -4 6 -12 6 -16 0z" fill="#ffd8e0" opacity=".55"/>
      </g>
      <g>
        <path d="M210 190 c -12 -18 -36 -28 -36 -50 c 0 -14 11 -24 25 -24 c 10 0 18 5 23 13 c 5 -8 13 -13 23 -13 c 14 0 25 10 25 24 c 0 22 -24 32 -36 50 c -6 9 -18 9 -24 0z" fill="#fff7f2"/>
        <circle cx="220" cy="158" r="12" fill="#ffd9a8"/>
      </g>
      <g>
        <path d="M274 296 c -11 -16 -32 -25 -32 -44 c 0 -12 10 -21 22 -21 c 9 0 16 4 20 11 c 4 -7 11 -11 20 -11 c 12 0 22 9 22 21 c 0 19 -21 28 -32 44 c -5 8 -15 8 -20 0z" fill="#e8b06c"/>
      </g>
      <g fill="#fff" opacity=".75">
        <circle cx="84" cy="152" r="4"/><circle cx="326" cy="236" r="4"/><circle cx="80" cy="302" r="3"/><circle cx="330" cy="420" r="3.5"/>
      </g>
      <path d="M64 100 q 18 -16 36 0 M300 78 q 14 -12 28 0" fill="none" stroke="#9a8d76" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>
    </svg>`
  },
  {
    // Тёплые арки
    svg: `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Иллюстрация: тёплые арки и солнце">
      <defs>
        <linearGradient id="ph6-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffe9d5"/><stop offset="1" stop-color="#ffd2bc"/>
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill="url(#ph6-bg)"/>
      <path d="M60 430 V246 a 140 140 0 0 1 280 0 V430Z" fill="#f6ae8e"/>
      <path d="M104 430 V264 a 96 96 0 0 1 192 0 V430Z" fill="#ffe1cf"/>
      <circle cx="200" cy="290" r="60" fill="#ee7f75"/>
      <path d="M200 196 V170 M262 226 l 20 -20 M138 226 l -20 -20 M296 290 h 26 M78 290 h 26" fill="none" stroke="#ee7f75" stroke-width="7" stroke-linecap="round"/>
      <path d="M40 430 H360" stroke="#8d3a4f" stroke-width="7" stroke-linecap="round"/>
      <g fill="#8d3a4f" opacity=".85">
        <path d="M92 456 c 2 -7 11 -7 13 0 c 2 -7 11 -7 13 0 c 0 8 -13 15 -13 15 s -13 -7 -13 -15z"/>
        <path d="M208 456 c 2 -7 11 -7 13 0 c 2 -7 11 -7 13 0 c 0 8 -13 15 -13 15 s -13 -7 -13 -15z" opacity=".7"/>
      </g>
      <g fill="#fff" opacity=".85">
        <path d="M86 96 l 6 15 15 6 -15 6 -6 15 -6 -15 -15 -6 15 -6z"/>
        <path d="M314 134 l 4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4z"/>
      </g>
      <path d="M290 76 c 2 -7 11 -7 13 0 c 2 -7 11 -7 13 0 c 0 8 -13 15 -13 15 s -13 -7 -13 -15z" fill="#e9a25e" opacity=".85"/>
      <path d="M52 150 q 22 -20 44 0 t 44 0" fill="none" stroke="#d98a72" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>
    </svg>`
  }
];
