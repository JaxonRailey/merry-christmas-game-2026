/* Anteprima del link personalizzata. Con ?u= (o ?user=) in base64 il titolo diventa
   "Buon Natale {nome}". Serve perché WhatsApp e social non eseguono il JavaScript della pagina.
   Il nome si legge come in assets/game.js. */
export default async (request, context) => {
  const params = new URL(request.url).searchParams;
  const raw = params.get('user') || params.get('u');
  if (!raw) return;                                   // senza nome la pagina passa così com'è

  let name = '';
  try {
    const bin = atob(raw.replace(/ /g, '+'));
    name = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  } catch (e) { return; }
  name = name.trim().slice(0, 40);
  if (!name) return;

  const response = await context.next();
  if (!(response.headers.get('content-type') || '').includes('text/html')) return response;

  const safe = name.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');   // il nome arriva dall'URL
  const html = (await response.text()).replace(
    /(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*(")/g,
    (all, before, after) => before + 'Buon Natale ' + safe + after);

  const headers = new Headers(response.headers);     // il testo è cambiato: via lunghezza ed etichetta vecchie
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(html, { status: response.status, headers: headers });
};

export const config = { path: ['/', '/index.html'] };
