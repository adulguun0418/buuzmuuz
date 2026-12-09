// Checks the Swift engine against vectors produced by re/buuz.js.
//   Usage: engine-tests vectors.json
import Foundation

let path = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "vectors.json"
let data = try Data(contentsOf: URL(fileURLWithPath: path))
let vectors = try JSONSerialization.jsonObject(with: data) as! [[String]]

var failures = 0
for v in vectors {
    let got = BuuzEngine.convert(v[0])
    if got != v[1] {
        failures += 1
        if failures <= 20 { print("FAIL \(v[0].debugDescription): got \(got.debugDescription), want \(v[1].debugDescription)") }
    }
}
print("\(vectors.count - failures)/\(vectors.count) vectors match re/buuz.js")
exit(failures == 0 ? 0 : 1)
