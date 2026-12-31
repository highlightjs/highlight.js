import { hljs } from "../../build/esm/all.js";

export default function() {
  const render = text => hljs.highlight(text, { language: 'http' }).value;
  const hasJson = html => html.includes('language-json');
  const hasXml = html => html.includes('language-xml');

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
}
