// Small helpers that every request handler uses.

export const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

// Stops the request with an error. The code lets the browser show the message in the
// user's language (`errors.<code>` in web/i18n).
export function problem(code, message, status = 400, details = {}) {
  throw Object.assign(new Error(message), { status, code, details });
}

// Trimmed text from a request, or an error when it is missing or too long.
export function clean(input, name, max = 100, required = true, field) {
  if (typeof input !== "string" || input.trim().length > max || (required && !input.trim())) {
    const rule = required ? " is required and must have " : " must have ";
    problem(
      required ? "text_length" : "text_length_optional",
      name + rule + max + " characters or fewer.",
      400,
      { field, max },
    );
  }
  return input.trim();
}

// An ID from a request. Anything that is not text becomes '', which matches no row.
export const idOf = (value) => (typeof value === "string" ? value : "");

export const newId = () => crypto.randomUUID();

// True when a browser says the request came from another website.
export function fromOtherSite(request) {
  const origin = request.headers.get("Origin");
  return Boolean(origin) && origin !== new URL(request.url).origin;
}
