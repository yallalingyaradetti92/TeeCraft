import React, { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { fabric } from 'fabric'
import { api, PRINT_CHARGE } from '../api'
import { useCart } from '../App'
import ShirtMockup from '../components/ShirtMockup'

// Printable zones, positioned in the 420x480 mockup coordinate space (1px = 1 SVG unit).
// Each zone belongs to a shirt side (front/back).
const ZONES = [
  // front
  { id: 'f-main', side: 'front', label: 'Front', left: 115, top: 150, width: 190, height: 225 },
  { id: 'f-collar', side: 'front', label: 'Below collar', left: 165, top: 100, width: 90, height: 42 },
  { id: 'f-sleeveL', side: 'front', label: 'Left sleeve', left: 38, top: 128, width: 56, height: 64 },
  { id: 'f-sleeveR', side: 'front', label: 'Right sleeve', left: 326, top: 128, width: 56, height: 64 },
  // back
  { id: 'b-main', side: 'back', label: 'Back', left: 115, top: 128, width: 190, height: 250 },
  { id: 'b-nape', side: 'back', label: 'Upper back', left: 150, top: 92, width: 120, height: 40 },
  { id: 'b-sleeveL', side: 'back', label: 'Left sleeve', left: 38, top: 128, width: 56, height: 64 },
  { id: 'b-sleeveR', side: 'back', label: 'Right sleeve', left: 326, top: 128, width: 56, height: 64 },
]

const SIDES = ['front', 'back']
const zonesForSide = (side) => ZONES.filter((z) => z.side === side)

// Web-safe fonts + Google Fonts loaded in index.html
const FONTS = [
  'Arial',
  'Georgia',
  'Impact',
  'Courier New',
  'Comic Sans MS',
  'Anton',
  'Bebas Neue',
  'Oswald',
  'Lobster',
  'Pacifico',
  'Permanent Marker',
]

// Smaller zones get proportionally smaller default artwork so it fits.
const zoneScale = (canvas) => Math.min(1, Math.max(0.35, canvas.getHeight() / 150))

export default function Editor() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const cart = useCart()

  const stageRef = useRef(null)
  const canvasElsRef = useRef({})   // zoneId -> <canvas> element
  const canvasesRef = useRef({})    // zoneId -> fabric.Canvas
  const historyRef = useRef({})     // zoneId -> { stack, index, restoring }
  const fileInputRef = useRef(null)

  const [product, setProduct] = useState(null)
  const [color, setColor] = useState('#ffffff')
  const [size, setSize] = useState('')
  const [activeSide, setActiveSide] = useState('front')
  const [activeZone, setActiveZone] = useState('f-main')
  const [font, setFont] = useState(FONTS[0])
  const [textColor, setTextColor] = useState('#1a1a1a')
  const [fontSize, setFontSize] = useState(28)
  const [styles, setStyles] = useState({ bold: false, italic: false, underline: false, linethrough: false })
  const [drawing, setDrawing] = useState(false)
  const [brushWidth, setBrushWidth] = useState(3)
  const [brushColor, setBrushColor] = useState('#1a1a1a')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const activeCanvas = () => canvasesRef.current[activeZone]

  useEffect(() => {
    api.getProduct(productId).then((p) => {
      setProduct(p)
      setColor(p.colors[0])
      setSize(p.sizes[0])
    }).catch((e) => setMessage(e.message))
  }, [productId])

  // The zone <canvas> elements only exist once the product has loaded (early
  // return below), so fabric must initialize after that render, not on mount.
  const ready = !!product
  useEffect(() => {
    if (!ready) return

    ZONES.forEach((z) => {
      const canvas = new fabric.Canvas(canvasElsRef.current[z.id], {
        width: z.width,
        height: z.height,
        backgroundColor: 'transparent',
        preserveObjectStacking: true,
      })
      canvasesRef.current[z.id] = canvas

      // keep the toolbar in sync with whichever object gets selected
      const sync = () => {
        const objs = canvas.getActiveObjects()
        const o = objs.find((x) => x.type === 'i-text')
        if (o) {
          setFont(o.fontFamily)
          setTextColor(o.fill)
          setFontSize(o.fontSize)
          setStyles({
            bold: o.fontWeight === 'bold',
            italic: o.fontStyle === 'italic',
            underline: !!o.underline,
            linethrough: !!o.linethrough,
          })
          return
        }
        const shape = objs.find((x) => x.type !== 'image')
        if (shape) setTextColor(shape.fill && shape.fill !== 'transparent' ? shape.fill : shape.stroke)
      }
      canvas.on('selection:created', sync)
      canvas.on('selection:updated', sync)

      // ----- per-zone undo/redo history -----
      const h = { stack: [JSON.stringify(canvas.toJSON())], index: 0, restoring: false }
      historyRef.current[z.id] = h
      const record = () => {
        if (h.restoring) return
        const s = JSON.stringify(canvas.toJSON())
        if (s === h.stack[h.index]) return
        h.stack = h.stack.slice(0, h.index + 1)
        h.stack.push(s)
        if (h.stack.length > 50) h.stack.shift()
        h.index = h.stack.length - 1
      }
      canvas.on('object:added', record)
      canvas.on('object:removed', record)
      canvas.on('object:modified', record)
      canvas.on('text:editing:exited', record)
    })

    if (import.meta.env.DEV) window.__editorCanvases = canvasesRef.current

    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const canvas = activeCanvasRef.current()
      const active = canvas && canvas.getActiveObject()
      if (active && active.isEditing) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undoRef.current()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        redoRef.current()
      }
    }
    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('keydown', onKey)
      Object.values(canvasesRef.current).forEach((c) => c.dispose())
      canvasesRef.current = {}
      historyRef.current = {}
    }
  }, [ready])

  // Only the active zone is interactive; others are shown but click-through
  // selects them instead of editing.
  useEffect(() => {
    if (!ready) return
    ZONES.forEach((z) => {
      const c = canvasesRef.current[z.id]
      if (!c) return
      const on = z.id === activeZone
      c.selection = on
      c.skipTargetFind = !on
      c.isDrawingMode = false
      if (c.wrapperEl) c.wrapperEl.style.pointerEvents = on ? 'auto' : 'none'
      if (!on) c.discardActiveObject()
      c.requestRenderAll()
    })
    setDrawing(false)
  }, [activeZone, activeSide, ready])

  const switchSide = (side) => {
    if (side === activeSide) return
    setDrawingMode(false)
    setActiveSide(side)
    setActiveZone(`${side === 'front' ? 'f' : 'b'}-main`)
  }

  const restoreHistory = (delta) => {
    const canvas = activeCanvas()
    const h = historyRef.current[activeZone]
    if (!canvas || !h) return
    const target = h.index + delta
    if (target < 0 || target >= h.stack.length) return
    h.index = target
    h.restoring = true
    canvas.discardActiveObject()
    canvas.loadFromJSON(h.stack[target], () => {
      canvas.renderAll()
      h.restoring = false
    })
  }
  const undo = () => restoreHistory(-1)
  const redo = () => restoreHistory(1)
  // The keydown listener is registered once; route through refs to reach the
  // handlers that close over the current active zone.
  const activeCanvasRef = useRef(activeCanvas)
  const undoRef = useRef(undo)
  const redoRef = useRef(redo)
  activeCanvasRef.current = activeCanvas
  undoRef.current = undo
  redoRef.current = redo

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setDrawingMode(false)
    setBusy(true)
    setMessage('')
    try {
      const { url } = await api.uploadImage(file)
      const canvas = activeCanvas()
      const w = canvas.getWidth()
      const h = canvas.getHeight()
      fabric.Image.fromURL(url, (img) => {
        const scale = Math.min(w / img.width, h / img.height, 1) * 0.8
        img.set({ scaleX: scale, scaleY: scale, left: w / 2, top: h / 2, originX: 'center', originY: 'center' })
        canvas.add(img)
        canvas.setActiveObject(img)
        canvas.renderAll()
      }, { crossOrigin: 'anonymous' })
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  // Google Fonts must be loaded before fabric draws them, or the canvas falls back to a default
  const withFontLoaded = async (family, fn) => {
    try {
      await document.fonts.load(`16px "${family}"`)
    } catch { /* web-safe fonts resolve instantly; ignore load failures */ }
    fn()
  }

  const setDrawingMode = (on) => {
    const canvas = activeCanvas()
    if (!canvas) return
    setDrawing(on)
    canvas.isDrawingMode = on
    if (on) {
      if (!canvas.freeDrawingBrush) canvas.freeDrawingBrush = new fabric.PencilBrush(canvas)
      canvas.freeDrawingBrush.color = brushColor
      canvas.freeDrawingBrush.width = brushWidth
    }
  }

  const changeBrushWidth = (value) => {
    const clamped = Math.min(20, Math.max(1, value))
    setBrushWidth(clamped)
    const brush = activeCanvas().freeDrawingBrush
    if (brush) brush.width = clamped
  }

  const changeBrushColor = (value) => {
    setBrushColor(value)
    const brush = activeCanvas().freeDrawingBrush
    if (brush) brush.color = value
  }

  const addText = () => {
    setDrawingMode(false)
    const canvas = activeCanvas()
    const s = zoneScale(canvas)
    withFontLoaded(font, () => {
      const text = new fabric.IText('Your text', {
        left: canvas.getWidth() / 2, top: canvas.getHeight() / 2, originX: 'center', originY: 'center',
        fontFamily: font, fontSize: Math.max(9, Math.round(fontSize * s)),
        fill: textColor,
        fontWeight: styles.bold ? 'bold' : 'normal',
        fontStyle: styles.italic ? 'italic' : 'normal',
        underline: styles.underline,
        linethrough: styles.linethrough,
      })
      canvas.add(text)
      canvas.setActiveObject(text)
      canvas.renderAll()
    })
  }

  // apply a change to every text object in the current selection
  const applyToTexts = (fn) => {
    const canvas = activeCanvas()
    canvas.getActiveObjects().filter((o) => o.type === 'i-text').forEach(fn)
    canvas.requestRenderAll()
  }

  // build outline of a 5-point star centered on the origin
  const starPoints = (outer, inner) => {
    const pts = []
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner
      const a = (Math.PI / 5) * i - Math.PI / 2
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r })
    }
    return pts
  }

  const HEART_PATH = 'M 50 30 A 20 20 0 0 1 90 30 A 20 20 0 0 1 130 30 Q 130 60 90 90 Q 50 60 50 30 z'

  const addShape = (kind) => {
    setDrawingMode(false)
    const canvas = activeCanvas()
    const s = zoneScale(canvas)
    const sw = Math.max(1, Math.round(3 * s))
    const center = { left: canvas.getWidth() / 2, top: canvas.getHeight() / 2, originX: 'center', originY: 'center' }
    const outlined = { ...center, fill: 'transparent', stroke: textColor, strokeWidth: sw }
    let obj
    switch (kind) {
      case 'line':
        obj = new fabric.Line([0, 0, 80 * s, 0], { ...center, stroke: textColor, strokeWidth: sw })
        break
      case 'circle':
        obj = new fabric.Circle({ ...center, fill: textColor, radius: 32 * s })
        break
      case 'circle-outline':
        obj = new fabric.Circle({ ...outlined, radius: 32 * s })
        break
      case 'box':
        obj = new fabric.Rect({ ...center, fill: textColor, width: 64 * s, height: 64 * s })
        break
      case 'box-outline':
        obj = new fabric.Rect({ ...outlined, width: 64 * s, height: 64 * s })
        break
      case 'triangle':
        obj = new fabric.Triangle({ ...center, fill: textColor, width: 64 * s, height: 56 * s })
        break
      case 'star':
        obj = new fabric.Polygon(starPoints(34 * s, 14 * s), { ...center, fill: textColor })
        break
      case 'heart':
        obj = new fabric.Path(HEART_PATH, { ...center, fill: textColor, scaleX: s, scaleY: s })
        break
      default:
        return
    }
    canvas.add(obj)
    canvas.setActiveObject(obj)
    canvas.renderAll()
  }

  const changeFont = (family) => {
    setFont(family)
    withFontLoaded(family, () => applyToTexts((o) => o.set('fontFamily', family)))
  }

  const toggleStyle = (key) => {
    const next = { ...styles, [key]: !styles[key] }
    setStyles(next)
    applyToTexts((o) => {
      if (key === 'bold') o.set('fontWeight', next.bold ? 'bold' : 'normal')
      else if (key === 'italic') o.set('fontStyle', next.italic ? 'italic' : 'normal')
      else o.set(key, next[key])
    })
  }

  const changeTextColor = (value) => {
    setTextColor(value)
    // recolor selected text and shapes (stroke for lines/outlined shapes, fill otherwise)
    const canvas = activeCanvas()
    canvas.getActiveObjects().filter((o) => o.type !== 'image').forEach((o) => {
      if (o.stroke && (!o.fill || o.fill === 'transparent')) o.set('stroke', value)
      else o.set('fill', value)
    })
    canvas.requestRenderAll()
  }

  const changeFontSize = (value) => {
    const clamped = Math.min(72, Math.max(10, value))
    setFontSize(clamped)
    applyToTexts((o) => o.set('fontSize', clamped))
  }

  const deleteSelected = () => {
    const canvas = activeCanvas()
    canvas.getActiveObjects().forEach((o) => canvas.remove(o))
    canvas.discardActiveObject()
    canvas.renderAll()
  }

  const zoneHasContent = (id) => {
    const c = canvasesRef.current[id]
    return !!c && c.getObjects().length > 0
  }
  const sideHasContent = (side) => zonesForSide(side).some((z) => zoneHasContent(z.id))

  // Composite each shirt side that has artwork into one side-by-side preview PNG.
  const buildPreview = async () => {
    const M = 2
    const PW = 420
    const PH = 480
    const sides = SIDES.filter(sideHasContent)
    const out = document.createElement('canvas')
    out.width = PW * sides.length * M
    out.height = PH * M
    const ctx = out.getContext('2d')

    const loadImg = (src) => new Promise((res, rej) => {
      const im = new Image()
      im.onload = () => res(im)
      im.onerror = rej
      im.src = src
    })

    for (let i = 0; i < sides.length; i++) {
      const side = sides[i]
      const ox = i * PW * M
      const svg = stageRef.current.querySelector(`[data-side="${side}"] svg`)
      const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg))
      ctx.drawImage(await loadImg(svgUrl), ox, 0, PW * M, PH * M)

      for (const z of zonesForSide(side)) {
        const c = canvasesRef.current[z.id]
        if (!c || c.getObjects().length === 0) continue
        c.discardActiveObject()
        c.renderAll()
        const zi = await loadImg(c.toDataURL({ format: 'png', multiplier: M }))
        ctx.drawImage(zi, ox + z.left * M, z.top * M, z.width * M, z.height * M)
      }
    }
    return out.toDataURL('image/png')
  }

  const addToCart = async () => {
    setBusy(true)
    setMessage('')
    try {
      const combined = {}
      ZONES.forEach((z) => {
        const c = canvasesRef.current[z.id]
        if (c && c.getObjects().length) combined[z.id] = c.toJSON()
      })
      const hasDesign = Object.keys(combined).length > 0

      let designId = null
      let preview = null
      if (hasDesign) {
        const saved = await api.saveDesign({
          name: `${product.name} design`,
          canvas_json: JSON.stringify(combined),
          preview_data_url: await buildPreview(),
        })
        designId = saved.id
        preview = saved.preview_url
      }
      cart.add({
        productId: product.id,
        productName: product.name,
        style: product.style,
        designId,
        preview,
        color,
        size,
        quantity: 1,
        unitPrice: product.base_price + (designId ? PRINT_CHARGE : 0),
      })
      navigate('/cart')
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!product) return <div className="page">{message ? <p className="error">{message}</p> : 'Loading…'}</div>

  const activeLabel = ZONES.find((z) => z.id === activeZone)?.label

  return (
    <div className="page editor">
      <div className="editor-stage">
        <div className="side-toggle">
          {SIDES.map((s) => (
            <button key={s} className={`chip ${s === activeSide ? 'active' : ''}`}
              onClick={() => switchSide(s)}>
              {s === 'front' ? 'Front side' : 'Back side'}{sideHasContent(s) ? ' •' : ''}
            </button>
          ))}
        </div>
        <div className="mockup-wrap" ref={stageRef}>
          {SIDES.map((side) => (
            <div key={side} data-side={side} className="side"
              style={{ display: side === activeSide ? 'block' : 'none' }}>
              <ShirtMockup color={color} style={product.style} side={side} width={420} />
              {zonesForSide(side).map((z) => (
                <div
                  key={z.id}
                  className={`zone ${z.id === activeZone ? 'active' : ''}`}
                  style={{ left: z.left, top: z.top, width: z.width, height: z.height }}
                  onMouseDown={() => z.id !== activeZone && setActiveZone(z.id)}
                >
                  <canvas ref={(el) => { canvasElsRef.current[z.id] = el }} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="muted small">
          Editing <strong>{activeLabel}</strong> on the <strong>{activeSide}</strong> — click another dashed zone or a Placement button to switch.
        </p>
      </div>

      <aside className="editor-panel">
        <h2>{product.name}</h2>
        <p className="muted">{product.description}</p>

        <label>Color</label>
        <div className="swatches">
          {product.colors.map((c) => (
            <button key={c} className={`swatch selectable ${c === color ? 'active' : ''}`}
              style={{ background: c }} onClick={() => setColor(c)} aria-label={`color ${c}`} />
          ))}
        </div>

        <label>Size</label>
        <div className="sizes">
          {product.sizes.map((s) => (
            <button key={s} className={`chip ${s === size ? 'active' : ''}`} onClick={() => setSize(s)}>{s}</button>
          ))}
        </div>

        <label>Placement ({activeSide})</label>
        <div className="sizes">
          {zonesForSide(activeSide).map((z) => (
            <button key={z.id} className={`chip ${z.id === activeZone ? 'active' : ''}`}
              onClick={() => setActiveZone(z.id)}>
              {z.label}{zoneHasContent(z.id) ? ' •' : ''}
            </button>
          ))}
        </div>

        <label>Text font</label>
        <select className="font-select" value={font} style={{ fontFamily: font }}
          onChange={(e) => changeFont(e.target.value)}>
          {FONTS.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
          ))}
        </select>

        <label>Text style</label>
        <div className="text-tools">
          <button className={`tool ${styles.bold ? 'active' : ''}`} title="Bold"
            onClick={() => toggleStyle('bold')}><b>B</b></button>
          <button className={`tool ${styles.italic ? 'active' : ''}`} title="Italic"
            onClick={() => toggleStyle('italic')}><i>I</i></button>
          <button className={`tool ${styles.underline ? 'active' : ''}`} title="Underline"
            onClick={() => toggleStyle('underline')}><u>U</u></button>
          <button className={`tool ${styles.linethrough ? 'active' : ''}`} title="Strikethrough"
            onClick={() => toggleStyle('linethrough')}><s>S</s></button>
          <input type="color" className="color-input" title="Text color"
            value={textColor} onChange={(e) => changeTextColor(e.target.value)} />
          <div className="size-ctrl" title="Font size">
            <button className="tool" onClick={() => changeFontSize(fontSize - 2)}>−</button>
            <span>{fontSize}</span>
            <button className="tool" onClick={() => changeFontSize(fontSize + 2)}>+</button>
          </div>
        </div>

        <label>Shapes</label>
        <div className="text-tools">
          <button className="tool" title="Line" onClick={() => addShape('line')}>─</button>
          <button className="tool" title="Circle" onClick={() => addShape('circle')}>●</button>
          <button className="tool" title="Outlined circle" onClick={() => addShape('circle-outline')}>○</button>
          <button className="tool" title="Box" onClick={() => addShape('box')}>■</button>
          <button className="tool" title="Outlined box" onClick={() => addShape('box-outline')}>□</button>
          <button className="tool" title="Triangle" onClick={() => addShape('triangle')}>▲</button>
          <button className="tool" title="Star" onClick={() => addShape('star')}>★</button>
          <button className="tool" title="Heart" onClick={() => addShape('heart')}>♥</button>
        </div>

        <label>Draw</label>
        <div className="text-tools">
          <button className={`tool draw-toggle ${drawing ? 'active' : ''}`}
            title="Freehand pencil — draw directly on the shirt"
            onClick={() => setDrawingMode(!drawing)}>
            ✏️ Pencil {drawing ? 'on' : 'off'}
          </button>
          <input type="color" className="color-input" title="Pencil color"
            value={brushColor} onChange={(e) => changeBrushColor(e.target.value)} />
          <div className="size-ctrl" title="Brush size">
            <button className="tool" onClick={() => changeBrushWidth(brushWidth - 1)}>−</button>
            <span>{brushWidth}</span>
            <button className="tool" onClick={() => changeBrushWidth(brushWidth + 1)}>+</button>
          </div>
        </div>

        <label>Design</label>
        <div className="toolbar">
          <button className="btn" onClick={() => fileInputRef.current.click()} disabled={busy}>Upload image</button>
          <button className="btn secondary" onClick={addText}>Add text</button>
          <button className="btn danger" onClick={deleteSelected}>Delete selected</button>
          <button className="tool undo-redo" title="Undo (Ctrl+Z)" onClick={undo}>↩</button>
          <button className="tool undo-redo" title="Redo (Ctrl+Y)" onClick={redo}>↪</button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handleUpload} />

        <div className="price-line">
          <span>Shirt ₹{product.base_price} + print ₹{PRINT_CHARGE} (if designed, any placement)</span>
        </div>
        {message && <p className="error">{message}</p>}
        <button className="btn primary big" onClick={addToCart} disabled={busy || !size}>
          {busy ? 'Saving…' : 'Add to cart'}
        </button>
      </aside>
    </div>
  )
}
