export function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}
export function getItems(data) {
  return Array.isArray(data) ? data : data?.results || [];
}
