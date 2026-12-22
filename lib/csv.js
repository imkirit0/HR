// CSV cells for the browser exports and the bank file.
/** Excel runs a cell that starts like a formula, so such text gets a leading apostrophe. Plain numbers, negative ones included, stay numbers. */
export const csvCell = c => { const s = String(c ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(\.\d+)?$/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
/** Undoes that when a file exported here is imported again. */
export const csvValue = s => s.replace(/^'(?=[=+\-@\t\r])/, '');
