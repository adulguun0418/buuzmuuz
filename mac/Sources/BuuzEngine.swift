// Swift port of re/buuz.js: the Buuz IME v1.0.4 transliteration engine.
//
// Flag bits per rule:
//   1  = output case follows input case, letter by letter
//   2  = allowed in a back-vowel ("masculine") word: a, o, u
//   4  = allowed in a front-vowel ("feminine") word: e, ө, ү
//   8  = switches the word to back-vowel from here on
//   16 = switches the word to front-vowel from here on
enum BuuzEngine {
    struct Rule {
        let out: String
        let flags: Int
    }

    private static let masc = 2
    private static let fem = 4

    private static let rules: [String: [Rule]] = {
        var map: [String: [Rule]] = [:]
        for (key, out, flags) in buuzTable {
            map[key, default: []].append(Rule(out: out, flags: flags))
        }
        return map
    }()

    private static let lengths: [Int] = Set(buuzTable.map { $0.0.count }).sorted(by: >)

    /// Keys that go into the word being composed; anything else finishes it.
    static func isComposingKey(_ c: Character) -> Bool {
        c.isASCII && (c.isLetter || c == "'" || c == "\"")
    }

    /// Whether key c continues the word typed so far. Like isComposingKey,
    /// except that "ts" is ц, so a hyphen joins the word only between t and s
    /// ("t-s" gives тс), and after "t-" any key but s finishes the word.
    static func continuesWord(_ raw: String, _ c: Character) -> Bool {
        if raw.last == "-" { return c == "s" || c == "S" }
        if c == "-" { return raw.last == "t" || raw.last == "T" }
        return isComposingKey(c)
    }

    private static func applyCase(_ src: [Character], _ out: String, _ flags: Int) -> String {
        if flags & 1 == 0 { return out } // ъ Ъ ь Ь are spelled out explicitly
        var res = Array(out.lowercased())
        var j = 0
        for c in src where c.isLetter { // quotes don't take a Cyrillic slot
            if j < res.count && c.isUppercase {
                res[j] = Character(String(res[j]).uppercased())
            }
            j += 1
        }
        return String(res)
    }

    /// Converts one word, as the IME sees it while composing.
    static func convertWord(_ word: String) -> String {
        let w = Array(word)
        var state = masc
        var out = ""
        var i = 0
        while i < w.count {
            var hit: (src: [Character], rule: Rule)?
            for len in lengths where i + len <= w.count {
                let src = Array(w[i..<(i + len)])
                if let rule = rules[String(src).uppercased()]?.first(where: { $0.flags & state == state }) {
                    hit = (src, rule)
                    break
                }
            }
            guard let h = hit else { // no rule: pass the character through
                out.append(w[i])
                i += 1
                continue
            }
            if h.rule.flags & 16 != 0 {
                state = fem
            } else if h.rule.flags & 8 != 0 {
                state = masc
            }
            out += applyCase(h.src, h.rule.out, h.rule.flags)
            i += h.src.count
        }
        return out
    }

    /// Converts running text: each run of composing keys is one word.
    static func convert(_ text: String) -> String {
        var out = ""
        var run = ""
        let chars = Array(text)
        for (i, c) in chars.enumerated() {
            let tsHyphen = c == "-" && i + 1 < chars.count && continuesWord(run, c)
                && continuesWord(run + "-", chars[i + 1])
            if isComposingKey(c) || tsHyphen {
                run.append(c)
            } else {
                if !run.isEmpty { out += convertWord(run); run = "" }
                out.append(c)
            }
        }
        if !run.isEmpty { out += convertWord(run) }
        return out
    }
}
