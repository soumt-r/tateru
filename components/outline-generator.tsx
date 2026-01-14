"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Upload, Download, RefreshCw, Box } from "lucide-react"
import { ThreeDViewer } from "./three-d-viewer"

export default function OutlineGenerator() {
  const [originalImage, setOriginalImage] = useState<string | null>(null)
  const [processedImage, setProcessedImage] = useState<string | null>(null)
  const [outlineWidth, setOutlineWidth] = useState(15)
  const [outlineColor, setOutlineColor] = useState("#ffffff")
  const [isProcessing, setIsProcessing] = useState(false)
  const [isExporting3D, setIsExporting3D] = useState(false)
  const [show3DPreview, setShow3DPreview] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const workerRef = useRef<Worker | null>(null)

  useEffect(() => {
    workerRef.current = new Worker(new URL("../workers/outline-worker.ts", import.meta.url))

    workerRef.current.onmessage = (e) => {
      if (e.data.type === "complete") {
        const canvas = canvasRef.current
        if (canvas) {
          const ctx = canvas.getContext("2d")
          if (ctx) {
            const imageData = new ImageData(new Uint8ClampedArray(e.data.imageData), e.data.width, e.data.height)
            ctx.putImageData(imageData, 0, 0)
            setProcessedImage(canvas.toDataURL("image/png"))
          }
        }
        setIsProcessing(false)
      }
    }

    return () => {
      workerRef.current?.terminate()
    }
  }, [])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setOriginalImage(event.target?.result as string)
        setProcessedImage(null)
      }
      reader.readAsDataURL(file)
    }
  }

  const processImage = async () => {
    if (!originalImage || !canvasRef.current || !workerRef.current) return

    setIsProcessing(true)

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return

    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

      const rgb = hexToRgb(outlineColor)

      workerRef.current?.postMessage(
        {
          imageData: imageData.data.buffer,
          width: canvas.width,
          height: canvas.height,
          outlineWidth,
          outlineColor: rgb,
        },
        [imageData.data.buffer],
      )
    }

    img.src = originalImage
  }

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result
      ? {
          r: Number.parseInt(result[1], 16),
          g: Number.parseInt(result[2], 16),
          b: Number.parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 }
  }

  const downloadImage = () => {
    if (!processedImage) return

    const link = document.createElement("a")
    link.download = "acrylic-standee-outline.png"
    link.href = processedImage
    link.click()
  }

  const reset = () => {
    setOriginalImage(null)
    setProcessedImage(null)
    setShow3DPreview(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const exportGLB = async () => {
    if (!processedImage) return

    setIsExporting3D(true)

    try {
      const THREE = await import("three")
      const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js")

      const scene = new THREE.Scene()

      const textureLoader = new THREE.TextureLoader()
      const texture = await new Promise<THREE.Texture>((resolve) => {
        textureLoader.load(processedImage, resolve)
      })

      texture.colorSpace = THREE.SRGBColorSpace

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
      })

      const canvas = canvasRef.current
      if (!canvas) return

      const aspectRatio = canvas.width / canvas.height
      const height = 10
      const width = height * aspectRatio

      const geometry = new THREE.PlaneGeometry(width, height)
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = "Standee"

      scene.add(mesh)

      const baseGeometry = new THREE.BoxGeometry(width * 0.8, 0.2, 1)
      const baseMaterial = new THREE.MeshBasicMaterial({ color: 0x333333 })
      const base = new THREE.Mesh(baseGeometry, baseMaterial)
      base.position.y = -height / 2 - 0.1
      base.name = "Base"

      scene.add(base)

      const exporter = new GLTFExporter()

      exporter.parse(
        scene,
        (gltf) => {
          const blob = new Blob([gltf as ArrayBuffer], { type: "application/octet-stream" })
          const link = document.createElement("a")
          link.download = "acrylic-standee.glb"
          link.href = URL.createObjectURL(blob)
          link.click()
          URL.revokeObjectURL(link.href)
          setIsExporting3D(false)
        },
        (error) => {
          console.error("Error exporting 3D:", error)
          alert("3D 내보내기 중 오류가 발생했습니다.")
          setIsExporting3D(false)
        },
        { binary: true },
      )
    } catch (error) {
      console.error("Error exporting 3D:", error)
      alert("3D 내보내기 중 오류가 발생했습니다.")
      setIsExporting3D(false)
    }
  }

  useEffect(() => {
    if (originalImage && !isProcessing) {
      processImage()
    }
  }, [originalImage, outlineWidth, outlineColor])

  return (
    <div className="w-full">
      <canvas ref={canvasRef} className="hidden" />

      {!originalImage ? (
        <div className="flex flex-col items-center justify-center py-32 lg:py-40">
          <div className="w-40 h-40 lg:w-56 lg:h-56 rounded-full border border-white/20 flex items-center justify-center mb-12">
            <Upload className="w-20 h-20 lg:w-28 lg:h-28 text-white/60" strokeWidth={1} />
          </div>
          <div className="text-center mb-12">
            <h3 className="text-3xl lg:text-5xl font-extralight mb-6 text-white">Upload Your Image</h3>
            <p className="text-xl lg:text-2xl text-white/50 font-extralight">PNG format with transparent background</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
          />
          <Button
            size="lg"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-full px-16 py-8 text-xl border border-white/20 bg-transparent hover:bg-white/5 text-white font-extralight"
          >
            Choose File
          </Button>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 h-[calc(100vh-8rem)]">
          {/* Left Sidebar - Controls */}
          <div className="lg:w-80 xl:w-96 flex-shrink-0 space-y-10 overflow-y-auto flex flex-col">
            <div className="space-y-8">
              <div className="space-y-4">
                <Label htmlFor="outline-width" className="text-xl lg:text-2xl font-extralight text-white">
                  Outline Width: {outlineWidth}px
                </Label>
                <Slider
                  id="outline-width"
                  min={1}
                  max={40}
                  step={1}
                  value={[outlineWidth]}
                  onValueChange={(value) => setOutlineWidth(value[0])}
                  disabled={isProcessing}
                  className="py-4"
                />
              </div>

              <div className="space-y-4">
                <Label htmlFor="outline-color" className="text-xl lg:text-2xl font-extralight text-white">
                  Outline Color
                </Label>
                <div className="flex gap-4 items-center">
                  <input
                    id="outline-color"
                    type="color"
                    value={outlineColor}
                    onChange={(e) => setOutlineColor(e.target.value)}
                    disabled={isProcessing}
                    className="w-20 h-20 rounded-2xl border border-white/20 cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-xl lg:text-2xl text-white/50 font-extralight font-mono">{outlineColor}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <Button
                onClick={reset}
                variant="outline"
                className="w-full rounded-full py-7 text-lg border border-white/20 bg-transparent hover:bg-white/5 text-white font-extralight"
                disabled={isProcessing}
              >
                <RefreshCw className="w-5 h-5 mr-3" strokeWidth={1.5} />
                New Image
              </Button>
              {processedImage && (
                <>
                  <Button
                    onClick={downloadImage}
                    className="w-full rounded-full py-7 text-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 text-white font-extralight"
                    disabled={isProcessing || isExporting3D}
                  >
                    <Download className="w-5 h-5 mr-3" strokeWidth={1.5} />
                    Download PNG
                  </Button>
                  <Button
                    onClick={exportGLB}
                    className="w-full rounded-full py-7 text-lg border border-accent/20 bg-accent/5 hover:bg-accent/10 text-white font-extralight"
                    disabled={isProcessing || isExporting3D}
                  >
                    <Box className="w-5 h-5 mr-3" strokeWidth={1.5} />
                    {isExporting3D ? "Exporting..." : "Export GLB"}
                  </Button>
                </>
              )}
            </div>

            <div className="mt-auto pt-12 pb-4">
              <div className="text-center space-y-2">
                <div className="text-white/20 text-sm font-extralight">✦</div>
                <p className="text-white/30 text-base font-extralight tracking-wide">
                  by <span className="text-white/50">Rera*C</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col lg:flex-row gap-8 lg:gap-10 overflow-hidden">
            {/* Original Image */}
            <div className="flex flex-col flex-1 min-w-0">
              <h3 className="text-2xl lg:text-3xl font-extralight mb-6 text-white/80">Original</h3>
              <div className="relative flex-1 bg-white/5 rounded-2xl overflow-hidden flex items-center justify-center border border-white/10">
                <img
                  src={originalImage || "/placeholder.svg"}
                  alt="Original"
                  className="max-w-full max-h-full object-contain p-4"
                />
              </div>
            </div>

            {/* Outline Image */}
            <div className="flex flex-col flex-1 min-w-0">
              <h3 className="text-2xl lg:text-3xl font-extralight mb-6 text-white/80">
                With Outline
                {isProcessing && (
                  <span className="text-lg text-white/40 ml-3 animate-pulse font-extralight">Processing...</span>
                )}
              </h3>
              <div className="relative flex-1 bg-white/5 rounded-2xl overflow-hidden flex items-center justify-center border border-white/10">
                {processedImage ? (
                  <img
                    src={processedImage || "/placeholder.svg"}
                    alt="Processed"
                    className="max-w-full max-h-full object-contain p-4"
                  />
                ) : (
                  <div className="text-white/40 animate-pulse font-extralight text-xl">Processing...</div>
                )}
              </div>
            </div>

            {/* 3D Preview */}
            {processedImage && (
              <div className="flex flex-col flex-1 min-w-0">
                <h3 className="text-2xl lg:text-3xl font-extralight mb-6 text-white/80">3D Preview</h3>
                <div className="border border-white/10 rounded-2xl overflow-hidden bg-white/5 flex-1">
                  <ThreeDViewer imageUrl={processedImage} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
