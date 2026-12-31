import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

let highlighter: ReturnType<typeof createHighlighterCore> | undefined;

/** A fixed list of languages keeps memory down on the Pis. */
export function getHighlighter() {
  return (highlighter ??= createHighlighterCore({
    engine: createJavaScriptRegexEngine({ forgiving: true }),
    themes: [
      import("@shikijs/themes/github-light"),
      import("@shikijs/themes/github-dark"),
    ],
    langs: [
      import("@shikijs/langs/css"),
      import("@shikijs/langs/diff"),
      import("@shikijs/langs/docker"),
      import("@shikijs/langs/go"),
      import("@shikijs/langs/groovy"),
      import("@shikijs/langs/hcl"),
      import("@shikijs/langs/html"),
      import("@shikijs/langs/ini"),
      import("@shikijs/langs/javascript"),
      import("@shikijs/langs/json"),
      import("@shikijs/langs/make"),
      import("@shikijs/langs/markdown"),
      import("@shikijs/langs/nginx"),
      import("@shikijs/langs/python"),
      import("@shikijs/langs/ruby"),
      import("@shikijs/langs/rust"),
      import("@shikijs/langs/shellscript"),
      import("@shikijs/langs/shellsession"),
      import("@shikijs/langs/sql"),
      import("@shikijs/langs/terraform"),
      import("@shikijs/langs/toml"),
      import("@shikijs/langs/tsx"),
      import("@shikijs/langs/typescript"),
      import("@shikijs/langs/yaml"),
    ],
  }));
}
