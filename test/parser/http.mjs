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

  it('starts each message with a new context', () => {
    const instance = hljs.newInstance();
    for (const name of ['http', 'json']) {
      instance.registerLanguage(name, hljs.getLanguage(name).rawDefinition);
    }
    // Two names for one grammar, so that the second block is not a continuation.
    instance.registerLanguage('http-second', hljs.getLanguage('http').rawDefinition);
    instance.registerLanguage('two-blocks', () => ({
      contains: [
        { begin: /<1>/, end: /<\/1>/, excludeBegin: true, excludeEnd: true, subLanguage: 'http' },
        { begin: /<2>/, end: /<\/2>/, excludeBegin: true, excludeEnd: true, subLanguage: 'http-second' }
      ]
    }));
    const html = instance.highlight(
      '<1>POST / HTTP/1.1\nContent-Type: application/json\n\n{"x": 1}</1>\n'
      + '<2>POST / HTTP/1.1\nHost: example.org\n\n{"x": 1}</2>',
      { language: 'two-blocks' }
    ).value;
    html.match(/language-json/g).length.should.equal(1);
  });

  it('highlights the common body types', () => {
    const types = {
      'application/graphql': 'graphql',
      'application/graphql-response+json': 'json',
      'application/javascript': 'javascript',
      'application/jsonl': 'json',
      'application/x-ndjson': 'json',
      'application/x-yaml': 'yaml',
      'application/yaml; charset=utf-8': 'yaml',
      'application/vnd.oai.openapi+yaml': 'yaml',
      'Text/CSS': 'css',
      'text/javascript': 'javascript',
      'text/markdown': 'markdown'
    };
    for (const [type, language] of Object.entries(types)) {
      render(`HTTP/1.1 200 OK\nContent-Type: ${type}\n\nx`)
        .should.containEql(`<span class="language-${language}">`);
    }
  });

  it('leaves a body of any other type plain', () => {
    for (const type of [
      'text/plain', 'text/csv', 'image/png', 'application/octet-stream',
      'application/x-www-form-urlencoded', 'application/constructor',
      'application/__proto__', 'json'
    ]) {
      render(`HTTP/1.1 200 OK\nContent-Type: ${type}\n\n{"x": 1}`).should.not.match(/language-/);
    }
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

  it('lets a later JSON Content-Type replace a plain one', () => {
    const html = render('GET / HTTP/1.1\nContent-Type: text/plain\nContent-Type: application/json\nHost: x\n\n{"x": 1}');
    html.should.match(/language-json/);
  });

  it('reads only the media type of the Content-Type header', () => {
    for (const header of [
      'Accept: application/json',
      'X-Content-Type: application/json',
      'Content-Type: application/json-seq',
      'Content-Type: multipart/related; type="application/json"'
    ]) {
      render(`POST / HTTP/1.1\n${header}\n\n{"x": 1}`).should.not.match(/language-/);
    }
  });

  it('lets an empty last Content-Type clear the selection', () => {
    const html = render('GET / HTTP/1.1\nContent-Type: application/json\nCONTENT-TYPE:\n\n{"x": 1}');
    html.should.not.match(/language-/);
  });

  it('does not treat leading blank lines as a body', () => {
    const html = render('\n\nPOST / HTTP/1.1\nContent-Type: application/json\n\n{"ok": true}');
    html.should.match(/hljs-keyword/);
    html.should.match(/language-json/);
  });

  it('finds headers after leading blank lines or text', () => {
    for (const lead of ['\n\n', 'Example text\n\n', '\n\n:status: 200\n']) {
      const html = render(`${lead}Content-Type: application/json\n\n{"ok": true}`);
      html.should.match(/<span class="hljs-attribute">Content-Type/);
      html.should.match(/language-json/);
    }
  });

  it('finds a start line after a caption that looks like a header', () => {
    const html = render('Request:\nPOST / HTTP/1.1\nContent-Type: application/json\n\n{"ok": true}');
    html.should.match(/<span class="hljs-keyword">POST/);
    html.should.match(/language-json/);
  });

  // Each message is highlighted alone: the grammar reads one start line only.
  it('highlights start lines with other versions', () => {
    const meta = version => `<span class="hljs-meta">${version}</span>`;
    for (const version of ['HTTP/0.9', 'HTTP/2.0', 'HTTP/3.0']) {
      render(`GET /index.html ${version}`).should.containEql(meta(version));
      render(`${version} 200`).should.containEql(meta(version));
    }
  });
}
