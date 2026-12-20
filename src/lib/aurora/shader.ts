/**
 * Orientation-Aware Serpentine S-Ribbon & 3D Liquid GlassMorphism Shader.
 *
 * - Responsive Orientation:
 *     - Portrait viewports (height > width, phones): vertical serpentine
 *       S-curve ("saap ki tarah") flowing top-to-bottom like the mobile reference.
 *     - Landscape viewports (width > height, laptops/desktops): horizontal
 *       serpentine S-curve sweeping left-to-right across the widescreen canvas.
 * - Asymmetric Sculpted Sharpness:
 *     - Razor-crisp bright spine crest with steep cliff drop into the deep
 *       #003135 ocean-teal valley (Dark) / #fafffe sanctuary (Light)
 *     - Smooth velvety volumetric falloff on the lit side + crisp internal
 *       ember caustic crease
 * - 3D Liquid GlassMorphism Cursor Lens + Border-Touch Balloon Pop & Shockwave
 */

export const VERTEX_SHADER = /* glsl */ `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export function buildFragmentShader(): string {
  return /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uPointer;       // silky smoothed pointer inside hero, -1..1
uniform float uPointerActive; // 0..1 fast-exiting 3D glass lens visibility
uniform float uPointerPulse;  // 0..1 expanding click / pop shockwave ripple
uniform float uPointerBurst;  // 1..0 balloon-pop exit burst countdown
uniform float uIsDark;        // 1.0 = dark mode, 0.0 = light mode
uniform float uIntensity;
uniform vec3  uBase;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.54;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 1.92 + vec2(1.7, 9.2);
    a *= 0.48;
  }
  return v;
}

vec3 evalAurora(vec2 p, vec2 uv, float aspect, float isLand, float t) {
  // Orientation-aware coordinate frame:
  //   - Portrait (isLand = 0): strictly normalized screen space [-1..1] around center (0, 0)
  //     so every phone & tablet keeps both S-waves centered and evenly balanced left/right.
  //   - Landscape (isLand = 1): horizontal serpentine S-curve sweeping left-to-right.
  vec2 pVert = vec2((uv.x - 0.5) * 2.0, (uv.y - 0.5) * 2.0);
  vec2 sBase = mix(pVert, vec2(p.y, p.x * 0.85), isLand);

  float n1 = fbm(sBase * 1.20 + vec2(t * 0.22, -t * 0.16));
  float n2 = fbm(sBase * 1.50 + vec2(-t * 0.18, t * 0.24) + vec2(4.2, 7.1));

  // Organic fluid warp along & across the serpentine path
  vec2 q = sBase;
  q.x += 0.09 * sin(sBase.y * 1.9 + t * 0.65) + 0.15 * (n1 - 0.5);
  q.y += 0.08 * cos(sBase.x * 1.7 - t * 0.55) + 0.13 * (n2 - 0.5);

  // Adaptive portrait horizontal tightness so narrow phones (320px) and wide tablets (768px)
  // both frame the dual waves symmetrically around center x = 0.0 without edge clipping.
  float portTight = mix(0.96, 0.86, smoothstep(0.45, 0.85, aspect));

  // ── Primary Snake Wave (Desktop bottom wave / Portrait symmetric left wave) ─
  float sAmp1 = mix(0.24 * portTight, 0.25, isLand);
  float baseShift1 = mix(-0.34 * portTight, -0.38, isLand);
  float spinePos1 =
      baseShift1
    - mix(0.06, 0.11, isLand) * q.y
    + sAmp1 * sin(q.y * 2.85 + mix(1.05, 1.35, isLand) + t * 0.48)
    + mix(0.032, 0.045, isLand) * cos(q.y * 4.60 - t * 0.36);

  // Signed distance across primary wave (d1 < 0 = lit outer side, d1 > 0 = calm center valley)
  float d1 = q.x - spinePos1;
  float alongEnv1 = smoothstep(-1.18, -0.62, q.y) * smoothstep(1.18, 0.62, q.y);

  float valleyCliff1 = smoothstep(0.065, -0.035, d1);
  float ridgeSharp1  = exp(-(d1 * d1) / 0.0026) * alongEnv1;
  float ridgeInner1  = exp(-(d1 * d1) / 0.018) * valleyCliff1 * alongEnv1;
  float litSlope1    = smoothstep(0.05, -0.08, d1) * exp(-max(-d1, 0.0) * max(-d1, 0.0) / 0.34) * alongEnv1;

  // ── Secondary Wave (Desktop top wave / Portrait symmetric right mirror wave) ─
  float sAmp2 = mix(0.24 * portTight, 0.20, isLand);
  float baseShift2 = mix(0.34 * portTight, 0.60, isLand);
  float spinePos2 =
      baseShift2
    + mix(0.06, 0.08, isLand) * q.y
    + sAmp2 * sin(q.y * 2.65 + mix(0.20, 0.55, isLand) - t * 0.44)
    + mix(0.032, 0.040, isLand) * cos(q.y * 4.30 + t * 0.34);

  // Flipped sign so d2 < 0 is OUTSIDE the second ridge and d2 > 0 drops cleanly toward center
  float d2 = spinePos2 - q.x;
  float alongEnv2 = smoothstep(-1.18, -0.58, q.y) * smoothstep(1.18, 0.58, q.y);

  float valleyCliff2 = smoothstep(0.065, -0.035, d2);
  float ridgeSharp2  = exp(-(d2 * d2) / 0.0028) * alongEnv2 * 0.92;
  float ridgeInner2  = exp(-(d2 * d2) / 0.018) * valleyCliff2 * alongEnv2 * 0.90;
  float litSlope2    = smoothstep(0.05, -0.08, d2) * exp(-max(-d2, 0.0) * max(-d2, 0.0) / 0.32) * alongEnv2 * 0.88;

  // Smoothly blend both ridges & slopes (smooth minimum eliminates any Voronoi seam)
  float sminH = clamp(0.5 + 0.5 * (d2 - d1) / 0.35, 0.0, 1.0);
  float d = mix(d2, d1, sminH) - 0.35 * sminH * (1.0 - sminH);
  float ridgeSharp = max(ridgeSharp1, ridgeSharp2);
  float ridgeInner = max(ridgeInner1, ridgeInner2);
  float litSlope   = max(litSlope1, litSlope2);

  float flowShimmer = 0.88 + 0.12 * sin(q.y * 3.8 - t * 1.4 + n1 * 2.0);

  // ── Sculpted Color Zones (Clean Dual-Wave Flow, ZERO Extra Crossed Blobs) ─
  // 1) Upper-Left Wing Ember (along upper wave start)
  float upperEmber =
      litSlope2
    * smoothstep(0.16, -0.45, p.x)
    * smoothstep(-0.05, 0.38, p.y);
  float upperEmberRidge =
      ridgeSharp2
    * smoothstep(0.16, -0.45, p.x);

  // 2) Lower-Right Wing Ember (continues smoothly along the lower wave itself on the right — no extra X-blob!)
  float lowerRightEmber =
      litSlope1
    * smoothstep(-0.08, 0.58, p.x)
    * smoothstep(0.15, -0.35, p.y);
  float lowerRightEmberRidge =
      ridgeSharp1
    * smoothstep(-0.08, 0.58, p.x);

  // 3) Cyan along Lower-Left Wave & Upper-Right Wave
  float lowerCyan = litSlope1 * smoothstep(0.45, -0.22, p.x);
  float upperCyan = litSlope2 * smoothstep(-0.28, 0.38, p.x);
  float endCyan   = max(lowerCyan, upperCyan);

  float spineCyan1 = smoothstep(0.45, -0.18, p.x);
  float spineCyan2 = smoothstep(-0.25, 0.35, p.x);
  float wSpine1 = ridgeSharp1 + ridgeInner1 * 0.55 + litSlope1 * 0.25 + 0.0001;
  float wSpine2 = ridgeSharp2 + ridgeInner2 * 0.55 + litSlope2 * 0.25 + 0.0001;
  float spineCyanMix = (spineCyan1 * wSpine1 + spineCyan2 * wSpine2) / (wSpine1 + wSpine2);

  // On Portrait phones/tablets, mirror the same balanced diagonal color harmony
  // around the center: upper-left & lower-right ember, lower-left & upper-right cyan.
  float portUpperEmber = litSlope1 * smoothstep(-0.18, 0.36, pVert.y);
  float portLowerEmber = litSlope2 * smoothstep(0.16, -0.34, pVert.y) * 0.85;
  float portUpperEmberRidge = ridgeSharp1 * smoothstep(-0.18, 0.36, pVert.y);
  float portLowerEmberRidge = ridgeSharp2 * smoothstep(0.16, -0.34, pVert.y) * 0.88;

  float portLowerCyan = litSlope1 * smoothstep(0.28, -0.22, pVert.y);
  float portUpperCyan = litSlope2 * smoothstep(-0.22, 0.28, pVert.y);
  float portCyanBody  = max(portLowerCyan, portUpperCyan);
  float portSpineCyan1 = smoothstep(0.28, -0.20, pVert.y);
  float portSpineCyan2 = smoothstep(-0.20, 0.28, pVert.y);
  float portSpineCyanMix = (portSpineCyan1 * wSpine1 + portSpineCyan2 * wSpine2) / (wSpine1 + wSpine2);

  float pEmberMask = mix(
    max(portUpperEmber, portLowerEmber),
    max(upperEmber, lowerRightEmber * 0.85),
    isLand
  );
  float pEmberRidge = mix(
    max(portUpperEmberRidge, portLowerEmberRidge),
    max(upperEmberRidge, lowerRightEmberRidge * 0.88),
    isLand
  );
  float pCyanBody = mix(
    portCyanBody,
    endCyan,
    isLand
  );
  float pCyanMix = mix(
    portSpineCyanMix,
    spineCyanMix,
    isLand
  );

  // Subtle Upper-Right Open Edge Teal Accent (no closed circle; scaled on Landscape)
  float valleyTealDist = length(vec2((p.x - 0.88) * 1.05, (p.y - 0.30) * 0.90));
  float valleyTealGlow = exp(-(valleyTealDist * valleyTealDist) / 0.22) * smoothstep(0.06, 0.36, d) * 0.65 * mix(0.20, 1.0, isLand);

  float bottomBleed = smoothstep(0.00, 0.16, uv.y);

  if (uIsDark > 0.5) {
    // ═══════════════════════════════════════════════════════════════════════
    // DARK MODE: Deep #003135 ocean-teal base + crisp Apple serpentine folds
    // ═══════════════════════════════════════════════════════════════════════
    vec3 deepTealBase = uBase * 0.68;
    vec3 baseLayer = mix(uBase, deepTealBase, smoothstep(0.02, 0.24, uv.y));

    vec3 dCyanBody  = vec3(0.002, 0.240, 0.310);
    vec3 dCyanCrest = vec3(0.030, 0.840, 0.960);
    vec3 dPearlTop  = vec3(0.420, 0.390, 0.370);

    vec3 dEmberBody = vec3(0.440, 0.024, 0.002);
    vec3 dEmberPeak = vec3(0.920, 0.095, 0.010);

    vec2 copyOffset = mix(
      vec2(pVert.x * 1.55, (pVert.y - 0.08) * 1.75),
      vec2(p.x * 1.15, (p.y - 0.12) * 1.85),
      isLand
    );
    float copyGuard = 1.0 - mix(0.40, 0.38, isLand) * exp(-dot(copyOffset, copyOffset) * 2.8);

    float rawCyan = clamp(
      ((ridgeSharp * 0.95 + ridgeInner * 0.58) * pCyanMix + pCyanBody * 0.70 + valleyTealGlow * 0.55)
      * uIntensity * bottomBleed * copyGuard,
      0.0,
      0.92
    );

    float rawEmber = clamp(
      (pEmberMask * 0.74 + pEmberRidge * 0.88 + ridgeSharp * 0.35 * (1.0 - pCyanMix))
      * uIntensity * bottomBleed * copyGuard,
      0.0,
      0.86
    );

    float cyanAlpha  = pow(rawCyan, 1.45) * 0.95;
    float emberAlpha = pow(rawEmber, 1.45) * 0.90;

    vec3 spineColor = mix(dPearlTop, dCyanCrest, pCyanMix);
    vec3 cyanTint   = mix(dCyanBody, spineColor, clamp(ridgeSharp * 0.92 * flowShimmer + ridgeInner * 0.38, 0.0, 0.95));
    vec3 emberTint  = mix(dEmberBody, dEmberPeak, clamp(pEmberRidge * 0.85 + pEmberMask * 0.32, 0.0, 0.85));

    vec3 c = baseLayer;
    c = mix(c, cyanTint, cyanAlpha);
    c = mix(c, emberTint, emberAlpha);
    return c;
  } else {
    // ═══════════════════════════════════════════════════════════════════════
    // LIGHT MODE: Luminous porcelain #fafffe + clean, fresh turquoise & coral
    // waves (zero muddy gray/brown cross-overlap!)
    // ═══════════════════════════════════════════════════════════════════════
    vec3 lCyanSoft  = vec3(0.280, 0.840, 0.900); // Fresh luminous aqua (#92EEF4)
    vec3 lCyanCrest = vec3(0.012, 0.440, 0.510); // Crisp brand #0FA4AF turquoise ridge
    vec3 lEmberSoft = vec3(0.980, 0.460, 0.340); // Fresh luminous coral (#FFBA9F)
    vec3 lEmberCrest= vec3(0.708, 0.058, 0.012); // Crisp brand #DB360C terracotta ridge

    vec2 copyOffset = mix(
      vec2(pVert.x * 1.55, (pVert.y - 0.10) * 1.90),
      vec2(p.x * 1.25, (p.y - 0.14) * 2.05),
      isLand
    );
    float copyGuard = 1.0 - 0.44 * exp(-dot(copyOffset, copyOffset) * 3.0);
    float navContrast = 0.35 + 0.65 * smoothstep(0.99, 0.84, uv.y);

    float cyanWeight = clamp(
      ((ridgeSharp * 0.90 + ridgeInner * 0.52) * pCyanMix + pCyanBody * 0.62 + valleyTealGlow * 0.48)
      * uIntensity * bottomBleed * copyGuard * navContrast,
      0.0,
      0.66
    );

    float emberWeight = clamp(
      (pEmberMask * 0.56 + pEmberRidge * 0.72 + ridgeSharp * 0.30 * (1.0 - pCyanMix))
      * uIntensity * bottomBleed * copyGuard * navContrast,
      0.0,
      0.58
    );

    // Suppress muddy brown cross-mix: keep dominant hue clean at every pixel
    float domDiff = cyanWeight - emberWeight;
    float cleanCyan  = cyanWeight * smoothstep(-0.18, 0.16, domDiff);
    float cleanEmber = emberWeight * smoothstep(-0.18, 0.16, -domDiff);

    vec3 cyanTint  = mix(lCyanSoft,  lCyanCrest,  clamp(ridgeSharp * 0.82 * flowShimmer + ridgeInner * 0.28, 0.0, 0.82));
    vec3 emberTint = mix(lEmberSoft, lEmberCrest, clamp(pEmberRidge * 0.78 + pEmberMask * 0.25, 0.0, 0.78));

    vec3 c = uBase;
    c = mix(c, cyanTint, cleanCyan);
    c = mix(c, emberTint, cleanEmber);
    return c;
  }
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / max(uRes.y, 1.0);
  // Smooth transition: 0.0 on Portrait phones (h > w), 1.0 on Landscape laptops/desktops (w > h)
  float isLand = smoothstep(0.92, 1.15, aspect);

  vec2 p = vec2(
    (uv.x - 0.5) * 2.0 * mix(1.0, min(aspect, 2.2) * 0.62, 0.25),
    (uv.y - 0.5) * 2.0
  );

  float t = uTime * 0.28;

  // ── Round 3D Liquid GlassMorphism Cursor Lens + Border-Touch Balloon Pop ──
  vec2 ptrUv = vec2(uPointer.x * 0.5 + 0.5, -uPointer.y * 0.5 + 0.5);
  vec2 dPtrScreen = (uv - ptrUv) * vec2(aspect, 1.0);
  float ptrR = length(dPtrScreen);

  float lensRadius = 0.092;
  float act = uPointerActive;
  float isPopping = step(0.002, uPointerBurst);
  float bProg = clamp(1.0 - uPointerBurst, 0.0, 1.0);
  float bEase = 1.0 - pow(1.0 - bProg, 3.0);
  float bFade = pow(1.0 - bProg, 1.8) * isPopping;

  float effRadius = lensRadius * (1.0 + 0.52 * sin(min(bEase * 1.15, 1.0) * 1.57) * isPopping);
  vec2 normDisk = dPtrScreen / effRadius;
  float rNorm = length(normDisk);

  vec2 dShadow = (uv - (ptrUv - vec2(0.0, 0.013))) * vec2(aspect, 1.0);
  float rShadow = length(dShadow) / effRadius;
  float dropShadow = exp(-pow(max(rShadow - 0.86, 0.0) / 0.26, 2.0)) * smoothstep(0.86, 1.04, rNorm) * max(act, bFade * 0.6);

  float pulseWave = 0.0;
  vec2 pulseDisp = vec2(0.0);
  if (uPointerPulse > 0.002) {
    float pProg = clamp(1.0 - uPointerPulse, 0.0, 1.0);
    float pEase = 1.0 - pow(1.0 - pProg, 3.0);
    float pEnv = smoothstep(0.0, 0.12, pProg) * pow(1.0 - pProg, 1.9);
    float rippleR = mix(lensRadius * 0.85, 0.52, pEase);
    float dRipple = ptrR - rippleR;
    pulseWave = exp(-(dRipple * dRipple) / 0.0018) * pEnv * 0.62;
    pulseDisp = -normalize(dPtrScreen + vec2(0.0001)) * exp(-(dRipple * dRipple) / 0.0028) * pEnv * 0.055;
  }

  float popTear = isPopping > 0.5
    ? smoothstep(bEase * 1.18 - 0.16, bEase * 1.18 + 0.08, rNorm) * bFade
    : 1.0;
  float lensMask = smoothstep(1.005, 0.975, rNorm) * max(act, bFade) * popTear;
  vec3 finalColor;

  if (lensMask > 0.004) {
    float meniscusBend = pow(clamp(rNorm, 0.0, 1.0), 2.6);
    float lensStr = max(act, bFade);
    vec2 refractP = p - dPtrScreen * (0.30 + 0.62 * meniscusBend) * lensStr + pulseDisp;

    float blurTap = mix(0.022, 0.042, meniscusBend) * lensStr;
    float diag = blurTap * 0.707;
    vec3 frostedBg =
        evalAurora(refractP, uv, aspect, isLand, t) * 0.36
      + evalAurora(refractP + vec2( diag,  diag), uv, aspect, isLand, t) * 0.16
      + evalAurora(refractP + vec2(-diag,  diag), uv, aspect, isLand, t) * 0.16
      + evalAurora(refractP + vec2( diag, -diag), uv, aspect, isLand, t) * 0.16
      + evalAurora(refractP + vec2(-diag, -diag), uv, aspect, isLand, t) * 0.16;

    float topMeniscus = exp(-pow((rNorm - 0.85) / 0.16, 2.0)) * smoothstep(-0.20, 0.88, normDisk.y);
    float botMeniscus = exp(-pow((rNorm - 0.85) / 0.17, 2.0)) * smoothstep(-0.20, 0.88, -normDisk.y) * 0.75;
    float sideShade   = exp(-pow((rNorm - 0.84) / 0.18, 2.0)) * pow(abs(normDisk.x), 1.7);
    float centerDome  = smoothstep(0.0, 0.9, normDisk.y * 0.55 + 0.45) * (1.0 - rNorm * 0.35);

    float pxUnit = 1.0 / (min(uRes.x, uRes.y) * effRadius);
    float hairline = exp(-pow((rNorm - 0.985) / (pxUnit * 1.35), 2.0));

    vec3 bgCol = evalAurora(p + pulseDisp, uv, aspect, isLand, t);
    vec3 glassFace;

    if (uIsDark > 0.5) {
      vec3 darkGlassTint = vec3(0.035, 0.105, 0.130);
      glassFace = mix(frostedBg * 1.12, darkGlassTint, 0.07);
      glassFace += vec3(0.24, 0.42, 0.48) * (centerDome * 0.045);
      glassFace = mix(glassFace, glassFace * 0.78, sideShade * 0.34);
      glassFace = mix(glassFace, vec3(0.76, 0.92, 0.96), clamp(topMeniscus * 0.16 + botMeniscus * 0.10, 0.0, 0.22));
      glassFace = mix(glassFace, vec3(0.72, 0.90, 0.96), hairline * 0.24);
    } else {
      vec3 milkyGlass = vec3(0.92, 0.96, 0.98);
      glassFace = mix(frostedBg * 0.95, milkyGlass, 0.16 + centerDome * 0.12);
      glassFace = mix(glassFace, vec3(0.32, 0.44, 0.50), sideShade * 0.24);
      glassFace = mix(glassFace, vec3(1.00, 1.00, 1.00), clamp(topMeniscus * 0.62 + botMeniscus * 0.46, 0.0, 0.72));
      glassFace = mix(glassFace, vec3(0.42, 0.54, 0.60), hairline * 0.34);
    }

    finalColor = mix(bgCol, glassFace, lensMask);
  } else {
    vec2 gentlePull = -dPtrScreen * exp(-ptrR * ptrR * 6.0) * 0.14 * act + pulseDisp;
    finalColor = evalAurora(p + gentlePull, uv, aspect, isLand, t);
  }

  if (dropShadow > 0.002) {
    float shadowAmt = uIsDark > 0.5 ? 0.34 : 0.24;
    finalColor *= (1.0 - dropShadow * shadowAmt);
  }

  if (pulseWave > 0.002) {
    vec3 waveCol = uIsDark > 0.5 ? vec3(0.48, 0.86, 0.94) : vec3(0.02, 0.46, 0.54);
    finalColor = mix(finalColor, waveCol, clamp(pulseWave * 0.28, 0.0, 0.30));
  }

  if (uPointerBurst > 0.002 && ptrR > lensRadius * 0.65 && ptrR < lensRadius * 3.4) {
    float ang = atan(dPtrScreen.y, dPtrScreen.x);
    float splashMod = 0.014 * sin(ang * 7.0 + bEase * 3.2) + 0.009 * cos(ang * 11.0 - bEase * 2.5);
    float splashRingR = lensRadius * (0.96 + 1.18 * bEase) + splashMod * bEase;
    float dSplash = ptrR - splashRingR;
    float splashBand = exp(-(dSplash * dSplash) / 0.00028) * bFade;
    float splashMist = exp(-(dSplash * dSplash) / 0.0014) * bFade * 0.45;
    vec3 splashCol = uIsDark > 0.5 ? vec3(0.62, 0.94, 1.00) : vec3(0.02, 0.48, 0.56);
    finalColor = mix(finalColor, splashCol, clamp((splashBand * 0.55 + splashMist), 0.0, 0.65));
  }

  finalColor = clamp(finalColor, 0.0, 1.0);

  // Linear to sRGB conversion
  vec3 lo = finalColor * 12.92;
  vec3 hi = 1.055 * pow(finalColor, vec3(1.0 / 2.4)) - 0.055;
  vec3 srgb = mix(hi, lo, step(finalColor, vec3(0.0031308)));

  // Spatial dither to eliminate 8-bit gradient banding
  srgb += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

  gl_FragColor = vec4(clamp(srgb, 0.0, 1.0), 1.0);
}
`;
}
