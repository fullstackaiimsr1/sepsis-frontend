// Test IDs for the home / landing feature. Naming follows the directive
// in ./auth.js (keys camelCase, values kebab-case `<feature>-<element>`).

export const HOME = {
	emergentLink: 'home-emergent-link',
};

// Date and time formatter: Only formats valid ISO/Date strings
export const formatValue = (val) => {
  // 1. if value null, undefined or empty string so - "NA"
  if (val === null || val === undefined || val === "") return "NA";

  // 2. if value Date string (like T and valid Date presence check)
  if (typeof val === "string" && val.includes("T") && !isNaN(Date.parse(val))) {
    const d = new Date(val);

    // Format Date: dd/mm/yyyy
    const datePart = d.toLocaleDateString("en-GB");

    // Format Time: hh:mm:ss
    const hours = String(d.getUTCHours()).padStart(2, "0");
    const minutes = String(d.getUTCMinutes()).padStart(2, "0");
    const seconds = String(d.getUTCSeconds()).padStart(2, "0");

    return `${datePart} - ${hours}:${minutes}:${seconds}`;
  }

  // 3. remaining all types (Number, Boolean, Normal String) return binary/unmodified
  return val;
};
