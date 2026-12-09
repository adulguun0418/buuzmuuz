// Draws the menu-bar icon at 1x and 2x into one TIFF: the web app's dumpling logo
// (web/public/favicon.svg) as a template image. The tile is black and the dumpling is cut
// out of it, so macOS tints it to suit light and dark menu bars.
//   swiftc make-icon.swift -o make-icon && ./make-icon icon.tiff
import Cocoa

func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }

// favicon.svg's shapes, in its 32x32 viewBox (y down).
let tile = CGPath(roundedRect: CGRect(x: 0, y: 0, width: 32, height: 32), cornerWidth: 9, cornerHeight: 9, transform: nil)

let body: CGPath = {
    let p = CGMutablePath()
    p.move(to: pt(4.5, 21.2))
    p.addCurve(to: pt(16, 9.6), control1: pt(4.5, 14.6), control2: pt(9.6, 9.6))
    p.addCurve(to: pt(27.5, 21.2), control1: pt(22.4, 9.6), control2: pt(27.5, 14.6))
    p.addCurve(to: pt(16, 25.6), control1: pt(27.5, 24.1), control2: pt(22.4, 25.6))
    p.addCurve(to: pt(4.5, 21.2), control1: pt(9.6, 25.6), control2: pt(4.5, 24.1))
    p.closeSubpath()
    return p
}()

let pleats: CGPath = {
    let p = CGMutablePath()
    for (from, c1, c2, to) in [
        (pt(14.6, 10.6), pt(11.8, 11.5), pt(9.6, 13.8), pt(8.4, 17.0)),
        (pt(15.4, 11.2), pt(14.1, 12.9), pt(13.3, 15.2), pt(13.0, 17.8)),
        (pt(16.6, 11.2), pt(17.9, 12.9), pt(18.7, 15.2), pt(19.0, 17.8)),
        (pt(17.4, 10.6), pt(20.2, 11.5), pt(22.4, 13.8), pt(23.6, 17.0)),
    ] {
        p.move(to: from)
        p.addCurve(to: to, control1: c1, control2: c2)
    }
    return p
}()

let knot = CGPath(ellipseIn: CGRect(x: 16 - 2.2, y: 9.4 - 2.2, width: 4.4, height: 4.4), transform: nil)

func rep(pixels: Int) -> NSBitmapImageRep {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
                               bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                               colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = NSSize(width: 16, height: 16)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let cg = NSGraphicsContext.current!.cgContext
    let black = NSColor.black.cgColor

    // The SVG's 32x32 y-down space onto the 16x16-point image.
    cg.translateBy(x: 0, y: 16)
    cg.scaleBy(x: 0.5, y: -0.5)
    cg.setFillColor(black)
    cg.setStrokeColor(black)
    cg.setLineCap(.round)

    cg.addPath(tile)
    cg.fillPath()

    cg.translateBy(x: 0, y: -1) // the SVG's <g transform="translate(0 -1)">
    cg.setBlendMode(.clear)
    cg.addPath(body)
    cg.fillPath()

    cg.setBlendMode(.normal)
    cg.setLineWidth(1.6)
    cg.addPath(pleats)
    cg.strokePath()

    cg.setBlendMode(.clear)
    cg.addPath(knot)
    cg.fillPath()
    cg.setBlendMode(.normal)
    cg.setLineWidth(1.2)
    cg.addPath(knot)
    cg.strokePath()

    NSGraphicsContext.restoreGraphicsState()
    return rep
}

let image = NSImage(size: NSSize(width: 16, height: 16))
image.addRepresentation(rep(pixels: 16))
image.addRepresentation(rep(pixels: 32))
let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon.tiff"
try! image.tiffRepresentation!.write(to: URL(fileURLWithPath: out))
