import Cocoa
import InputMethodKit

/// One controller per text field. Like buuz.ime, Latin keys go into a raw
/// buffer and the whole word is converted again on every key, shown as
/// underlined "marked text"; any other key finishes the word.
@objc(BuuzInputController)
final class BuuzInputController: IMKInputController {
    private var raw = ""

    private enum KeyCode {
        static let delete: UInt16 = 51
        static let escape: UInt16 = 53
    }

    private static let notFound = NSRange(location: NSNotFound, length: NSNotFound)

    override func recognizedEvents(_ sender: Any!) -> Int {
        Int(NSEvent.EventTypeMask.keyDown.rawValue)
    }

    override func handle(_ event: NSEvent!, client sender: Any!) -> Bool {
        guard let event, event.type == .keyDown, let client = sender as? IMKTextInput else {
            return false
        }
        let mods = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if !mods.isDisjoint(with: [.command, .control, .option]) {
            commit(client)
            return false // shortcuts reach the app untouched
        }

        switch event.keyCode {
        case KeyCode.delete where !raw.isEmpty:
            raw.removeLast() // edits the typed Latin, not the Cyrillic
            showComposition(client)
            return true
        case KeyCode.escape where !raw.isEmpty:
            client.insertText(raw, replacementRange: Self.notFound) // keep the Latin
            raw = ""
            return true
        default:
            break
        }

        if let chars = event.characters, chars.count == 1, let c = chars.first {
            if !raw.isEmpty && BuuzEngine.continuesWord(raw, c) {
                raw.append(c)
                showComposition(client)
                return true
            }
            if BuuzEngine.isComposingKey(c) {
                commit(client) // e.g. after "t-", a letter other than s starts a new word
                raw = String(c)
                showComposition(client)
                return true
            }
        }

        commit(client)
        return false // space, Return, punctuation, arrows… are handled by the app
    }

    // The system calls these when focus moves, the window changes, or the user
    // switches input source.
    override func commitComposition(_ sender: Any!) {
        if let client = sender as? IMKTextInput { commit(client) }
    }

    override func deactivateServer(_ sender: Any!) {
        if let client = sender as? IMKTextInput { commit(client) }
        super.deactivateServer(sender)
    }

    private func showComposition(_ client: IMKTextInput) {
        let text = raw.isEmpty ? "" : BuuzEngine.convertWord(raw)
        let marked = NSAttributedString(string: text, attributes: [
            .underlineStyle: NSUnderlineStyle.single.rawValue,
        ])
        client.setMarkedText(marked,
                             selectionRange: NSRange(location: text.utf16.count, length: 0),
                             replacementRange: Self.notFound)
    }

    private func commit(_ client: IMKTextInput) {
        guard !raw.isEmpty else { return }
        client.insertText(BuuzEngine.convertWord(raw), replacementRange: Self.notFound)
        raw = ""
    }
}
