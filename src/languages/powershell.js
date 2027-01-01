/*
Language: PowerShell
Description: PowerShell is a task-based command-line shell and scripting language built on .NET.
Author: David Mohundro <david@mohundro.com>
Contributors: Nicholas Blumhardt <nblumhardt@nblumhardt.com>, Victor Zhou <OiCMudkips@users.noreply.github.com>, Nicolas Le Gall <contact@nlegall.fr>
Website: https://docs.microsoft.com/en-us/powershell/
Category: scripting
*/

export default function(hljs) {
  const TYPES = [
    "string",
    "char",
    "byte",
    "int",
    "long",
    "bool",
    "decimal",
    "single",
    "double",
    "DateTime",
    "xml",
    "array",
    "hashtable",
    "void"
  ];

  // https://docs.microsoft.com/en-us/powershell/scripting/developer/cmdlet/approved-verbs-for-windows-powershell-commands
  const VALID_VERBS =
    'Add|Clear|Close|Copy|Enter|Exit|Find|Format|Get|Hide|Join|Lock|'
    + 'Move|New|Open|Optimize|Pop|Push|Redo|Remove|Rename|Reset|Resize|'
    + 'Search|Select|Set|Show|Skip|Split|Step|Switch|Undo|Unlock|'
    + 'Watch|Backup|Checkpoint|Compare|Compress|Convert|ConvertFrom|'
    + 'ConvertTo|Dismount|Edit|Expand|Export|Group|Import|Initialize|'
    + 'Limit|Merge|Mount|Out|Publish|Restore|Save|Sync|Unpublish|Update|'
    + 'Approve|Assert|Build|Complete|Confirm|Deny|Deploy|Disable|Enable|Install|Invoke|'
    + 'Register|Request|Restart|Resume|Start|Stop|Submit|Suspend|Uninstall|'
    + 'Unregister|Wait|Debug|Measure|Ping|Repair|Resolve|Test|Trace|Connect|'
    + 'Disconnect|Read|Receive|Send|Write|Block|Grant|Protect|Revoke|Unblock|'
    + 'Unprotect|Use|ForEach|Sort|Tee|Where';

  const COMPARISON_OPERATORS =
    '-and|-as|-band|-bnot|-bor|-bxor|-casesensitive|-ccontains|-ceq|-cge|-cgt|'
    + '-cle|-clike|-clt|-cmatch|-cne|-cnotcontains|-cnotlike|-cnotmatch|-contains|'
    + '-creplace|-csplit|-eq|-exact|-f|-file|-ge|-gt|-icontains|-ieq|-ige|-igt|'
    + '-ile|-ilike|-ilt|-imatch|-in|-ine|-inotcontains|-inotlike|-inotmatch|'
    + '-ireplace|-is|-isnot|-isplit|-join|-le|-like|-lt|-match|-ne|-not|'
    + '-notcontains|-notin|-notlike|-notmatch|-or|-regex|-replace|-shl|-shr|'
    + '-split|-wildcard|-xor';

  const KEYWORDS = {
    // [A-Za-z_] rather than the [A-z] range, which also matches [ \ ] ^ and
    // backtick; `_` is a legal name character (Get-My_Var, $my_var).
    $pattern: /-?[A-Za-z_\.\-]+\b/,
    keyword:
      'if else foreach return do while until elseif begin for trap data dynamicparam '
      + 'end break throw param continue finally in switch exit filter try process catch '
      + 'hidden static parameter',
    built_in:
      'ac asnp cat cd CFS chdir clc clear clhy cli clp cls clv cnsn compare copy cp '
      + 'cpi cpp curl cvpa dbp del diff dir dnsn ebp echo epal epcsv epsn erase etsn exsn fc fhx '
      + 'fl ft fw gal gbp gc gcb gci gcm gcs gdr gerr ghy gi gin gjb gl gm gmo gp gps gpv group '
      + 'gsn gsnp gsv gtz gu gv gwmi h history icm iex ihy ii ipal ipcsv ipmo ipsn irm ise iwmi '
      + 'iwr kill lp ls man md measure mi mount move mp mv nal ndr ni nmo npssc nsn nv ogv oh '
      + 'popd ps pushd pwd r rbp rcjb rcsn rd rdr ren ri rjb rm rmdir rmo rni rnp rp rsn rsnp '
      + 'rujb rv rvpa rwmi sajb sal saps sasv sbp sc scb select set shcm si sl sleep sls sort sp '
      + 'spjb spps spsv start stz sujb sv swmi tee trcm type wget where wjb write'
    // TODO: 'validate[A-Z]+' can't work in keywords
  };

  const TITLE_NAME_RE = /\w[\w\d]*((-)[\w\d]+)*/;

  const BACKTICK_ESCAPE = {
    begin: '`[\\s\\S]',
  };

  const VARIABLE_NAME = /\$\w[\w:]*/;
  const VAR = {
    className: 'variable',
    variants: [
      { begin: /\$\B/ },
      {
        className: 'keyword',
        begin: /\$this/
      },
      { begin: VARIABLE_NAME }
    ]
  };

  const LITERAL = {
    className: 'literal',
    begin: /\$(null|true|false)\b/
  };

  // https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_numeric_literals
  const HEXADECIMAL = /0x[\da-f]+/;
  const BINARY = /0b[01]+/;
  const DECIMAL = /\d+(\.\d*)?(e[+-]?\d+)?/;
  // a type suffix (`100L`, `1.5d`) comes before a multiplier (`100MB`, `100Lgb`)
  const TYPE_SUFFIX = /(u?[ysl]|[und])?/;
  const MULTIPLIER = /([kmgtp]b)?/;
  const NUMBER = {
    scope: 'number',
    match: hljs.regex.concat(
      /\b/,
      hljs.regex.either(HEXADECIMAL, BINARY, DECIMAL),
      TYPE_SUFFIX,
      MULTIPLIER,
      /\b/
    ),
  };
  // Limit signed numbers to simple assignments at the start of a line.
  // In command arguments such as `git log -1`, keep the existing flag scope.
  // A trailing backtick or comma continues the previous command, so the
  // next line is still an argument, not an assignment.
  const NEGATIVE_ASSIGNMENT_NUMBER = {
    scope: "number",
    match: hljs.regex.concat(
      // Not a backtick-continued command: the previous line must not end
      // in a backtick that is not inside a comment. The inner lookbehind
      // only counts a `#` as a comment marker at line start or after
      // whitespace or `;`, so `"a#b"` does not mask a real continuation.
      "(?<!(?<!(?:^|[ \\t;])#[^\\n]*)`\\n[^\\n]*=[ \\t]*)",
      // Not a comma-continued command: the previous line must not end
      // in a comma, allowing intervening comment/blank lines. The inner
      // lookbehind applies the same comment-marker rule as above, so a
      // comma inside a comment does not suppress a fresh assignment.
      "(?<!(?<!(?:^|[ \\t;])#[^\\n]*),[ \\t]*(?:#[^\\n]*)?(?:\\n[ \\t]*(?:#[^\\n]*)?)*\\n[^\\n]*=[ \\t]*)",
      // Line start, a variable name, and `=` — a simple assignment.
      "(?<=^[ \\t]*",
      VARIABLE_NAME,
      "[ \\t]*=[ \\t]*)",
      /-/,
      NUMBER.match
    )
  };

  const QUOTE_STRING = {
    className: "string",
    variants: [
      {
        begin: /"/,
        end: /"/
      },
      {
        begin: /@"/,
        end: /^"@/
      }
    ],
    contains: [
      BACKTICK_ESCAPE,
      VAR
    ]
  };

  const APOS_STRING = {
    className: 'string',
    variants: [
      {
        begin: /'/,
        end: /'/
      },
      {
        begin: /@'/,
        end: /^'@/
      }
    ]
  };

  const PS_HELPTAGS = {
    className: "doctag",
    variants: [
      /* no paramater help tags */
      { begin: /\.(synopsis|description|example|inputs|outputs|notes|link|component|role|functionality)/ },
      /* one parameter help tags */
      { begin: /\.(parameter|forwardhelptargetname|forwardhelpcategory|remotehelprunspace|externalhelp)\s+\S+/ }
    ]
  };

  const PS_COMMENT = hljs.inherit(
    hljs.COMMENT(null, null),
    {
      variants: [
        /* single-line comment */
        {
          begin: /#/,
          end: /$/
        },
        /* multi-line comment */
        {
          begin: /<#/,
          end: /#>/
        }
      ],
      contains: [ PS_HELPTAGS ]
    }
  );

  const CMDLETS = {
    className: 'built_in',
    variants: [ { begin: '('.concat(VALID_VERBS, ')+(-)[\\w\\d]+') } ]
  };

  const PS_CLASS = {
    className: 'class',
    beginKeywords: 'class enum',
    end: /\s*[{]/,
    excludeEnd: true,
    contains: [ hljs.TITLE_MODE ]
  };

  const PS_FUNCTION = {
    className: 'function',
    begin: /function\s+/,
    end: /\s*\{|$/,
    excludeEnd: true,
    returnBegin: true,
    contains: [
      {
        begin: "function",
        className: "keyword"
      },
      {
        className: "title",
        begin: TITLE_NAME_RE,
      },
      {
        begin: /\(/,
        end: /\)/,
        className: "params",
        contains: [ VAR ]
      }
      // CMDLETS
    ]
  };

  // Using statment, plus type, plus assembly name.
  const PS_USING = {
    begin: /using\s/,
    end: /$/,
    returnBegin: true,
    contains: [
      QUOTE_STRING,
      APOS_STRING,
      {
        className: 'keyword',
        begin: /(using|assembly|command|module|namespace|type)/
      }
    ]
  };

  // Comperison operators & function named parameters.
  const PS_ARGUMENTS = { variants: [
    // PS literals are pretty verbose so it's a good idea to accent them a bit.
    {
      className: 'operator',
      begin: '('.concat(COMPARISON_OPERATORS, ')\\b')
    },
    {
      className: 'literal',
      begin: /(-){1,2}[\w\d-]+/,
    }
  ] };

  const STATIC_MEMBER = {
    className: 'selector-tag',
    begin: /::\w+\b/,
    end: /$/,
    returnBegin: true,
    contains: [
      {
        className: 'attribute',
        begin: /\w+/,
        endsParent: true
      }
    ]
  };

  const HASH_SIGNS = {
    className: 'selector-tag',
    begin: /@\B/,
  };

  const PS_NEW_OBJECT_TYPE = {
    className: 'built_in',
    begin: /New-Object\s+\w/,
    end: /$/,
    returnBegin: true,
    contains: [
      {
        begin: /New-Object\s+/,
      },
      {
        className: 'meta',
        begin: /([\w\.])+/,
        endsParent: true
      }
    ]
  };

  // Balanced [...] return type, up to 2 levels of generic/array nesting.
  // `+` is the .NET nested-type separator (Environment+SpecialFolder) and is
  // not a bracket, so it stays in the atom class.
  // e.g. [void], [int[]], [Dictionary[string, List[int]]], [System.Environment+SpecialFolder]
  const TYPE_ATOM = /[\w., \t+]/;
  const TYPE_INNER = hljs.regex.concat(/\[/, hljs.regex.anyNumberOfTimes(TYPE_ATOM), /\]/);
  const TYPE_NESTED = hljs.regex.concat(/\[/, hljs.regex.anyNumberOfTimes(hljs.regex.either(TYPE_ATOM, TYPE_INNER)), /\]/);
  const RETURN_TYPE = hljs.regex.concat(/\[/, hljs.regex.anyNumberOfTimes(hljs.regex.either(TYPE_ATOM, TYPE_NESTED)), /\]/);

  // It's a very general rule so I'll narrow it a bit with some strict boundaries
  // to avoid any possible false-positive collisions!
  const PS_METHODS = {
    scope: 'function',
    begin: hljs.regex.concat(RETURN_TYPE, /\s*\w+ ?\(/),
    end: /$/,
    returnBegin: true,
    contains: [
      {
        className: 'keyword',
        begin: '('.concat(
          KEYWORDS.keyword.toString().replace(/\s/g, '|'
          ), ')\\b'),
        endsParent: true,
      },
      hljs.inherit(hljs.TITLE_MODE, { endsParent: true })
    ]
  };

  const GENTLEMANS_SET = [
    // STATIC_MEMBER,
    PS_METHODS,
    PS_COMMENT,
    BACKTICK_ESCAPE,
    NEGATIVE_ASSIGNMENT_NUMBER,
    NUMBER,
    QUOTE_STRING,
    APOS_STRING,
    // PS_NEW_OBJECT_TYPE,
    CMDLETS,
    VAR,
    LITERAL,
    HASH_SIGNS
  ];

  const PS_TYPE = {
    begin: /\[/,
    end: /\]/,
    excludeBegin: true,
    excludeEnd: true,
    contains: [].concat(
      'self',
      GENTLEMANS_SET,
      {
        begin: "(" + TYPES.join("|") + ")",
        className: "built_in",
      },
      {
        className: 'type',
        begin: /[\.\w\d]+/,
      }
    )
  };

  PS_METHODS.contains.unshift(PS_TYPE);

  return {
    name: 'PowerShell',
    aliases: [
      "pwsh",
      "ps",
      "ps1"
    ],
    case_insensitive: true,
    keywords: KEYWORDS,
    contains: GENTLEMANS_SET.concat(
      PS_CLASS,
      PS_FUNCTION,
      PS_USING,
      PS_ARGUMENTS,
      PS_TYPE
    )
  };
}
