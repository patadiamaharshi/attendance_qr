import { format, utcToZonedTime } from 'date-fns-tz';

export function getCompanyTimezone(): string {
  return process.env.COMPANY_TIMEZONE || 'Asia/Kolkata';
}

export function toCompanyDateString(date: Date = new Date(), tz: string = getCompanyTimezone()): string {
  const zoned = utcToZonedTime(date, tz);
  return format(zoned, 'yyyy-MM-dd', { timeZone: tz });
}

export function toCompanyZonedDate(date: Date = new Date(), tz: string = getCompanyTimezone()): Date {
  return utcToZonedTime(date, tz);
}

/**
 * Parse "HH:mm" or "HH:mm:ss" into total minutes from midnight.
 */
export function timeStringToMinutes(timeStr: string): number {
  const parts = (timeStr || '09:00').split(':').map((n) => parseInt(n, 10));
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

/**
 * Returns minutes from midnight in the configured company timezone.
 */
export function getMinutesOfDayInTimezone(date: Date, tz: string = getCompanyTimezone()): number {
  const zoned = utcToZonedTime(date, tz);
  return zoned.getHours() * 60 + zoned.getMinutes();
}

/**
 * Haversine distance in meters between two GPS coordinates.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
