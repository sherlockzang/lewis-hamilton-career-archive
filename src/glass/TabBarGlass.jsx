// The glass of the bottom tab bar: a floating capsule that bends the page behind it, and a
// selection that lifts into a lens under a press, follows a drag and lands on a tab.
//
// Adapted from GlassTabBar 4.0.2 of Liquid Glass UI (https://liquidglass.onemorethink.dev/docs/tab-bar,
// MIT, see LICENSE.txt). The other files in this folder are that kit's, unchanged. What differs here:
//   - the tabs are the site's own links and menu button ([data-tab], aria-current), not a tablist;
//   - the bar can fold into a round button while the page scrolls (`collapsed`);
//   - the click that follows a choice is stopped on the whole page, since a choice can open the menu;
//   - the glass takes a new picture when the page's content changes in place;
//   - styles are in site.css instead of Tailwind classes.
//
// Loaded on phones only, after the page (see shell.jsx). Without WebGL2 the bar keeps its CSS look.

import { useEffect, useRef } from 'react'

import { drawAround, drawDom } from './dom-snapshot'
import { getGlassEngine, rgbCss, settled, surfaceColorOf } from './engine'
import { GlassLayer, stretchGlass } from './glass-layer'
import { paintOptions } from './glass-lens'
import { faceOf } from './glass-surface'
import { TAB_BAR, createTabBarMotion } from './glass-tab-bar-motion'

const OPTICS = { pointerLight: false }
/** This much of a button's light under a press: the bar is long, and at the whole of it the row turns grey on a dark page. */
const FLASH = 0.25
/** The lens is shaded as Tabs' lens is when it is open (GlassLens): this share of the shader's first lens. */
const SHADE = (80 * 1.35) / 120

/** The pill reaches this far past its tab at each side (px). As in site.css. */
const PILL_OVER = 4
/** Room round the picture of the page, for the bar's stretch (px). */
const SLACK = { x: 40, y: 40, fixedWidth: true }
/** The bar's canvas keeps room for this much stretch. */
const STRETCH = 0.18
/** The page is pictured this far round the lens's canvas (px): what a pulled bar comes over. */
const ROOM = 40
/** The lens's canvas past the bar: at its sides, above it, and below it for its shadow (px). */
const PAD = { x: 32, top: 20, bottom: 44 }
/** From here on the lens covers what is under it, and the tabs read as unchosen around it. */
const COVERS = 0.25
/** The fold's transition in site.css, and a little over (seconds). */
const FOLD = 0.6
/** Runs the lens and the bar's stretch on the host (the tab list). */
function useTabBar(hostRef, canvasRef, index, collapsed) {
  const selectRef = useRef(null)
  const collapseRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    const pill = host?.querySelector('[data-glass-highlight]')
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const engine = getGlassEngine()
    if (!host || !pill || !canvas || !ctx || !engine) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    const tabs = () => [...host.querySelectorAll('[data-tab]')]
    const chosen = () => tabs().findIndex((el) => el.getAttribute('aria-current') === 'page')
    const measure = () => ({
      w: host.offsetWidth,
      h: host.offsetHeight,
      slots: tabs().map((el) => ({ x: el.offsetLeft + el.offsetWidth / 2, w: el.offsetWidth + 2 * PILL_OVER })),
    })
    let size = measure()
    const motion = createTabBarMotion(size, Math.max(0, chosen()))
    let now = null
    let stopDriving = null
    let lost = false
    /** Folded into the small round button: the lens stays down. */
    let shut = host.closest('.is-minimized') !== null

    // What the lens shows: the page behind the bar and the tabs, each pictured once a press.
    const page = { canvas: document.createElement('canvas'), stale: true }
    /** (`shown`: they have been handed to the engine since they were taken.) */
    const labels = { canvas: document.createElement('canvas'), stale: true, shown: false }
    let surface = [1, 1, 1]
    let pillColor = ''
    const dprNow = () => Math.min(window.devicePixelRatio || 1, 2)
    const fit = (c, w, h) => {
      const dpr = dprNow()
      c.width = Math.max(1, Math.round(w * dpr))
      c.height = Math.max(1, Math.round(h * dpr))
      const x = c.getContext('2d')
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      return x
    }
    /** Where the bar rests in the window, its pull left out. */
    const restAt = () => {
      const r = host.getBoundingClientRect()
      return { left: r.left + r.width / 2 - (now?.bar.x ?? 0) - size.w / 2, top: r.top + r.height / 2 - (now?.bar.y ?? 0) - size.h / 2 }
    }
    const takePage = () => {
      page.stale = false
      const s = engine.resolveColor(surfaceColorOf(host.parentElement))
      surface = [s[0], s[1], s[2]]
      const x = PAD.x + ROOM
      const y = PAD.bottom + ROOM
      const at = restAt()
      const pc = fit(page.canvas, size.w + 2 * x, size.h + 2 * y)
      pc.fillStyle = rgbCss(surface)
      pc.fillRect(0, 0, size.w + 2 * x, size.h + 2 * y)
      drawDom(pc, document.body, {
        origin: { left: at.left - x, top: at.top - y },
        region: { left: at.left - x, top: at.top - y, right: at.left + size.w + x, bottom: at.top + size.h + y },
        skip: (el) => el === host || el.hasAttribute('data-glass-skip'),
        onStale: () => {
          page.stale = true
          again()
        },
      })
    }
    const takeLabels = () => {
      labels.stale = labels.shown = false
      const st = getComputedStyle(pill)
      const accent = st.color
      pillColor = st.backgroundColor
      const lc = fit(labels.canvas, size.w, size.h)
      // The tabs are read as they are laid out, not as the bar is stretched on this frame.
      const { translate, scale } = host.style
      host.style.translate = host.style.scale = ''
      paintOptions(lc, null, host, accent, () => accent, () => {
        labels.stale = true
        again()
      })
      host.style.translate = translate
      host.style.scale = scale
    }
    const again = () => {
      view.repaint = true
      engine.wake()
    }

    const clearPill = () => {
      for (const name of ['left', 'right', 'top', 'bottom', 'width', 'height', 'opacity']) pill.style.removeProperty(name)
    }
    const stop = () => {
      stopDriving?.()
      stopDriving = null
      now = null
      clearPill()
      host.style.translate = host.style.scale = ''
      delete host.dataset.glassMoving
      canvas.style.opacity = '0'
      stretchGlass(host, 1, 1, STRETCH)
      view.dirty = true
      engine.wake()
    }
    /** One frame of the motion, before any glass is measured or drawn. */
    const step = (dt) => {
      const f = motion.step(dt)
      if (!f.moving) {
        stop()
        return false
      }
      now = f
      const { bar, lens, up } = f
      host.style.translate = `${bar.x.toFixed(3)}px ${bar.y.toFixed(3)}px`
      host.style.scale = `${bar.sx.toFixed(5)} ${bar.sy.toFixed(5)}`
      stretchGlass(host, bar.sx, bar.sy, STRETCH)
      const h = pillHeight(f)
      pill.style.left = `${(lens.x - lens.w / 2).toFixed(2)}px`
      pill.style.right = 'auto'
      pill.style.top = `${((size.h - h) / 2).toFixed(2)}px`
      pill.style.bottom = 'auto'
      pill.style.width = `${lens.w.toFixed(2)}px`
      pill.style.height = `${h.toFixed(2)}px`
      pill.style.opacity = (1 - up).toFixed(3)
      canvas.style.opacity = Math.min(1, up / COVERS).toFixed(3)
      if (up >= COVERS) host.dataset.glassMoving = ''
      else delete host.dataset.glassMoving
      return true
    }
    const pillHeight = (f) => (size.h - 2 * PILL_OVER + f.lens.grow) * f.lens.sy
    const run = () => {
      stopDriving ??= engine.drive(step)
      engine.wake()
    }

    const view = {
      canvas,
      ctx,
      dirty: false,
      visible: false,
      step: (_, still) => {
        if (still && now) {
          motion.release(false)
          motion.rest(Math.max(0, chosen()))
          stop()
        }
        return !!now
      },
      lens: () => {
        const f = now
        if (!f || f.up < 0.002) return null
        const { bar, lens, up } = f
        const h = pillHeight(f)
        // Shaded as GlassLens is when open: designed for a lens 120 units tall over an option of 80.
        const unit = (size.h - 2 * PILL_OVER) / 80
        const width = size.w + 2 * PAD.x
        const height = size.h + PAD.top + PAD.bottom
        const at = restAt()
        return {
          left: -PAD.x,
          top: -PAD.top,
          width,
          height,
          unit,
          cx: PAD.x + lens.x,
          cy: PAD.top + size.h / 2,
          hx: lens.w / 2,
          hy: h / 2,
          radius: 999,
          bodyX: 0,
          face: faceOf('frosted', lens.w, h, host.dataset.glassTone === 'dark'),
          bevel: 62 * SHADE,
          shadow: 0.12,
          shadowSoftness: 34 * SHADE,
          shadowOffset: 22 * SHADE,
          cursorLight: true,
          pointerLight: true,
          strength: Math.max(up, 1e-4),
          color: surface,
          surface,
          edgeClear: 0,
          refraction: {
            paint: (back, front, kept) => {
              if (page.stale) takePage()
              if (labels.stale) takeLabels()
              back.translate(PAD.x, PAD.top)
              const { w, h: tall } = size
              // The page and the bar's glass are not stretched with the host: undone here, as on the bar's own canvas.
              back.save()
              back.translate(w / 2, tall / 2)
              back.scale(1 / bar.sx, 1 / bar.sy)
              back.translate(-w / 2, -tall / 2)
              back.drawImage(page.canvas, -bar.x - PAD.x - ROOM, -bar.y - PAD.bottom - ROOM, w + 2 * (PAD.x + ROOM), tall + 2 * (PAD.bottom + ROOM))
              const glass = host.querySelector(':scope > canvas')
              if (glass && glass !== canvas && glass.width > 1) back.drawImage(settled(glass), parseFloat(glass.style.left), parseFloat(glass.style.top), parseFloat(glass.style.width), parseFloat(glass.style.height))
              back.restore()
              if (up < 1) {
                back.globalAlpha = 1 - up
                back.fillStyle = pillColor
                back.beginPath()
                back.roundRect(lens.x - lens.w / 2, (tall - h) / 2, lens.w, h, Math.min(lens.w, h) / 2)
                back.fill()
                back.globalAlpha = 1
              }
              // The labels are bent by themselves: the lens magnifies them, and not the bar. They
              // stay where they are while it moves: painted once a press, and not once a frame.
              if (kept && labels.shown) return 'back'
              labels.shown = true
              front.translate(PAD.x, PAD.top)
              front.drawImage(labels.canvas, 0, 0, w, tall)
            },
            refract: 0,
            magnify: 0,
            dispersion: 0,
            tab: { lift: Math.max(up, 1e-4), size: f.size, zoom: 1 + TAB_BAR.magnify * f.size, dark: host.dataset.glassTone === 'dark' },
            blurCenter: 0,
            blurEdge: 0,
            frost: 0,
          },
          // What the lens's rim mirrors: the page around the bar.
          reflection: {
            height: size.h,
            paint: (around, reach) => {
              drawAround(around, document.body, { left: at.left - PAD.x, top: at.top - PAD.top, width, height }, reach, {
                skip: (el) => el === canvas || el.hasAttribute('data-glass-skip'),
                onStale: again,
              })
            },
          },
          screenX: at.left + bar.x + size.w / 2 + (lens.x - size.w / 2) * bar.sx,
          screenY: at.top + bar.y + size.h / 2,
        }
      },
      lost: () => {
        lost = true
        motion.release(false)
        stop()
      },
    }

    selectRef.current = (i) => {
      if (i < 0 || motion.held || i === motion.selected) return
      if (lost || shut || reduced.matches || !view.visible) {
        motion.rest(i)
        if (now) stop()
        return
      }
      if (!now) {
        // Still until now: the bar may have changed size since it last moved.
        size = measure()
        motion.layout(size)
        motion.rest(motion.selected)
      }
      // The page behind has changed with the section.
      page.stale = labels.stale = true
      motion.select(i)
      run()
    }

    // The bar folds into a round button and back by a CSS transition: the glass measures on every frame of it.
    let stopFolding = null
    collapseRef.current = (next) => {
      if (next === shut) return
      shut = next
      if (shut && (now || finger !== -1)) {
        letGo()
        motion.release(false)
        motion.rest(Math.max(0, chosen()))
        stop()
      }
      let left = FOLD
      stopFolding ??= engine.drive((dt) => {
        left -= dt
        host.dispatchEvent(new Event('glass-measure'))
        if (left > 0) return true
        stopFolding = null
        return false
      })
      engine.wake()
    }

    // Press, drag, release. The pointer is not captured: the bar listens on the window for the one that holds it.
    let finger = -1
    let rest = { left: 0, top: 0 }
    /** When a press of ours last chose: the click the browser makes of it is not a second choice. */
    let letGoAt = { time: -Infinity, x: 0, y: 0 }
    const local = (e) => ({ x: e.clientX - rest.left, y: e.clientY - rest.top })
    const onMove = (e) => {
      if (e.pointerId !== finger) return
      motion.move(local(e))
      run()
    }
    const letGo = () => {
      finger = -1
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
    }
    const onUp = (e) => {
      if (e.pointerId !== finger) return
      letGo()
      const chose = e.type === 'pointerup'
      const i = motion.release(chose)
      run()
      if (!chose) return
      letGoAt = { time: performance.now(), x: e.clientX, y: e.clientY }
      const tab = tabs()[i]
      if (tab && i !== chosen()) {
        tab.click()
        // A choice its owner turned down: the selection goes back.
        requestAnimationFrame(() => selectRef.current?.(chosen()))
      }
    }
    const onDown = (e) => {
      // The tab is focused as the finger lifts, before the browser knows it was a finger: the ring is for the keyboard.
      host.dataset.glassPointed = ''
      if (e.button !== 0 || finger !== -1 || lost || shut || reduced.matches || !view.visible) return
      if (!now) {
        size = measure()
        motion.layout(size)
        motion.rest(Math.max(0, chosen()))
      }
      rest = restAt()
      page.stale = labels.stale = true
      if (!motion.press(local(e))) return
      finger = e.pointerId
      addEventListener('pointermove', onMove)
      addEventListener('pointerup', onUp)
      addEventListener('pointercancel', onUp)
      run()
    }
    // The choice is made as the finger lifts, and the browser's own click comes after it: by then the menu
    // may be open under the finger, so that click is stopped wherever it lands, not in the bar alone.
    const onClick = (e) => {
      if (!e.isTrusted || e.detail === 0 || performance.now() - letGoAt.time > 500) return
      if (!host.contains(e.target) && Math.hypot(e.clientX - letGoAt.x, e.clientY - letGoAt.y) > 12) return
      e.preventDefault()
      e.stopPropagation()
    }
    const onKeyDown = () => {
      delete host.dataset.glassPointed
    }
    const onDragStart = (e) => {
      if (finger !== -1) e.preventDefault()
    }
    const onScroll = () => {
      if (!now) return
      page.stale = true
      again()
    }
    host.addEventListener('pointerdown', onDown)
    // On the window: Tab is pressed before the bar has the focus.
    addEventListener('keydown', onKeyDown, { capture: true })
    addEventListener('click', onClick, { capture: true })
    host.addEventListener('dragstart', onDragStart)
    addEventListener('scroll', onScroll, { passive: true, capture: true })
    const io = new IntersectionObserver(([entry]) => {
      view.visible = entry.isIntersecting
    })
    io.observe(host)
    const ro = new ResizeObserver(() => {
      if (host.offsetWidth === size.w && host.offsetHeight === size.h) return
      size = measure()
      motion.layout(size)
      page.stale = labels.stale = true
      if (!now) motion.rest(motion.selected)
    })
    ro.observe(host)
    engine.add(view)
    // (At rest the lens is not drawn, and says so itself: a press on another tab may come at any time.)
    engine.prepare(['tab', 'lit'])
    stretchGlass(host, 1, 1, STRETCH)

    return () => {
      letGo()
      stop()
      stopFolding?.()
      engine.remove(view)
      io.disconnect()
      ro.disconnect()
      host.removeEventListener('pointerdown', onDown)
      removeEventListener('keydown', onKeyDown, { capture: true })
      removeEventListener('click', onClick, { capture: true })
      host.removeEventListener('dragstart', onDragStart)
      removeEventListener('scroll', onScroll, { capture: true })
      selectRef.current = collapseRef.current = null
    }
  }, [hostRef, canvasRef])

  useEffect(() => {
    selectRef.current?.(index)
  }, [index])

  useEffect(() => {
    collapseRef.current?.(collapsed)
  }, [collapsed])
}

/** Content that changes in place (another section, a filter, an opened list). The glass takes its picture of the page for still, and is told. */
const CHANGES = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'aria-expanded', 'aria-pressed', 'aria-selected'] }

function usePageChanges(hostRef) {
  useEffect(() => {
    let timer = 0
    const observer = new MutationObserver((records) => {
      const host = hostRef.current
      if (timer || !host || records.every((record) => host.contains(record.target))) return
      timer = window.setTimeout(() => {
        timer = 0
        // To the kit, a scroll of a box around the glass: the page behind it is another, picture it at once.
        host.parentElement.dispatchEvent(new Event('scroll'))
      }, 30)
    })
    observer.observe(document.body, CHANGES)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [hostRef])
}

/** Goes first inside the bar (`hostRef`). */
export default function TabBarGlass({ hostRef, index, collapsed }) {
  const canvasRef = useRef(null)
  useTabBar(hostRef, canvasRef, index, collapsed)
  usePageChanges(hostRef)
  return (
    <>
      <GlassLayer surface="hybrid" floating swell={false} flash={FLASH} slack={SLACK} optics={OPTICS} />
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'absolute', zIndex: 30, maxWidth: 'none', pointerEvents: 'none', width: 0, height: 0, opacity: 0 }} />
    </>
  )
}
