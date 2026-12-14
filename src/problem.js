// problemText(err): what to tell the person when something fails. A TODO line is shown as it is, so you see
// which TODO is next; anything else gets a plain message. You can leave this file as it is.
export function problemText(err) {
  const message = String((err && err.message) || err);
  if (/^TODO \d/.test(message)) return message;
  return 'Something went wrong on this phone. Please try again.';
}
