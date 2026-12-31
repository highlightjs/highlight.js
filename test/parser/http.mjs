import { hljs } from "../../build/esm/all.js";

export default function() {
  const render = text => hljs.highlight(text, { language: 'http' }).value;

  it('does not reuse a Content-Type across documents', () => {
    const jsonDoc = 'POST /a HTTP/1.1\nContent-Type: application/json\n\n{"x": 1}';
    const bodyOnly = '\n{"x": 1}';
    render(jsonDoc).should.match(/language-json/);
    render(bodyOnly).should.not.match(/language-/);
    render(jsonDoc).should.match(/language-json/);
  });

  it('maps text/html and structured suffixes', () => {
    render('GET / HTTP/1.1\nContent-Type: text/html\n\n<b>hi</b>').should.match(/language-xml/);
    render('POST / HTTP/1.1\nContent-Type: application/problem+json\n\n{"title": "x"}').should.match(/language-json/);
    render('GET / HTTP/1.1\nCONTENT-TYPE: image/svg+xml\n\n<svg/>').should.match(/language-xml/);
  });

  it('lets the last Content-Type win', () => {
    const html = render('GET / HTTP/1.1\nContent-Type: application/json\nContent-Type: text/plain\n\n{"x": 1}');
    html.should.not.match(/language-/);
  });

  it('lets an empty last Content-Type clear the selection', () => {
    const html = render('GET / HTTP/1.1\nContent-Type: application/json\nCONTENT-TYPE:\n\n{"x": 1}');
    html.should.not.match(/language-/);
  });

  it('cleans up _priv_context after a top-level parse', () => {
    render('POST /a HTTP/1.1\nContent-Type: application/json\n\n{"x": 1}');
    (hljs._priv_context === undefined).should.be.true();
    render('{"x": 1}');
    (hljs._priv_context === undefined).should.be.true();
  });

  it('does not treat leading blank lines as a body', () => {
    const html = render('\n\nPOST / HTTP/1.1\nContent-Type: application/json\n\n{"ok": true}');
    html.should.match(/hljs-keyword/);
    html.should.match(/language-json/);
  });
}
