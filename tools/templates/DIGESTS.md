## Subresource Integrity

If you are loading Highlight.js via CDN you may wish to use [Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity) to guarantee that you are using a legitimate build of the library.

Highlight.js v12 is distributed as ES modules. Load the core, then any grammars you need, with `<script type="module">`:

```html
<script type="module">
  import hljs from "//cdnjs.cloudflare.com/ajax/libs/highlight.js/<!-- $VERSION -->/highlight.min.js";
  // and it's easy to individually load additional languages
  import go from "//cdnjs.cloudflare.com/ajax/libs/highlight.js/<!-- $VERSION -->/languages/go.min.js";
  hljs.registerLanguage("go", go);
</script>
```

The SHA-384 digest for every file is listed below. An ES module `import` cannot carry an `integrity` attribute, so to have the browser verify a file before it runs, preload it with SRI: `<link rel="modulepreload" href="..." integrity="sha384-..." crossorigin="anonymous">`. A bare `<script type="module" src>` tag with `integrity` does verify the file, but v12 modules only `export` and set no global, so that tag alone will not make `hljs` available.

### Digests

```
<!-- $DIGEST_LIST -->
```