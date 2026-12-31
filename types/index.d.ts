/* eslint-disable no-unused-vars */
/* eslint-disable no-use-before-define */
// For TS consumers who use Node and don't have dom in their tsconfig lib, import the necessary types here.
/// <reference lib="dom" />

declare module 'highlight.js/private' {
    import { CompiledMode, Mode, Language } from "highlight.js";

    type MatchType = "begin" | "end" | "illegal"
    // EXPERIMENTAL: one context object per parse, passed to callbacks
    // via the Match object (#4634).
    type EnhancedMatch = RegExpMatchArray & {rule: CompiledMode, type: MatchType, _priv_context?: Record<string, any>}
    type AnnotatedError = Error & {mode?: Mode | Language, languageName?: string, badRule?: Mode}

    // Compiled keywords: each keyword maps to its scope name. The legacy
    // `keyword|N` relevance weights are split off by compile_keywords; v12
    // has no relevance, so no numeric component remains.
    type KeywordDict = Record<string, string>
}

declare module 'highlight.js' {

    import { KeywordDict } from "highlight.js/private";

    export type HLJSApi = PublicApi & ModesAPI

    // perhaps make this an interface?
    type RegexEitherOptions = {
        capture?: boolean
    }

    export interface LoadLanguageOptions {
        grammarPath?: string
    }

    export interface RegisterAliasesOptions {
        languageName: string
        /** Full module URL for dynamic import (skips grammarPath). */
        url?: string
    }

    interface PublicApi {
        highlight(code: string, options: HighlightOptions): HighlightResult
        /** v12: may load grammar then paint; rejects on load failure. */
        highlightElement: (element: HTMLElement) => Promise<void>
        configure: (options: Partial<HLJSOptions>) => void
        /** v12: may load grammars then paint; rejects if any block fails. */
        highlightAll: (options?: HighlightAllOptions) => Promise<void>
        registerLanguage: (languageName: string, language: LanguageFn) => void
        unregisterLanguage: (languageName: string) => void
        listLanguages: () => string[]
        /**
         * Register aliases for getLanguage and the dynamic loader.
         */
        registerAliases: (aliasList: string | string[], options: RegisterAliasesOptions) => void
        getLanguage: (languageName: string) => Language | undefined
        /** Dynamically import and register a grammar (deduped). */
        loadLanguage: (nameOrAlias: string, options?: LoadLanguageOptions) => Promise<Language | undefined>
        loadLanguages: (namesOrAliases: string[], options?: LoadLanguageOptions) => Promise<Array<Language | undefined>>
        inherit: <T>(original: T, ...args: Record<string, any>[]) => T
        addPlugin: (plugin: HLJSPlugin) => void
        removePlugin: (plugin: HLJSPlugin) => void
        debugMode: () => void
        safeMode: () => void
        versionString: string
        regex: {
            concat: (...args: (RegExp | string)[]) => string,
            lookahead: (re: RegExp | string) => string,
            negativeLookahead: (re: RegExp | string) => string,
            either: (...args: (RegExp | string)[] | [...(RegExp | string)[], RegexEitherOptions]) => string,
            optional: (re: RegExp | string) => string,
            anyNumberOfTimes: (re: RegExp | string) => string
        }
    }

    interface ModesAPI {
        SHEBANG: (mode?: Partial<Mode> & {binary?: string | RegExp}) => Mode
        BACKSLASH_ESCAPE: Mode
        QUOTE_STRING_MODE: Mode
        APOS_STRING_MODE: Mode
        PHRASAL_WORDS_MODE: Mode
        COMMENT: (begin: string | RegExp, end: string | RegExp, modeOpts?: Mode | {}) => Mode
        C_LINE_COMMENT_MODE: Mode
        C_BLOCK_COMMENT_MODE: Mode
        HASH_COMMENT_MODE: Mode
        NUMBER_MODE: Mode
        C_NUMBER_MODE: Mode
        BINARY_NUMBER_MODE: Mode
        REGEXP_MODE: Mode
        TITLE_MODE: Mode
        UNDERSCORE_TITLE_MODE: Mode
        METHOD_GUARD: Mode
        END_SAME_AS_BEGIN: (mode: Mode) => Mode
        // built in regex
        IDENT_RE: string
        UNDERSCORE_IDENT_RE: string
        MATCH_NOTHING_RE: string
        NUMBER_RE: string
        C_NUMBER_RE: string
        BINARY_NUMBER_RE: string
        RE_STARTERS_RE: string
        
        // Namespace form of the mode constants above.
        // Old *_MODE constants remain available during transition period but new code should use hljs.modes.*
        modes: {
            readonly COMMENT: (begin: string | RegExp, end: string | RegExp, modeOpts?: Mode | {}) => Mode
            readonly NUMBER: Mode
            readonly SINGLE_QUOTED_STRING: Mode
            readonly DOUBLE_QUOTED_STRING: Mode
            readonly BACKSLASH_ESCAPE: Mode
            readonly C_LINE_COMMENT: Mode
            readonly C_BLOCK_COMMENT: Mode
            readonly HASH_COMMENT: Mode
            readonly TITLE: Mode
            readonly UNDERSCORE_TITLE: Mode
            readonly METHOD_GUARD: Mode
            readonly REGEXP: Mode
            readonly C_NUMBER: Mode
        }
    }

    export type LanguageFn = (hljs: HLJSApi) => Language
    export type CompilerExt = (mode: Mode, parent: Mode | Language | null) => void

    export interface HighlightResult {
        code?: string
        value : string
        language? : string
        illegal : boolean
        errorRaised? : Error
        // private
        _illegalBy? : illegalData
        _emitter : Emitter
        _top? : Language | CompiledMode | CompiledMode[]
    }

    export interface illegalData {
        message: string
        context: string
        index: number
        resultSoFar : string
        mode: CompiledMode
    }

    export type BeforeHighlightContext = {
        code: string,
        language: string,
        result?: HighlightResult
    }
    export type PluginEvent = keyof HLJSPlugin;
    export type HLJSPlugin = {
        'after:highlight'?: (result: HighlightResult) => void,
        'before:highlight'?: (context: BeforeHighlightContext) => void,
        'after:highlightElement'?: (data: { el: Element, result: HighlightResult, text: string}) => void,
        'before:highlightElement'?: (data: { el: Element, language: string}) => void,
    }

    interface EmitterConstructor {
        new (opts: any): Emitter
    }

    export interface HighlightAllOptions {
        root?: ParentNode
    }

    export interface HighlightOptions {
        language: string
    }

    export interface HLJSOptions {
        noHighlightRe: RegExp
        languageDetectRe: RegExp
        classPrefix: string
        cssSelector: string
        /**
         * Prefix for dynamic grammar modules (`prefix + id + ".js"`).
         * When null/omitted, defaults to `./languages/` beside the core module.
         */
        grammarPath?: string | null
        __emitter: EmitterConstructor
    }

    export interface CallbackResponse {
        data: Record<string, any>
        ignoreMatch: () => void
        isMatchIgnored: boolean
    }

    export type ModeCallback = (match: RegExpMatchArray, response: CallbackResponse) => void
    export type Language = LanguageDetail & Partial<Mode>
    export interface Mode extends ModeCallbacks, ModeDetails {}

    export interface LanguageDetail {
        name?: string
        unicodeRegex?: boolean
        rawDefinition?: () => Language
        aliases?: string[]
        contains: (Mode)[]
        case_insensitive?: boolean
        keywords?: string | string[] | Record<string, string | string[] | RegExp>
        isCompiled?: boolean,
        exports?: any,
        scopeAliases?: Record<string, string>
        compilerExtensions?: CompilerExt[]
    }

    // technically private, but exported for convenience as this has
    // been a pretty stable API and is quite useful
    export interface Emitter {
        startScope(name: string): void
        endScope(): void
        addText(text: string): void
        toHTML(): string
        finalize(): void
        __addSublanguage(emitter: Emitter, subLanguageName: string): void
    }

    export type HighlightedHTMLElement = HTMLElement & {result?: object, parentNode: HTMLElement}

    /* modes */

    interface ModeCallbacks {
        "on:end"?: Function,
        "on:begin"?: ModeCallback
    }

    export interface CompiledLanguage extends LanguageDetail, CompiledMode {
        isCompiled: true
        contains: CompiledMode[]
        keywords: Record<string, any>
    }

    export type CompiledScope = Record<number, string> & {_emit?: Record<number, boolean>, _multi?: boolean, _wrap?: string};

    export type CompiledMode = Omit<Mode, 'contains'> &
        {
            begin?: RegExp | string
            end?: RegExp | string
            scope?: string
            contains: CompiledMode[]
            keywords: KeywordDict
            data: Record<string, any>
            terminatorEnd: string
            keywordPatternRe: RegExp
            beginRe: RegExp
            endRe: RegExp
            illegalRe: RegExp
            matcher: any
            isCompiled: true
            starts?: CompiledMode
            parent?: CompiledMode
            beginScope?: CompiledScope
            endScope?: CompiledScope
        }

    interface ModeDetails {
        begin?: RegExp | string | (RegExp | string)[]
        match?: RegExp | string | (RegExp | string)[]
        end?: RegExp | string | (RegExp | string)[]
        // deprecated in favor of `scope`
        className?: string
        scope?: string | Record<number, string>
        beginScope?: string | Record<number, string>
        endScope?: string | Record<number, string>
        contains?: ("self" | Mode)[]
        endsParent?: boolean
        endsWithParent?: boolean
        endSameAsBegin?: boolean
        skip?: boolean
        excludeBegin?: boolean
        excludeEnd?: boolean
        returnBegin?: boolean
        returnEnd?: boolean
        __beforeBegin?: Function
        parent?: Mode
        starts?:Mode
        lexemes?: string | RegExp
        keywords?: string | string[] | Record<string, string | string[] | RegExp>
        beginKeywords?: string | string[]
        illegal?: string | RegExp | Array<string | RegExp>
        variants?: Mode[]
        cachedVariants?: Mode[]
        // parsed
        subLanguage?: string | string[]
        isCompiled?: boolean
        label?: string
    }

    /** Factory / constructable highlighter (v12 ESM core export). */
    export interface HighlightJSConstructor {
        new (): HLJSApi
        (): HLJSApi
    }

    export const HighlightJS: HighlightJSConstructor;

    /** Default ready-to-use instance (same as default export). */
    export const hljs: HLJSApi;

    const _default: HLJSApi;
    export default _default;
}

// v12 package layout: highlight.js/languages/<id>.js
declare module 'highlight.js/languages/*' {
    import { LanguageFn } from "highlight.js";
    const defineLanguage: LanguageFn;
    export default defineLanguage;
}

// Explicit .js suffix (Node16/NodeNext moduleResolution)
declare module 'highlight.js/languages/*.js' {
    import { LanguageFn } from "highlight.js";
    const defineLanguage: LanguageFn;
    export default defineLanguage;
}

// v12 eager-all entry: same shared core instance, every built-in grammar
// pre-registered synchronously at module evaluation.
declare module 'highlight.js/all' {
    import { HLJSApi } from "highlight.js";
    const hljs: HLJSApi;
    export default hljs;
    export { hljs };
}

// Explicit .js suffix (Node16/NodeNext moduleResolution), mirrors the
// languages/* pair above and the ./all.js runtime export.
declare module 'highlight.js/all.js' {
    import { HLJSApi } from "highlight.js";
    const hljs: HLJSApi;
    export default hljs;
    export { hljs };
}
