import AppKit
import CoreImage
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count == 3 else {
    fputs("Usage: lift-subject <input-image> <output-png>\n", stderr)
    exit(2)
}

let inputURL = URL(fileURLWithPath: args[1])
let outputURL = URL(fileURLWithPath: args[2])

guard let inputImage = CIImage(
    contentsOf: inputURL,
    options: [.applyOrientationProperty: true]
) else {
    fputs("Error: could not read input image at \(inputURL.path)\n", stderr)
    exit(1)
}

let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: inputImage, options: [:])

do {
    try handler.perform([request])
} catch {
    fputs("Error: Vision request failed: \(error.localizedDescription)\n", stderr)
    exit(1)
}

guard let observation = request.results?.first, !observation.allInstances.isEmpty else {
    fputs("Error: no foreground subject detected\n", stderr)
    exit(1)
}

let pixelBuffer: CVPixelBuffer
do {
    pixelBuffer = try observation.generateMaskedImage(
        ofInstances: observation.allInstances,
        from: handler,
        croppedToInstancesExtent: true
    )
} catch {
    fputs("Error: could not generate masked image: \(error.localizedDescription)\n", stderr)
    exit(1)
}

let maskedCI = CIImage(cvPixelBuffer: pixelBuffer)
let context = CIContext(options: nil)
guard let cgImage = context.createCGImage(maskedCI, from: maskedCI.extent) else {
    fputs("Error: could not render CGImage\n", stderr)
    exit(1)
}

let bitmap = NSBitmapImageRep(cgImage: cgImage)
guard let pngData = bitmap.representation(using: .png, properties: [:]) else {
    fputs("Error: could not encode PNG\n", stderr)
    exit(1)
}

do {
    try pngData.write(to: outputURL)
} catch {
    fputs("Error: could not write output PNG: \(error.localizedDescription)\n", stderr)
    exit(1)
}

print("Wrote \(cgImage.width)x\(cgImage.height) PNG to \(outputURL.path)")
