/**
 * Iconic Live-Typing Parametric Code Stream (matches the terminal aesthetic in the reference video)
 */

const SOURCE_LINES = [
  'def build_paper_wrapper(points, theme, layers=2):',
  '    for layer, (corners, turn, gap) in enumerate([(5, 0.18, 0.0), (6, 0.72, 0.10)]):',
  '        a = np.linspace(0, TAU, 168, endpoint=False)[:, None]',
  '        s = np.linspace(0, 1, 68)[None, :]',
  '        wedge = np.abs(((a / TAU * corners + turn) % 1.0) * 2 - 1)',
  '        q = s * (0.86 + (0.24 - 0.04 * layer) * wedge ** 1.18)',
  '        fold = np.sin(a * corners * 3 + 1.4 * layer) + 0.5 * np.sin(a * corners * 5 + 2.0)',
  '        r = np.interp(q, STOPS, RADII) + gap * smoothstep(0.2, 0.82, q)',
  '        y = np.interp(q, STOPS, HEIGHTS) - 0.12 * layer * smoothstep(0.3, 0.72, q)',
  '        grid = np.stack([r * np.sin(a), y, r * np.cos(a)], axis=-1)',
  '        tone = 0.22 + 0.42 * smoothstep(0.18, 0.95, s) + 0.26 * np.exp(-((q - 0.26) / 0.09) ** 2)',
  '        color = mix(theme.PAPER_DARK, theme.PAPER_LIGHT, np.clip(tone, 0, 1))',
  '        color = mix(color, theme.PAPER_RIM, 0.78 * smoothstep(0.955, 0.995, s))',
  '        points.add_grid(grid, sheet_normals(grid), color, group=PAPER)',
  '',
  'def build_rose_points(points, axis, light, dark, spin, size):',
  '    frame = flower_frame(axis, spin)',
  '    origin = DOME_CENTER + axis * 1.56',
  '    petals = 19',
  '    for k in range(petals):',
  '        q = k / (petals - 1)',
  '        reach = size * (0.88 + 0.30 * q)',
  '        span = 1.50 - 0.52 * q',
  '        s = np.linspace(0.22, 1.0, 12)[:, None]',
  '        u = np.linspace(-1.0, 1.0, 15)[None, :]',
  '        lean = math.radians(14 + 66 * q ** 1.12)',
  '        curl = 0.54 * q * smoothstep(0.58, 1.0, s)',
  '        edge = 1.0 - 0.22 * np.abs(u) ** 2.0',
  '        radius = 0.045 + 0.095 * q + reach * s * edge * math.sin(lean) + 0.11 * curl',
  '        height = reach * s * edge * math.cos(lean) * (1.0 - 0.14 * q) - 0.12 * curl',
  '        angle = GOLDEN * k + u * span',
  '        local = np.stack([radius * np.cos(angle), height, radius * np.sin(angle)], axis=-1)',
  '        pos = origin + local @ frame',
  '        tone = smoothstep(0.05, 1.0, s) * (0.42 + 0.58 * q) + 0.24 * smoothstep(0.76, 1.0, s)',
  '        color = mix(dark, light, np.clip(tone, 0, 1))',
  '        points.add_grid(pos, sheet_normals(pos), color, group=ROSE)',
  '',
  'def build_stargazer_lily(points, axis, spin, scale, theme):',
  '    frame = flower_frame(axis, spin)',
  '    for petal in range(6):',
  '        width = scale * (0.42 if petal % 2 == 0 else 0.35) * np.sin(s ** 0.72 * PI)',
  '        arch = scale * (0.32 * np.sin(s * PI * 0.88) - 0.36 * smoothstep(0.55, 1.0, s) ** 1.65)',
  '        color = mix(theme.LILY_BODY, theme.LILY_EDGE, smoothstep(0.58, 0.90, np.abs(u)))',
  '        color = mix(color, theme.LILY_MIDRIB, np.exp(-(u / 0.24) ** 2) * 0.78)',
  '        color = apply_crimson_speckles(color, s, u, seed=petal)',
  '        points.add_grid(transform(frame, petal, width, arch), color, group=LILY)',
  '    add_golden_stamens(points, frame, count=6, anther_color=theme.ANTHER)',
  '',
  'def animate_morpho_butterfly(t, wing_side, span):',
  '    flap = math.sin(t * 9.2) * 0.82 + 0.16',
  '    orbit = vec3(math.sin(t * 0.56) * 2.15, 1.55 + math.sin(t * 0.76) * 0.92, math.cos(t * 0.48) * 2.05)',
  '    return align_tangent(orbit, hinge_wings(wing_side, span, flap))',
];

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightPython(line) {
  const escaped = escapeHtml(line);
  return escaped
    .replace(/\b(def|for|in|if|else|return|range|enumerate)\b/g, '<span class="kw">$1</span>')
    .replace(/\b(np|math|smoothstep|mix|flower_frame|sheet_normals|apply_crimson_speckles|add_golden_stamens|align_tangent|hinge_wings|vec3)\b/g, '<span class="fn">$1</span>')
    .replace(/\b(TAU|PI|GOLDEN|DOME_CENTER|STOPS|RADII|HEIGHTS|PAPER|ROSE|LILY|PAPER_DARK|PAPER_LIGHT|PAPER_RIM|LILY_BODY|LILY_EDGE|LILY_MIDRIB|ANTHER)\b/g, '<span class="cn">$1</span>')
    .replace(/\b(\d+\.\d+|\d+)\b/g, '<span class="num">$1</span>');
}

export class CodeStream {
  constructor(containerEl) {
    this.el = containerEl;
    this.lineIdx = 0;
    this.charIdx = 0;
    this.baseLineNumber = 238;
    this.visibleLines = [];
    this.maxVisible = 6;
    this.accum = 0;
    this.speed = 62; // chars per second
    this.paused = false;
  }

  reset() {
    this.lineIdx = 0;
    this.charIdx = 0;
    this.visibleLines = [];
    this.accum = 0;
    this._render();
  }

  update(dt) {
    if (this.paused || !this.el) return;
    this.accum += dt * this.speed;
    let changed = false;

    while (this.accum >= 1) {
      this.accum -= 1;
      const fullLine = SOURCE_LINES[this.lineIdx % SOURCE_LINES.length];
      if (this.charIdx < fullLine.length) {
        this.charIdx++;
        changed = true;
      } else {
        this.visibleLines.push({
          num: this.baseLineNumber + (this.lineIdx % SOURCE_LINES.length),
          text: fullLine,
        });
        if (this.visibleLines.length > this.maxVisible - 1) {
          this.visibleLines.shift();
        }
        this.lineIdx++;
        this.charIdx = 0;
        changed = true;
      }
    }

    if (changed) this._render();
  }

  _render() {
    const currentFull = SOURCE_LINES[this.lineIdx % SOURCE_LINES.length];
    const currentPart = currentFull.slice(0, this.charIdx);
    const currentNum = this.baseLineNumber + (this.lineIdx % SOURCE_LINES.length);

    let html = '';
    for (let i = 0; i < this.visibleLines.length; i++) {
      const item = this.visibleLines[i];
      html += `<div class="code-line"><span class="ln">${item.num}</span><span class="src">${highlightPython(item.text)}</span></div>`;
    }
    html += `<div class="code-line active"><span class="ln">${currentNum}</span><span class="src">${highlightPython(currentPart)}<span class="cursor"></span></span></div>`;
    this.el.innerHTML = html;
  }
}
