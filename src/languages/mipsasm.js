/*
Language: MIPS Assembly
Author: Nebuleon Fumika <nebuleon.fumika@gmail.com>
Description: MIPS Assembly (up to MIPS32R2)
Website: https://en.wikipedia.org/wiki/MIPS_architecture
Category: assembler
*/

const DIRECTIVES = [
  ".2byte",
  ".4byte",
  ".align",
  ".ascii",
  ".asciz",
  ".balign",
  ".byte",
  ".code",
  ".data",
  ".else",
  ".end",
  ".endif",
  ".endm",
  ".endr",
  ".equ",
  ".err",
  ".exitm",
  ".extern",
  ".global",
  ".hword",
  ".if",
  ".ifdef",
  ".ifndef",
  ".include",
  ".irp",
  ".long",
  ".ltorg",
  ".macro",
  ".rept",
  ".req",
  ".section",
  ".set",
  ".skip",
  ".space",
  ".text",
  ".word"
];

const INTEGER_REGISTERS = [
  "$0",
  "$1",
  "$2",
  "$3",
  "$4",
  "$5",
  "$6",
  "$7",
  "$8",
  "$9",
  "$10",
  "$11",
  "$12",
  "$13",
  "$14",
  "$15",
  "$16",
  "$17",
  "$18",
  "$19",
  "$20",
  "$21",
  "$22",
  "$23",
  "$24",
  "$25",
  "$26",
  "$27",
  "$28",
  "$29",
  "$30",
  "$31",
  "a0",
  "a1",
  "a2",
  "a3",
  "a4",
  "a5",
  "a6",
  "a7",
  "at",
  "fp",
  "gp",
  "k0",
  "k1",
  "ra",
  "s0",
  "s1",
  "s2",
  "s3",
  "s4",
  "s5",
  "s6",
  "s7",
  "s8",
  "sp",
  "t0",
  "t1",
  "t2",
  "t3",
  "t4",
  "t5",
  "t6",
  "t7",
  "t8",
  "t9",
  "v0",
  "v1",
  "zero",
];

const FLOATING_POINT_REGISTERS = [
  "$f0",
  "$f1",
  "$f2",
  "$f3",
  "$f4",
  "$f5",
  "$f6",
  "$f7",
  "$f8",
  "$f9",
  "$f10",
  "$f11",
  "$f12",
  "$f13",
  "$f14",
  "$f15",
  "$f16",
  "$f17",
  "$f18",
  "$f19",
  "$f20",
  "$f21",
  "$f22",
  "$f23",
  "$f24",
  "$f25",
  "$f26",
  "$f27",
  "$f28",
  "$f29",
  "$f30",
  "$f31",
];

const COPROCESSOR_0_REGISTERS = [
  "BadVAddr",
  "CacheErr",
  "Cause",
  "Compare",
  "Config",
  "Config1",
  "Config2",
  "Config3",
  "Context",
  "Count",
  "DEPC",
  "DESAVE",
  "DataHi",
  "DataLo",
  "Debug",
  "EBase",
  "ECC",
  "EPC",
  "EntryHi",
  "EntryLo0",
  "EntryLo1",
  "ErrorEPC",
  "HWREna",
  "IntCtl",
  "LLAddr",
  "PRId",
  "PageMask",
  "PerfCnt",
  "PerfCtl",
  "Random",
  "SR",
  "SRSCtl",
  "SRSMap",
  "TagHi",
  "TagLo",
  "WatchHi",
  "WatchLo",
  "Wired",
];

const CHARACTER_LITERAL = {
  scope: "string",
  begin: /'/,
  end: /[^\\]'/
};

const PIPE_QUOTED_TITLE = {
  scope: "title",
  begin: /\|/,
  end: /\|/
};

const NUMBER = {
  scope: "number",
  match: /0x[0-9a-f]+|\b-?\d+/
};

const LABEL = {
  scope: "symbol",
  // Named and numbered definitions, then backward and forward references.
  match: /^[ \t]*(?:[a-z_.$][a-z0-9_.$]+|[0-9]+):|[0-9]+[bf]/
};

export default function(hljs) {
  const { modes, regex } = hljs;

  const MNEMONIC = {
    scope: "keyword",
    match: regex.concat(
      /\b/,
      regex.either(
        // 32-bit integer instructions
        /addi?u?|andi?|b(al)?|beql?|bgez(al)?l?|bgtzl?|blezl?|bltz(al)?l?/,
        /bnel?|cl[oz]|divu?|ext|ins|j(al)?|jalr(\.hb)?|jr(\.hb)?|lbu?|lhu?/,
        /ll|lui|lw[lr]?|maddu?|mfhi|mflo|movn|movz|move|msubu?|mthi|mtlo|mul/,
        /multu?|nop|nor|ori?|rotrv?|sb|sc|se[bh]|sh|sllv?|slti?u?|srav?/,
        /srlv?|subu?|sw[lr]?|xori?|wsbh/,
        // Floating-point instructions
        /abs\.[sd]|add\.[sd]|alnv.ps|bc1[ft]l?/,
        /c\.(s?f|un|u?eq|[ou]lt|[ou]le|ngle?|seq|l[et]|ng[et])\.[sd]/,
        /(ceil|floor|round|trunc)\.[lw]\.[sd]|cfc1|cvt\.d\.[lsw]/,
        /cvt\.l\.[dsw]|cvt\.ps\.s|cvt\.s\.[dlw]|cvt\.s\.p[lu]|cvt\.w\.[dls]/,
        /div\.[ds]|ldx?c1|luxc1|lwx?c1|madd\.[sd]|mfc1|mov[fntz]?\.[ds]/,
        /msub\.[sd]|mth?c1|mul\.[ds]|neg\.[ds]|nmadd\.[ds]|nmsub\.[ds]/,
        /p[lu][lu]\.ps|recip\.fmt|r?sqrt\.[ds]|sdx?c1|sub\.[ds]|suxc1/,
        /swx?c1/,
        // System control instructions
        /break|cache|d?eret|[de]i|ehb|mfc0|mtc0|pause|prefx?|rdhwr/,
        /rdpgpr|sdbbp|ssnop|synci?|syscall|teqi?|tgei?u?|tlb(p|r|w[ir])/,
        /tlti?u?|tnei?|wait|wrpgpr/
      ),
      // Keep the terminating whitespace outside the span.
      /(?=\s|$)/
    )
  };

  // Preserve the legacy exclusion of bare comment markers.
  const LINE_COMMENT = modes.COMMENT(/[;#](?!\s*$)/, /$/);

  return {
    name: "MIPS Assembly",
    case_insensitive: true,
    aliases: ["mips"],
    keywords: {
      $pattern: regex.concat(/\.?/, hljs.IDENT_RE),
      meta: DIRECTIVES,
      built_in: [...INTEGER_REGISTERS, ...FLOATING_POINT_REGISTERS, ...COPROCESSOR_0_REGISTERS]
    },
    contains: [
      MNEMONIC,
      LINE_COMMENT,
      modes.C_BLOCK_COMMENT,
      modes.DOUBLE_QUOTED_STRING,
      CHARACTER_LITERAL,
      PIPE_QUOTED_TITLE,
      NUMBER,
      LABEL
    ]
  };
}
