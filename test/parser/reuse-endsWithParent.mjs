import { hljs } from "../../build/esm/all.js";

export default function () {

  describe("modes containing 'endsWithParent'", () => {
    it("should be allowed to be reused", () => {
      hljs.registerLanguage('test-language', (hljs) => {

        const TAG_CONTENTS = {className: 'name', begin: /\w+/, starts: {endsWithParent: true}};

        const PAREN_TAG = {className: 'tag', begin: /\(/, end: /\)/, contains: [TAG_CONTENTS]};
        const SQUARE_BRACKET_TAG = {className: 'tag', begin: /\[/, end: /\]/, contains: [TAG_CONTENTS]};

        return {
          contains: [PAREN_TAG, SQUARE_BRACKET_TAG]
        };
      });

      hljs.highlight('(abc 123) [abc 123] (abc 123)', {language: 'test-language'}).value
        .should.equal(
        '<span class="hljs-tag">(<span class="hljs-name">abc</span> 123)</span> ' +
        '<span class="hljs-tag">[<span class="hljs-name">abc</span> 123]</span> ' +
        '<span class="hljs-tag">(<span class="hljs-name">abc</span> 123)</span>'
      )
    })

    const independent = { scope: 'string', match: /note/ };
    const nestedVariants = [
      {
        description: 'on the common mode',
        createMode: () => ({
          endsWithParent: true,
          variants: [{ begin: /foo/ }, { begin: /bar/ }, { ...independent, endsWithParent: false }]
        })
      },
      {
        description: 'on individual variants',
        createMode: () => ({
          variants: [
            { begin: /foo/, endsWithParent: true },
            { begin: /bar/, endsWithParent: true },
            independent
          ]
        })
      },
      {
        description: 'in a starts mode',
        createMode: () => ({
          starts: { endsWithParent: true },
          variants: [{ match: /foo/ }, { match: /bar/ }, { ...independent, starts: null }]
        })
      }
    ];

    for (const { description, createMode } of nestedVariants) {
      it('should use each parent variant end when declared ' + description, () => {
        for (const reverse of [false, true]) {
          const instance = hljs.newInstance();
          const variants = [{ begin: /\(/, end: /\)/ }, { begin: /\[/, end: /\]/ }];
          if (reverse) variants.reverse();

          instance.registerLanguage('nested-variants', () => ({
            contains: [
              { scope: 'tag', variants, contains: [createMode()] },
              { scope: 'keyword', match: /done/ }
            ]
          }));

          const options = { language: 'nested-variants' };
          instance.highlight('(foo) done [bar] done', options).value.should.equal(
            '<span class="hljs-tag">(foo)</span> <span class="hljs-keyword">done</span> ' +
            '<span class="hljs-tag">[bar]</span> <span class="hljs-keyword">done</span>'
          );
          instance.highlight('(note) done [note] done', options).value.should.equal(
            '<span class="hljs-tag">(<span class="hljs-string">note</span>)</span> ' +
            '<span class="hljs-keyword">done</span> ' +
            '<span class="hljs-tag">[<span class="hljs-string">note</span>]</span> ' +
            '<span class="hljs-keyword">done</span>'
          );
        }
      });
    }
  })
}
