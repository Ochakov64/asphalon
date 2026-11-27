export const capitalize = (word: string): string => {
  if (!word) return '';
  return word[0].toUpperCase() + word.substring(1).toLowerCase();
};

/**
 * Extract short username from Matrix ID.
 * @example "@john:matrix.example.com" => "john"
 * @example "john" => "john"
 */
export const getShortUsername = (matrixId: string): string => {
  if (!matrixId) return '';
  // Remove @ prefix and :server suffix
  const match = matrixId.match(/^@?([^:]+)/);
  return match ? match[1] : matrixId;
};

/**
 * Get display name with short username fallback.
 * If displayName is available, use it. Otherwise, extract short username from Matrix ID.
 */
export const getDisplayName = (displayName: string | undefined, matrixId: string): string => {
  if (displayName && displayName !== matrixId) {
    return displayName;
  }
  return getShortUsername(matrixId);
};
