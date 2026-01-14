self.onmessage = (e) => {
  const { imageData, width, height, outlineWidth, outlineColor } = e.data

  const data = new Uint8ClampedArray(imageData)
  const output = new Uint8ClampedArray(data.length)

  // Copy original image
  output.set(data)

  // Two-pass algorithm for much better performance
  // Pass 1: Find edge pixels (pixels with alpha > 0 that border transparent pixels)
  const edges: number[] = []

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      const alpha = data[idx + 3]

      if (alpha > 0) {
        // Check immediate neighbors only (much faster)
        let hasTransparentNeighbor = false

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue

            const nx = x + dx
            const ny = y + dy

            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nidx = (ny * width + nx) * 4
              if (data[nidx + 3] === 0) {
                hasTransparentNeighbor = true
                break
              }
            }
          }
          if (hasTransparentNeighbor) break
        }

        if (hasTransparentNeighbor) {
          edges.push(x, y)
        }
      }
    }
  }

  // Pass 2: Dilate edges to create outline
  const { r, g, b } = outlineColor

  for (let i = 0; i < edges.length; i += 2) {
    const ex = edges[i]
    const ey = edges[i + 1]

    // Draw outline around this edge pixel
    for (let dy = -outlineWidth; dy <= outlineWidth; dy++) {
      for (let dx = -outlineWidth; dx <= outlineWidth; dx++) {
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist > outlineWidth) continue

        const nx = ex + dx
        const ny = ey + dy

        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nidx = (ny * width + nx) * 4

          // Only draw outline on transparent pixels
          if (data[nidx + 3] === 0) {
            output[nidx] = r
            output[nidx + 1] = g
            output[nidx + 2] = b
            output[nidx + 3] = 255
          }
        }
      }
    }
  }

  self.postMessage(
    {
      type: "complete",
      imageData: output.buffer,
      width,
      height,
    },
    [output.buffer],
  )
}
