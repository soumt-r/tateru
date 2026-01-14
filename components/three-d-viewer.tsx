"use client"

import { useEffect, useRef } from "react"

interface ThreeDViewerProps {
  imageUrl: string
}

export function ThreeDViewer({ imageUrl }: ThreeDViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<any>(null)
  const sceneRef = useRef<any>(null)
  const cameraRef = useRef<any>(null)
  const controlsRef = useRef<any>(null)

  useEffect(() => {
    if (!containerRef.current) return

    let animationId: number

    const initScene = async () => {
      const THREE = await import("three")
      const { OrbitControls } = await import("three/addons/controls/OrbitControls.js")

      const container = containerRef.current
      if (!container) return

      // Scene setup
      const scene = new THREE.Scene()
      scene.background = new THREE.Color(0xf5f5f5)
      sceneRef.current = scene

      // Camera setup
      const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000)
      camera.position.set(0, 0, 15)
      cameraRef.current = camera

      // Renderer setup
      const renderer = new THREE.WebGLRenderer({ antialias: true })
      renderer.setSize(container.clientWidth, container.clientHeight)
      renderer.setPixelRatio(window.devicePixelRatio)
      container.appendChild(renderer.domElement)
      rendererRef.current = renderer

      // Controls
      const controls = new OrbitControls(camera, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.05
      controls.minDistance = 5
      controls.maxDistance = 30
      controlsRef.current = controls

      // Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 1.5)
      scene.add(ambientLight)

      const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2)
      directionalLight.position.set(5, 5, 5)
      scene.add(directionalLight)

      const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.8)
      directionalLight2.position.set(-5, 3, -5)
      scene.add(directionalLight2)

      // Load texture and create standee
      const textureLoader = new THREE.TextureLoader()
      const texture = await new Promise<THREE.Texture>((resolve) => {
        textureLoader.load(imageUrl, resolve)
      })

      texture.colorSpace = THREE.SRGBColorSpace

      const material = new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.1,
      })

      // Create image element to get dimensions
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => {
        const aspectRatio = img.width / img.height
        const height = 10
        const width = height * aspectRatio

        // Standee plane
        const geometry = new THREE.PlaneGeometry(width, height)
        const mesh = new THREE.Mesh(geometry, material)
        scene.add(mesh)

        // Base
        const baseGeometry = new THREE.BoxGeometry(width * 0.8, 0.2, 1)
        const baseMaterial = new THREE.MeshStandardMaterial({
          color: 0x333333,
          roughness: 0.7,
          metalness: 0.3,
        })
        const base = new THREE.Mesh(baseGeometry, baseMaterial)
        base.position.y = -height / 2 - 0.1
        scene.add(base)

        // Grid helper
        const gridHelper = new THREE.GridHelper(20, 20, 0xcccccc, 0xeeeeee)
        gridHelper.position.y = -height / 2 - 0.2
        scene.add(gridHelper)

        if (aspectRatio < 1) {
          // Portrait orientation - move camera back more
          camera.position.set(0, 0, 18)
        } else {
          // Landscape orientation
          camera.position.set(0, 0, 15)
        }
        camera.lookAt(0, 0, 0)
      }
      img.src = imageUrl

      // Animation loop
      const animate = () => {
        animationId = requestAnimationFrame(animate)
        controls.update()
        renderer.render(scene, camera)
      }
      animate()

      // Handle resize
      const handleResize = () => {
        if (!container) return
        camera.aspect = container.clientWidth / container.clientHeight
        camera.updateProjectionMatrix()
        renderer.setSize(container.clientWidth, container.clientHeight)
      }
      window.addEventListener("resize", handleResize)

      return () => {
        window.removeEventListener("resize", handleResize)
        cancelAnimationFrame(animationId)
        renderer.dispose()
        container.removeChild(renderer.domElement)
      }
    }

    initScene()

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId)
      }
      if (rendererRef.current && containerRef.current) {
        rendererRef.current.dispose()
        if (containerRef.current.contains(rendererRef.current.domElement)) {
          containerRef.current.removeChild(rendererRef.current.domElement)
        }
      }
    }
  }, [imageUrl])

  // Remove fixed height to use parent's flex-1 height
  return <div ref={containerRef} className="w-full h-full rounded-lg overflow-hidden bg-secondary/30" />
}
