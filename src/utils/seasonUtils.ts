/**
 * Season & Weekly Cycle Utilities for NeuroCycle Leaderboard
 * Menangani siklus mingguan (Senin 00:00:00 - Minggu 23:59:59 WIB),
 * identifier musim ISO, parser tanggal multibahasa/format, dan countdown sisa waktu.
 */

export interface WeekBounds {
  monday: Date;
  sunday: Date;
}

/**
 * Mendapatkan batas waktu awal minggu (Senin 00:00:00.000)
 * dan akhir minggu (Minggu 23:59:59.999) dari tanggal referensi.
 */
export function getCurrentWeekBounds(referenceDate: Date = new Date()): WeekBounds {
  const d = new Date(referenceDate);
  const day = d.getDay(); // 0 is Sunday, 1 is Monday ... 6 is Saturday
  // Jika hari Minggu (0), mundur 6 hari untuk mencapai Senin. Jika Senin-Sabtu (1..6), mundur (day - 1).
  const diffToMonday = (day === 0 ? -6 : 1) - day;

  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  return { monday, sunday };
}

/**
 * Menghasilkan Season ID unik berdasarkan standar ISO Week (contoh: "2026-W48").
 */
export function getSeasonId(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Menghasilkan label musim yang ramah dibaca manusia (contoh: "23 Nov - 29 Nov 2026").
 */
export function getSeasonLabel(referenceDate: Date = new Date()): string {
  const { monday, sunday } = getCurrentWeekBounds(referenceDate);
  const startDay = monday.getDate();
  const startMonth = monday.toLocaleDateString('id-ID', { month: 'short' });
  const endDay = sunday.getDate();
  const endMonth = sunday.toLocaleDateString('id-ID', { month: 'short' });
  const year = sunday.getFullYear();
  return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`;
}

/**
 * Mengecek apakah saat ini berada di jendela klaim akhir pekan (Hari Minggu, 00:00 - 23:59)
 * sebelum reset mingguan pada Senin 00:00.
 */
export function isWeekendClaimWindow(now: Date = new Date()): boolean {
  return now.getDay() === 0;
}

/**
 * Menghitung sisa waktu hingga reset mingguan (Minggu 23:59:59).
 */
export function getTimeUntilWeeklyReset(now: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpiringSoon: boolean;
  formattedString: string;
} {
  const { sunday } = getCurrentWeekBounds(now);
  const diffMs = Math.max(0, sunday.getTime() - now.getTime());

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} Hari`);
  if (hours > 0 || days > 0) parts.push(`${hours} Jam`);
  parts.push(`${minutes} Menit`);

  return {
    days,
    hours,
    minutes,
    seconds,
    isExpiringSoon: days === 0 && hours < 6,
    formattedString: parts.join(' ')
  };
}

const INDONESIAN_MONTHS: Record<string, number> = {
  jan: 0, januari: 0,
  feb: 1, februari: 1,
  mar: 2, maret: 2,
  apr: 3, april: 3,
  mei: 4, may: 4,
  jun: 5, juni: 5,
  jul: 6, juli: 6,
  agu: 7, agt: 7, agustus: 7, aug: 7,
  sep: 8, sept: 8, september: 8,
  okt: 9, oktober: 9, oct: 9,
  nov: 10, nop: 10, november: 10,
  des: 11, desember: 11, dec: 11,
};

/**
 * Parser tangguh untuk berbagai format tanggal riwayat:
 * - Firestore Timestamp ({ seconds, nanoseconds } / .toDate())
 * - ISO string: "2026-12-08T04:20:00.000Z"
 * - ID format: "08/12/2026, 11.41.00" atau "8/12/2026 11:41:00" atau "8/12/2026" (DD/MM/YYYY)
 * - ID nama bulan: "8 Des 2026" atau "08 Desember 2026"
 * - Timestamp angka / Date object
 */
export function parseDateSafe(dateVal: any): Date | null {
  if (!dateVal) return null;
  if (dateVal instanceof Date) return isNaN(dateVal.getTime()) ? null : dateVal;
  if (typeof dateVal === 'object') {
    if (typeof dateVal.toDate === 'function') {
      const d = dateVal.toDate();
      return d instanceof Date && !isNaN(d.getTime()) ? d : null;
    }
    if (typeof dateVal.seconds === 'number') {
      const d = new Date(dateVal.seconds * 1000);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  if (typeof dateVal === 'number') {
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof dateVal === 'string') {
    const clean = dateVal.trim();
    if (!clean) return null;

    // 1. Prioritaskan format DD/MM/YYYY (mis. "8/12/2026, 12.50.00" atau "08/12/2026")
    //    SEBELUM Date.parse(), karena Date.parse("8/12/2026") di Chrome dibaca sebagai MM/DD/YYYY (12 Agustus)!
    const slashMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (slashMatch) {
      const day = Number(slashMatch[1]);
      const month = Number(slashMatch[2]);
      const year = Number(slashMatch[3]);
      const hour = slashMatch[4] ? Number(slashMatch[4]) : 0;
      const min = slashMatch[5] ? Number(slashMatch[5]) : 0;
      const sec = slashMatch[6] ? Number(slashMatch[6]) : 0;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const d = new Date(year, month - 1, day, hour, min, sec);
        if (!isNaN(d.getTime())) return d;
      }
    }

    // 2. Format tanggal berbahasa Indonesia: "8 Des 2026" atau "08 Desember 2026, 12.30"
    const textMonthMatch = clean.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (textMonthMatch) {
      const day = Number(textMonthMatch[1]);
      const monthIdx = INDONESIAN_MONTHS[textMonthMatch[2].toLowerCase()];
      const year = Number(textMonthMatch[3]);
      if (monthIdx !== undefined && day >= 1 && day <= 31) {
        const hour = textMonthMatch[4] ? Number(textMonthMatch[4]) : 0;
        const min = textMonthMatch[5] ? Number(textMonthMatch[5]) : 0;
        const sec = textMonthMatch[6] ? Number(textMonthMatch[6]) : 0;
        const d = new Date(year, monthIdx, day, hour, min, sec);
        if (!isNaN(d.getTime())) return d;
      }
    }

    // 3. Fallback ke native parse (ISO 8601 "YYYY-MM-DD..." / RFC)
    const nativeParsed = Date.parse(clean);
    if (!isNaN(nativeParsed)) {
      return new Date(nativeParsed);
    }
  }
  return null;
}

/**
 * Memeriksa apakah suatu tanggal berada dalam minggu yang ditentukan.
 */
export function isDateInCurrentWeek(dateVal: any, referenceDate: Date = new Date()): boolean {
  const d = parseDateSafe(dateVal);
  if (!d) return false;
  const { monday, sunday } = getCurrentWeekBounds(referenceDate);
  return d.getTime() >= monday.getTime() && d.getTime() <= sunday.getTime();
}
