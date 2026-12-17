// Pure request-parameter validators for the weather proxy. Each returns true
// when the value is acceptable (absent is acceptable — presence is enforced by
// the individual route cases). Side-effect-free so they're unit-testable without
// importing the handler, which starts a setInterval at module load.

export function validCoords(lat, lon) {
  if (lat === undefined && lon === undefined) return true;
  const latN = Number(lat), lonN = Number(lon);
  return Number.isFinite(latN) && Number.isFinite(lonN)
    && latN >= -90 && latN <= 90 && lonN >= -180 && lonN <= 180;
}

export function validStationId(stationId) {
  return stationId === undefined || /^[A-Za-z0-9._-]+$/.test(stationId);
}

export function validDate(date) {
  return date === undefined || /^\d{8}$/.test(date);
}

// TWC's limit for one startDate–endDate request, counting both ends.
export const MAX_RANGE_DAYS = 31;

// YYYYMMDD → days since the epoch, or null when it isn't a real calendar date.
function dayNumber(date) {
  if (typeof date !== 'string' || !validDate(date)) return null;
  const iso = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  // Some engines roll 02-30 over to March, so compare what came back.
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) return null;
  return ms / 86_400_000;
}

// Both ends or neither, in order, and no longer than TWC allows.
export function validDateRange(startDate, endDate) {
  if (startDate === undefined && endDate === undefined) return true;
  const start = dayNumber(startDate), end = dayNumber(endDate);
  return start !== null && end !== null && end >= start && end - start < MAX_RANGE_DAYS;
}
