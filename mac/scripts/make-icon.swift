// Draws the menu-bar icon (a black "Б", used as a template image) at 1x and 2x
// into one TIFF.   swiftc make-icon.swift -o make-icon && ./make-icon icon.tiff
import Cocoa

func rep(pixels: Int) -> NSBitmapImageRep {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
                               bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: 16, height: 16)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let text = NSAttributedString(string: "Б", attributes: [
        .font: NSFont.systemFont(ofSize: 14, weight: .semibold),
        .foregroundColor: NSColor.black,
    ])
    let size = text.size()
    text.draw(at: NSPoint(x: (16 - size.width) / 2, y: (16 - size.height) / 2))
    NSGraphicsContext.restoreGraphicsState()
    return rep
}

let image = NSImage(size: NSSize(width: 16, height: 16))
image.addRepresentation(rep(pixels: 16))
image.addRepresentation(rep(pixels: 32))
let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon.tiff"
try! image.tiffRepresentation!.write(to: URL(fileURLWithPath: out))
