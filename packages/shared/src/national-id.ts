/**
 * Derives birth date from an Egyptian National ID.
 * 
 * Format: CYYMMDDPPPPN where:
 * - C = Century (2 = 1900s, 3 = 2000s)
 * - YY = Year
 * - MM = Month
 * - DD = Day
 * - PPPP = Governorate + sequence
 * - N = Check digit
 * 
 * @param nationalId 14-digit Egyptian National ID
 * @returns Date object or null if invalid
 */
export function deriveBirthDate(nationalId: string): Date | null {
  if (!nationalId || nationalId.length !== 14) return null;

  const centuryCode = parseInt(nationalId.substring(0, 1));
  const yearPart = parseInt(nationalId.substring(1, 3));
  const month = parseInt(nationalId.substring(3, 5));
  const day = parseInt(nationalId.substring(5, 7));

  let year: number;
  if (centuryCode === 2) {
    year = 1900 + yearPart;
  } else if (centuryCode === 3) {
    year = 2000 + yearPart;
  } else {
    return null; // Invalid century code
  }

  const date = new Date(year, month - 1, day);

  // Validate the date is real
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Validates Egyptian National ID format (14 digits).
 */
export function isValidNationalIdFormat(nationalId: string): boolean {
  return /^[23]\d{13}$/.test(nationalId);
}
