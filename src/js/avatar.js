// Interactive 3D extruded Viana logo matching the exact PNG silhouette
// (zero extra background disc or rim). Uses pre-tinted offscreen canvas slices
// so CSS preserve-3d depth sorting stays crisp from every angle (0–360°),
// with no CSS filter artifacts, no mirrored text, and no X-crossing swoosh.
(function () {
  const viewport = document.getElementById("logo-3d-viewport");
  const object = document.getElementById("logo-3d-object");
  if (!viewport || !object) return;

  const LOGO_SRC = "/assets/viana-logo.png";
  const SLICE_COUNT = 18;
  const DEPTH_PX = 16;

  // Build darkened edge/back textures on an offscreen canvas (no CSS filter needed)
  const makeTintedDataUrl = (sourceImg, scale, isBack) => {
    const w = 500;
    const h = Math.round((sourceImg.naturalHeight / sourceImg.naturalWidth) * w);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(sourceImg, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      if (isBack) {
        // Clean uniform brushed navy enamel back matching the exact silhouette
        d[i] = 10;
        d[i + 1] = 42;
        d[i + 2] = 102;
      } else {
        // Smooth darkened extrusion edge preserving blue/red tones
        d[i] = Math.round(r * scale);
        d[i + 1] = Math.round(g * scale);
        d[i + 2] = Math.round(b * scale);
      }
    }

    ctx.putImageData(imgData, 0, 0);

    if (isBack) {
      // Subtle diagonal metallic sheen clipped strictly to the logo silhouette
      ctx.globalCompositeOperation = "source-atop";
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "rgba(255,255,255,0.16)");
      grad.addColorStop(0.45, "rgba(255,255,255,0.02)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.1)");
      grad.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    return canvas.toDataURL("image/png");
  };

  const makeLayer = (src, cls, transform, alt = "") => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    if (!alt) img.setAttribute("aria-hidden", "true");
    img.className = cls;
    img.draggable = false;
    img.style.transform = transform;
    return img;
  };

  const mountLayers = (sourceImg) => {
    object.textContent = "";

    const edgeMid = makeTintedDataUrl(sourceImg, 0.44, false);
    const edgeDark = makeTintedDataUrl(sourceImg, 0.3, false);
    const backUrl = makeTintedDataUrl(sourceImg, 0.5, true);

    // Back face: rotateY(180deg) scaleX(-1) faces outward (-Z) while keeping
    // the exact asymmetric red swoosh aligned with the extruded body.
    object.appendChild(
      makeLayer(
        backUrl,
        "logo-layer logo-layer--back",
        `translateZ(${(-DEPTH_PX / 2 - 0.3).toFixed(2)}px) rotateY(180deg) scaleX(-1)`
      )
    );

    // Solid interior extrusion slices (zero CSS filter = flawless preserve-3d depth order)
    for (let i = 1; i < SLICE_COUNT; i++) {
      const t = i / SLICE_COUNT;
      const z = -DEPTH_PX / 2 + t * DEPTH_PX;
      const src = t < 0.45 ? edgeDark : edgeMid;
      object.appendChild(
        makeLayer(src, "logo-layer", `translateZ(${z.toFixed(2)}px)`)
      );
    }

    // Crisp full-resolution front face
    object.appendChild(
      makeLayer(
        LOGO_SRC,
        "logo-layer logo-layer--front",
        `translateZ(${(DEPTH_PX / 2 + 0.3).toFixed(2)}px)`,
        "Viana logo"
      )
    );
  };

  // Mount front immediately so there's zero flash, then attach extruded 3D layers
  object.appendChild(
    makeLayer(LOGO_SRC, "logo-layer logo-layer--front", `translateZ(${DEPTH_PX / 2}px)`, "Viana logo")
  );

  const probe = new Image();
  probe.onload = () => mountLayers(probe);
  probe.src = LOGO_SRC;

  // Rotation & inertia state (degrees)
  let rotY = -14;
  let rotX = 6;
  let velY = 0;
  let velX = 0;
  let isDragging = false;
  let userTouched = false;
  let lastX = 0;
  let lastY = 0;

  const clampX = (x) => Math.max(-72, Math.min(72, x));

  const render = () => {
    object.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
  };

  const loop = () => {
    if (!isDragging) {
      if (!userTouched) {
        const t = performance.now() * 0.001;
        rotY = Math.sin(t * 0.72) * 28;
        rotX = 5 + Math.cos(t * 0.55) * 8;
      } else {
        rotY += velY;
        rotX = clampX(rotX + velX);
        velY *= 0.94;
        velX *= 0.92;
        if (Math.abs(velY) < 0.02) velY = 0;
        if (Math.abs(velX) < 0.02) velX = 0;
      }
    }
    render();
    requestAnimationFrame(loop);
  };

  const onPointerDown = (e) => {
    isDragging = true;
    userTouched = true;
    lastX = e.clientX;
    lastY = e.clientY;
    viewport.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    velY = dx * 0.55;
    velX = -dy * 0.4;
    rotY += velY;
    rotX = clampX(rotX + velX);
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    viewport.releasePointerCapture?.(e.pointerId);
  };

  viewport.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  render();
  loop();
})();
