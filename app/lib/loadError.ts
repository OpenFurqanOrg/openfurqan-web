/** What to tell the reader when something can't be loaded. A dropped connection only gives the browser's own wording. */
export const loadErrorMessage = (error: unknown) => {
  if (error instanceof TypeError) return "Check your connection and try again.";
  return error instanceof Error ? error.message : String(error);
};
