/**
 * OpenArion motion layer.
 * Loaded after index.js, so gsap, ScrollTrigger and the theme helpers already exist.
 * Everything here is skipped when the visitor prefers reduced motion.
 */
(function () {

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.documentElement
    const hasGsap = typeof window.gsap !== "undefined"

    /* ---------------- scroll progress ---------------- */

    const bar = document.getElementById("scroll-progress")

    function updateProgress() {
        if (!bar) return
        const max = root.scrollHeight - window.innerHeight
        bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`
    }

    window.addEventListener("scroll", updateProgress, { passive: true })
    window.addEventListener("resize", updateProgress)
    updateProgress()

    /* ---------------- theme toggle spin ---------------- */

    const themeIcon = document.getElementById("toggle-mode-icon")
    const themeBtn = document.getElementById("theme-toggle")

    if (themeBtn && themeIcon && !reduceMotion) {
        themeBtn.addEventListener("click", () => {
            themeIcon.classList.remove("spin-once")
            void themeIcon.offsetWidth // restart the animation
            themeIcon.classList.add("spin-once")
        })
    }

    /* ---------------- card spotlight (follows the pointer) ---------------- */

    document.addEventListener("pointermove", (e) => {
        const card = e.target.closest && e.target.closest(".glow-card")
        if (!card) return
        const r = card.getBoundingClientRect()
        card.style.setProperty("--mx", `${e.clientX - r.left}px`)
        card.style.setProperty("--my", `${e.clientY - r.top}px`)
    }, { passive: true })

    if (reduceMotion) return

    /* ---------------- hero intro ---------------- */

    if (hasGsap) {
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } })

        intro
            .from(".hero-line", { yPercent: 115, duration: 0.9, stagger: 0.14 })
            .from(".hero-sub", { opacity: 0, y: 16, duration: 0.7 }, "-=0.45")
            .from(".hero-cta > *", { opacity: 0, y: 16, duration: 0.6, stagger: 0.1 }, "-=0.45")
            .from(".hero-chip", { opacity: 0, scale: 0.6, duration: 0.7, stagger: 0.12, ease: "back.out(1.7)" }, "-=0.6")

        // chips drift slightly against the pointer, so the hero feels layered
        const chips = gsap.utils.toArray(".hero-chip")
        const hero = document.getElementById("hero-section")

        if (chips.length && hero && typeof gsap.quickTo === "function") {
            const movers = chips.map((chip, i) => ({
                x: gsap.quickTo(chip, "x", { duration: 0.8, ease: "power3.out" }),
                y: gsap.quickTo(chip, "y", { duration: 0.8, ease: "power3.out" }),
                depth: (i % 2 === 0 ? 1 : -1) * (14 + i * 6),
            }))

            hero.addEventListener("pointermove", (e) => {
                const nx = e.clientX / window.innerWidth - 0.5
                const ny = e.clientY / window.innerHeight - 0.5
                movers.forEach(m => { m.x(nx * m.depth * 2); m.y(ny * m.depth * 2) })
            }, { passive: true })
        }
    }

    /* ---------------- pricing count-up ---------------- */

    if (hasGsap && typeof ScrollTrigger !== "undefined") {
        document.querySelectorAll(".price-num").forEach((el) => {
            const target = Number(el.dataset.price)
            if (!Number.isFinite(target)) return

            ScrollTrigger.create({
                trigger: el,
                start: "top 90%",
                once: true,
                onEnter: () => {
                    const counter = { v: 0 }
                    gsap.to(counter, {
                        v: target,
                        duration: 1.1,
                        ease: "power2.out",
                        onUpdate: () => { el.textContent = "$" + Math.round(counter.v) },
                        onComplete: () => { el.textContent = "$" + target },
                    })
                },
            })
        })
    }

    /* ---------------- hero network canvas ---------------- */

    const canvas = document.getElementById("hero-canvas")
    if (!canvas || !canvas.getContext) return

    const ctx = canvas.getContext("2d")
    const pointer = { x: -9999, y: -9999 }
    const LINK = 130

    let w = 0, h = 0, dpr = 1
    let nodes = []
    let running = false
    let raf = 0

    function build() {
        const rect = canvas.parentElement.getBoundingClientRect()
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        w = rect.width
        h = rect.height
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const count = Math.max(24, Math.min(90, Math.floor((w * h) / 24000)))
        nodes = Array.from({ length: count }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.28,
            vy: (Math.random() - 0.5) * 0.28,
            r: Math.random() * 1.3 + 0.6,
        }))
    }

    function rgb() {
        const v = getComputedStyle(root).getPropertyValue("--net-rgb").trim()
        return v || "99, 102, 241"
    }

    function frame() {
        const c = rgb()
        ctx.clearRect(0, 0, w, h)

        for (const n of nodes) {
            n.x += n.vx
            n.y += n.vy
            if (n.x < 0 || n.x > w) n.vx *= -1
            if (n.y < 0 || n.y > h) n.vy *= -1
        }

        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i]

            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j]
                const d = Math.hypot(a.x - b.x, a.y - b.y)
                if (d < LINK) {
                    ctx.strokeStyle = `rgba(${c}, ${(1 - d / LINK) * 0.35})`
                    ctx.lineWidth = 1
                    ctx.beginPath()
                    ctx.moveTo(a.x, a.y)
                    ctx.lineTo(b.x, b.y)
                    ctx.stroke()
                }
            }

            // links to the pointer, in the cyan accent
            const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y)
            if (pd < 170) {
                ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - pd / 170) * 0.55})`
                ctx.lineWidth = 1
                ctx.beginPath()
                ctx.moveTo(a.x, a.y)
                ctx.lineTo(pointer.x, pointer.y)
                ctx.stroke()
            }

            ctx.fillStyle = `rgba(${c}, 0.85)`
            ctx.beginPath()
            ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2)
            ctx.fill()
        }

        raf = requestAnimationFrame(frame)
    }

    function start() {
        if (running) return
        running = true
        raf = requestAnimationFrame(frame)
    }

    function stop() {
        running = false
        cancelAnimationFrame(raf)
    }

    build()

    const section = document.getElementById("hero-section")

    section.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect()
        pointer.x = e.clientX - r.left
        pointer.y = e.clientY - r.top
    }, { passive: true })

    section.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999 })

    // only animate while the hero is on screen
    if ("IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
            entries[0].isIntersecting ? start() : stop()
        }).observe(section)
    } else {
        start()
    }

    if ("ResizeObserver" in window) {
        let timer
        new ResizeObserver(() => {
            clearTimeout(timer)
            timer = setTimeout(build, 150)
        }).observe(canvas.parentElement)
    }

})()
