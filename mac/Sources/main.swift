import Carbon
import Cocoa
import InputMethodKit

let bundleID = Bundle.main.bundleIdentifier ?? "io.github.adulguun0418.inputmethod.Buuz"

func installedSources() -> [TISInputSource] {
    let filter = [kTISPropertyBundleID as String: bundleID] as CFDictionary
    return (TISCreateInputSourceList(filter, true)?.takeRetainedValue() as? [TISInputSource]) ?? []
}

func property<T>(_ source: TISInputSource, _ key: CFString) -> T? {
    guard let ptr = TISGetInputSourceProperty(source, key) else { return nil }
    return Unmanaged<AnyObject>.fromOpaque(ptr).takeUnretainedValue() as? T
}

func printStatus() {
    let sources = installedSources()
    print("\(sources.count) input source(s) for \(bundleID)")
    for s in sources {
        let id: String = property(s, kTISPropertyInputSourceID) ?? "?"
        let enabled: Bool = property(s, kTISPropertyInputSourceIsEnabled) ?? false
        print("  \(id) enabled=\(enabled)")
    }
}

let args = CommandLine.arguments

if args.contains("--register") {
    // Tells the system about Buuzmuuz.app and adds it to the enabled input sources.
    let status = TISRegisterInputSource(Bundle.main.bundleURL as CFURL)
    print("TISRegisterInputSource: \(status == noErr ? "ok" : "error \(status)")")
    for s in installedSources() {
        let r = TISEnableInputSource(s)
        print("TISEnableInputSource: \(r == noErr ? "ok" : "error \(r)")")
    }
    printStatus()
    exit(0)
}

if args.contains("--status") {
    printStatus()
    exit(0)
}

if args.contains("--selftest") {
    for s in ["Sain baina uu", "Ulaanbaatar", "khoyor", "qndqr", "Shine jil", "ob\"yekt"] {
        print("\(s) -> \(BuuzEngine.convert(s))")
    }
    exit(0)
}

// Normal start, launched by the system when Buuzmuuz is the active input source.
let connection = Bundle.main.infoDictionary?["InputMethodConnectionName"] as? String ?? "Buuz_Connection"
guard let server = IMKServer(name: connection, bundleIdentifier: bundleID) else {
    fatalError("Could not start IMKServer \(connection)")
}
_ = server
NSApplication.shared.run()
