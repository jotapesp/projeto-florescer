const APENAS_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function parseDataSegura(data) {
  if (!data) return null;
  return APENAS_DATA.test(data) ? new Date(`${data}T00:00:00`) : new Date(data);
}
