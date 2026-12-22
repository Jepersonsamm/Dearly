export type OccasionFilter =
  | 'all'
  | 'romantic'
  | 'Ulang Tahun'
  | 'Ucapan Selamat'
  | 'Hari Raya'
  | 'Tahun Baru';

export const OCCASION_FILTERS: Array<{
  id: OccasionFilter;
  labelId: string;
  labelEn: string;
}> = [
  { id: 'all', labelId: 'Semua', labelEn: 'All' },
  { id: 'romantic', labelId: 'Romantis', labelEn: 'Romantic' },
  { id: 'Ulang Tahun', labelId: 'Ulang Tahun', labelEn: 'Birthday' },
  { id: 'Ucapan Selamat', labelId: 'Ucapan Selamat', labelEn: 'Congratulations' },
  { id: 'Hari Raya', labelId: 'Hari Raya', labelEn: 'Festive / Holiday' },
  { id: 'Tahun Baru', labelId: 'Tahun Baru', labelEn: 'New Year' },
];

export function normalizeOccasionGroup(category?: string | null): Exclude<OccasionFilter, 'all'> {
  const c = (category || '').trim().toLowerCase();
  if (c.includes('ulang tahun') || c.includes('birthday')) return 'Ulang Tahun';
  if (c.includes('selamat') || c.includes('congrat')) return 'Ucapan Selamat';
  if (c.includes('hari raya') || c.includes('lebaran') || c.includes('fitri') || c.includes('natal') || c.includes('holiday')) {
    return 'Hari Raya';
  }
  if (c.includes('tahun baru') || c.includes('new year')) return 'Tahun Baru';
  return 'romantic';
}

export interface OccasionSample {
  title: string;
  recipientName: string;
  salutation: string;
  paragraphs: string[];
  closingLine: string;
  signature: string;
  postscript: string;
}

export function getOccasionSample(category: string | null | undefined, isEn: boolean): OccasionSample {
  const group = normalizeOccasionGroup(category);

  switch (group) {
    case 'Ulang Tahun':
      return isEn
        ? {
            title: 'Wishing You the Happiest Birthday',
            recipientName: 'Madeline',
            salutation: 'Happy Birthday, dearest Madeline,',
            paragraphs: [
              'May this new chapter bring you calm mornings, joyful surprises, and the courage to chase every dream you hold close to your heart.',
              'Thank you for bringing warmth and laughter into every room you walk into. Today we celebrate you and all the wonderful years ahead.',
            ],
            closingLine: 'With warmest wishes,',
            signature: 'Samuel',
            postscript: 'P.S. Make a wish before you replay the music.',
          }
        : {
            title: 'Selamat Ulang Tahun, Semoga Bahagia Selalu',
            recipientName: 'Madeline',
            salutation: 'Selamat ulang tahun, Madeline tersayang,',
            paragraphs: [
              'Semoga di usia yang baru ini, langkahmu selalu dimudahkan, hatimu selalu dilapangkan, dan setiap doa baik yang diam-diam kamu simpan menemukan jalannya satu per satu.',
              'Terima kasih sudah menjadi pribadi yang hangat dan membawa tawa bagi orang-orang di sekitarmu. Hari ini sepenuhnya untuk merayakanmu.',
            ],
            closingLine: 'Dengan doa dan harapan terbaik,',
            signature: 'Samuel',
            postscript: 'P.S. Jangan lupa buat satu harapan terbaikmu hari ini.',
          };

    case 'Ucapan Selamat':
      return isEn
        ? {
            title: 'So Proud of Your Achievement',
            recipientName: 'Madeline',
            salutation: 'Congratulations, Madeline!',
            paragraphs: [
              'Every late night, quiet effort, and moment of perseverance has finally paid off. Watching you reach this milestone fills us with so much pride.',
              'May this achievement open even brighter doors ahead. Take a moment today to pause, breathe, and celebrate how far you have come.',
            ],
            closingLine: 'Proudly cheering for you,',
            signature: 'Samuel',
            postscript: 'P.S. Dinner celebration is on us next weekend!',
          }
        : {
            title: 'Selamat atas Pencapaian Hebatmu',
            recipientName: 'Madeline',
            salutation: 'Selamat ya, Madeline!',
            paragraphs: [
              'Semua kerja keras, begadang, dan ketekunanmu akhirnya terbayar lunas. Melihatmu sampai di titik ini sungguh membuat kami semua ikut bangga dan terharu.',
              'Semoga pencapaian ini menjadi pembuka pintu menuju kesempatan-kesempatan baik berikutnya. Nikmati momen ini dan rayakan perjalananmu!',
            ],
            closingLine: 'Dengan penuh rasa bangga,',
            signature: 'Samuel',
            postscript: 'P.S. Kapan kita rayakan sambil makan bersama?',
          };

    case 'Hari Raya':
      return isEn
        ? {
            title: 'Warmest Festive Greetings',
            recipientName: 'Madeline & Family',
            salutation: 'Warmest Holiday Wishes to You, Madeline,',
            paragraphs: [
              'May this blessed celebration fill your home with peace, forgiveness, and heartfelt togetherness. Even across distances, our warmest prayers are always with you.',
              'Thank you for every kindness shared throughout the year. Wishing you abundant health, grace, and joy in the days ahead.',
            ],
            closingLine: 'With love and warm regards,',
            signature: 'Samuel',
            postscript: 'P.S. Hope we can gather together soon!',
          }
        : {
            title: 'Selamat Hari Raya, Mohon Maaf Lahir & Batin',
            recipientName: 'Madeline & Keluarga',
            salutation: 'Selamat Hari Raya untukmu, Madeline,',
            paragraphs: [
              'Di hari yang penuh berkah ini, semoga kedamaian, kesehatan, dan kebahagiaan senantiasa menyelimuti rumah dan hati kita semua. Dari lubuk hati terdalam, aku memohon maaf atas segala khilaf dalam kata maupun perbuatan.',
              'Meski jarak kadang memisahkan, doa hangat dan tali silaturahmi kita semoga tetap erat terjaga sepanjang waktu.',
            ],
            closingLine: 'Salam hangat penuh kasih,',
            signature: 'Samuel',
            postscript: 'P.S. Semoga segera bisa bersilaturahmi dan berkumpul kembali.',
          };

    case 'Tahun Baru':
      return isEn
        ? {
            title: 'Cheers to a Bright New Year',
            recipientName: 'Madeline',
            salutation: 'Happy New Year, dearest Madeline,',
            paragraphs: [
              'As the clock turns to a fresh chapter, thank you for being part of the memories that made the past year meaningful—both the bright days and the quiet ones.',
              'May the coming year greet you with gentle mornings, exciting adventures, good health, and reasons to smile every single week.',
            ],
            closingLine: 'Here is to new beginnings,',
            signature: 'Samuel',
            postscript: 'P.S. Let us make even better memories this year!',
          }
        : {
            title: 'Selamat Tahun Baru, Selamat Membuka Lembaran Baru',
            recipientName: 'Madeline',
            salutation: 'Selamat Tahun Baru, Madeline!',
            paragraphs: [
              'Terima kasih sudah menjadi bagian dari cerita dan kenangan berharga sepanjang tahun yang baru saja kita lewati. Setiap tawa, pelajaran, dan dukunganmu begitu berarti.',
              'Semoga tahun yang baru ini membawa kesehatan, ketenangan, rezeki yang berkah, serta keberanian untuk mewujudkan mimpi-mimpi baru.',
            ],
            closingLine: 'Menyambut hari-hari baik ke depan,',
            signature: 'Samuel',
            postscript: 'P.S. Mari buat lebih banyak kenangan indah di tahun ini!',
          };

    case 'romantic':
    default:
      return isEn
        ? {
            title: 'Through Every Twilight We Share',
            recipientName: 'Madeline',
            salutation: 'For Madeline, through every twilight we share,',
            paragraphs: [
              'There are days when words feel far too brief to hold the quiet peace that arrives every time I hear your voice. Amid the rush of the city and passing hours, your name remains the warmest place to come home to.',
              'Thank you for teaching me that love lives in gentle things: morning coffee, a held hand during rain, and soft laughter only the two of us understand.',
            ],
            closingLine: 'With all my longing and love,',
            signature: 'Samuel',
            postscript: 'P.S. Remember to play the accompanying melody while reading this letter.',
          }
        : {
            title: 'Di Setiap Senja yang Kita Lalui',
            recipientName: 'Madeline',
            salutation: 'Untuk Madeline, di setiap senja yang kita lalui,',
            paragraphs: [
              'Ada hari-hari ketika kata terasa terlalu singkat untuk menampung betapa tenangnya hatiku setiap kali mendengar suaramu. Di tengah riuhnya kota dan waktu yang terus berlari, namamu selalu menjadi tempat pulang yang paling hangat.',
              'Terima kasih telah mengajariku bahwa cinta hadir dalam hal-hal sederhana: kopi hangat di pagi hari, genggaman tangan saat hujan turun, dan tawa kecil yang hanya kita berdua mengerti.',
            ],
            closingLine: 'Dengan seluruh rindu dan kasih,',
            signature: 'Samuel',
            postscript: 'P.S. Jangan lupa putar melodi pengiringnya sambil membaca surat ini.',
          };
  }
}
