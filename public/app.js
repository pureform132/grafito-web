/* =====================================================================
   GRAFITO · landing interactions
   Sin dependencias. Todo se degrada sin JS y respeta reduce-motion.
   ===================================================================== */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  /* ---------------------------------------------------------------- */
  /* Navegación                                                       */
  /* ---------------------------------------------------------------- */
  const nav = document.querySelector('[data-nav]');
  const navToggle = document.querySelector('[data-nav-toggle]');
  const onScrollNav = () => nav?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  navToggle?.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  });
  nav?.querySelectorAll('.site-nav__links a').forEach((link) =>
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      navToggle?.setAttribute('aria-expanded', 'false');
    }),
  );

  /* ---------------------------------------------------------------- */
  /* Aparición al hacer scroll                                        */
  /* ---------------------------------------------------------------- */
  const revealTargets = document.querySelectorAll(
    '.section-head, .feature-row, .more-card, .local__copy, .local__diagram, .download-card, .download-links, .faq, .demo',
  );
  if (!reduceMotion && 'IntersectionObserver' in window) {
    revealTargets.forEach((element, index) => {
      element.classList.add('reveal');
      element.style.transitionDelay = `${Math.min(140, (index % 4) * 55)}ms`;
    });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px' },
    );
    revealTargets.forEach((element) => observer.observe(element));
  }

  /* ---------------------------------------------------------------- */
  /* Hero: cursor que toca cosas reales                                */
  /* ---------------------------------------------------------------- */
  const stage = document.querySelector('[data-hero-stage]');
  const cursor = document.querySelector('[data-cursor]');
  const ring = document.querySelector('[data-click]');
  const note = document.querySelector('[data-float="note"]');
  const comment = document.querySelector('[data-float="comment"]');
  const reply = document.querySelector('[data-reply]');
  const boldBtn = document.querySelector('[data-hero-target="toolbar-b"]');
  const noteText = note?.querySelector('p');

  if (stage && cursor && note && comment && boldBtn && noteText) {
    const pointOf = (element) => {
      const stageRect = stage.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return { x: rect.left - stageRect.left + rect.width / 2, y: rect.top - stageRect.top + rect.height / 2 };
    };
    const moveTo = (element) => {
      const point = pointOf(element);
      cursor.style.transform = `translate(${point.x}px, ${point.y}px)`;
    };
    const clickAt = (element) => {
      const point = pointOf(element);
      ring.style.left = `${point.x - 13}px`;
      ring.style.top = `${point.y - 13}px`;
      ring.classList.remove('is-on');
      void ring.offsetWidth;
      ring.classList.add('is-on');
    };

    const resetHero = () => {
      reply.hidden = true;
      comment.classList.remove('is-on');
      note.classList.remove('is-on');
      boldBtn.classList.remove('is-on');
      noteText.classList.remove('is-bold');
      cursor.classList.remove('is-visible');
    };

    const heroLoop = async () => {
      resetHero();
      if (reduceMotion) {
        note.classList.add('is-on');
        comment.classList.add('is-on');
        reply.hidden = false;
        boldBtn.classList.add('is-on');
        noteText.classList.add('is-bold');
        return;
      }
      while (true) {
        await wait(350);
        cursor.classList.add('is-visible');
        note.classList.add('is-on');
        await wait(450);
        moveTo(boldBtn);
        await wait(1000);
        clickAt(boldBtn);
        boldBtn.classList.add('is-on');
        noteText.classList.add('is-bold');
        await wait(850);
        moveTo(note);
        await wait(900);
        clickAt(note);
        await wait(300);
        moveTo(comment);
        comment.classList.add('is-on');
        await wait(950);
        clickAt(comment);
        await wait(280);
        reply.hidden = false;
        await wait(1900);
        resetHero();
        await wait(1300);
      }
    };
    void heroLoop();
  }

  /* ---------------------------------------------------------------- */
  /* Parallax suave del hero                                          */
  /* ---------------------------------------------------------------- */
  const heroStage = document.querySelector('.hero__stage');
  if (heroStage && !reduceMotion && window.matchMedia('(min-width: 900px)').matches) {
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          heroStage.style.transform = `translateY(${Math.min(46, window.scrollY * 0.06)}px)`;
          ticking = false;
        });
      },
      { passive: true },
    );
  }

  /* ---------------------------------------------------------------- */
  /* Tour con scroll pegajoso                                         */
  /* ---------------------------------------------------------------- */
  const tour = document.querySelector('.tour');
  if (tour) {
    const steps = [...tour.querySelectorAll('[data-tour-step]')];
    const shots = [...tour.querySelectorAll('[data-tour-shot]')];
    const title = tour.querySelector('[data-tour-title]');
    const titles = ['Bienvenido a GRAFITO', 'Tareas de la semana', 'Biblioteca', 'Ideas al vuelo', 'Comentarios'];
    let active = -1;
    const updateTour = () => {
      const rect = tour.getBoundingClientRect();
      const total = tour.offsetHeight - window.innerHeight;
      const progress = clamp(-rect.top / Math.max(1, total), 0, 0.999);
      const index = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      if (index === active) return;
      active = index;
      steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
      shots.forEach((shot, i) => shot.classList.toggle('is-active', i === index));
      if (title) title.textContent = titles[index] || titles[0];
    };
    updateTour();
    window.addEventListener('scroll', updateTour, { passive: true });
    window.addEventListener('resize', updateTour);
  }

  /* ---------------------------------------------------------------- */
  /* Demo: base de datos                                              */
  /* ---------------------------------------------------------------- */
  const demo = document.querySelector('[data-demo]');
  if (demo) {
    const STATUS = {
      todo: { label: 'Por hacer', cls: 'todo' },
      doing: { label: 'En curso', cls: 'doing' },
      done: { label: 'Hecho', cls: 'done' },
    };
    const rows = [
      { id: 'r1', title: 'Diseñar la portada', status: 'doing', effort: 3 },
      { id: 'r2', title: 'Escribir el README', status: 'done', effort: 2 },
      { id: 'r3', title: 'Grabar el demo', status: 'todo', effort: 5 },
      { id: 'r4', title: 'Publicar la web', status: 'done', effort: 1 },
    ];
    const tbody = demo.querySelector('[data-db-rows]');
    const board = demo.querySelector('[data-db-board]');
    const chart = demo.querySelector('[data-db-chart]');
    const aggregate = demo.querySelector('[data-db-aggregate]');
    const count = demo.querySelector('[data-db-count]');

    const statusOptions = (selected) =>
      Object.entries(STATUS)
        .map(([id, meta]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${meta.label}</option>`)
        .join('');

    const renderTable = () => {
      tbody.innerHTML = rows
        .map(
          (row, index) => `
          <tr data-row="${row.id}">
            <td class="demo-table__num">${index + 1}</td>
            <td><input class="demo-task" data-field="title" value="${escapeHtml(row.title)}" aria-label="Tarea ${index + 1}" maxlength="60" /></td>
            <td><select class="demo-select" data-field="status" aria-label="Estado de ${escapeHtml(row.title)}">
              ${statusOptions(row.status)}
            </select></td>
            <td><input class="demo-effort" data-field="effort" type="number" min="0" max="99" step="1" value="${row.effort}" aria-label="Esfuerzo de ${escapeHtml(row.title)}" /></td>
            <td class="demo-formula-cell" data-formula>${row.effort * 2}</td>
          </tr>`,
        )
        .join('');
    };

    const renderBoard = () => {
      board.innerHTML = Object.entries(STATUS)
        .map(([statusId, meta]) => {
          const items = rows.filter((row) => row.status === statusId);
          return `
            <div class="demo-board__col">
              <div class="demo-board__head">
                <span class="demo-status demo-status--${meta.cls}">${meta.label}</span>
                <span class="demo-board__count mono">${items.length}</span>
              </div>
              ${items
                .map(
                  (row) => `
                  <div class="demo-board__card">
                    ${escapeHtml(row.title)}
                    <div class="demo-board__card-meta"><span>×2 = ${row.effort * 2}</span><span>${row.effort} h</span></div>
                  </div>`,
                )
                .join('')}
              ${items.length === 0 ? '<div class="demo-board__empty">Arrastra una tarea aquí</div>' : ''}
            </div>`;
        })
        .join('');
    };

    const renderChart = () => {
      const totals = Object.keys(STATUS).map((statusId) => ({
        statusId,
        sum: rows.filter((row) => row.status === statusId).reduce((total, row) => total + row.effort, 0),
      }));
      const max = Math.max(1, ...totals.map((entry) => entry.sum));
      chart.innerHTML = `
        <div class="demo-chart__axis">
          ${totals
            .map(
              (entry) => `
              <div class="demo-chart__row">
                <span class="demo-chart__label">${STATUS[entry.statusId].label}</span>
                <span class="demo-chart__track"><span class="demo-chart__bar" data-bar="${entry.sum}" style="width:0"></span></span>
                <span class="demo-chart__value">${entry.sum}</span>
              </div>`,
            )
            .join('')}
        </div>
        <p class="demo-chart__caption">Suma de esfuerzo por estado · máximo ${max}</p>`;
      requestAnimationFrame(() => {
        chart.querySelectorAll('[data-bar]').forEach((bar) => {
          bar.style.width = `${(Number(bar.dataset.bar) / max) * 100}%`;
        });
      });
    };

    const renderSummary = () => {
      const total = rows.reduce((sum, row) => sum + row.effort, 0);
      const done = rows.filter((row) => row.status === 'done').length;
      aggregate.textContent = `Σ esfuerzo ${total} · ${done}/${rows.length} hechas`;
      count.textContent = `${rows.length} registros`;
    };

    const renderAll = () => {
      renderTable();
      renderBoard();
      renderChart();
      renderSummary();
    };

    tbody.addEventListener('input', (event) => {
      const target = event.target;
      const rowEl = target.closest('[data-row]');
      if (!rowEl) return;
      const row = rows.find((entry) => entry.id === rowEl.dataset.row);
      if (!row) return;
      if (target.matches('[data-field="title"]')) {
        row.title = target.value;
      } else if (target.matches('[data-field="effort"]')) {
        const next = clamp(Number(target.value) || 0, 0, 99);
        row.effort = next;
        rowEl.querySelector('[data-formula]').textContent = String(next * 2);
        renderSummary();
        renderBoard();
        renderChart();
      }
    });

    tbody.addEventListener('change', (event) => {
      const target = event.target;
      if (!target.matches('[data-field="status"]')) return;
      const rowEl = target.closest('[data-row]');
      const row = rows.find((entry) => entry.id === rowEl?.dataset.row);
      if (!row) return;
      row.status = target.value;
      renderBoard();
      renderChart();
      renderSummary();
    });

    demo.querySelector('[data-db-add]')?.addEventListener('click', () => {
      rows.push({ id: `r${Date.now()}`, title: 'Nueva tarea', status: 'todo', effort: 1 });
      renderAll();
      const last = tbody.querySelector('tr:last-child .demo-task');
      last?.focus();
      last?.select();
    });

    demo.querySelectorAll('[data-db-view]').forEach((button) => {
      button.addEventListener('click', () => {
        const view = button.dataset.dbView;
        demo.querySelectorAll('[data-db-view]').forEach((entry) => {
          const active = entry === button;
          entry.classList.toggle('is-active', active);
          entry.setAttribute('aria-selected', String(active));
        });
        demo.querySelectorAll('[data-db-panel]').forEach((panel) => {
          panel.classList.toggle('is-active', panel.dataset.dbPanel === view);
        });
        if (view === 'board') renderBoard();
        if (view === 'chart') renderChart();
      });
    });

    renderAll();
  }

  /* ---------------------------------------------------------------- */
  /* Demo: pestañas superiores                                        */
  /* ---------------------------------------------------------------- */
  if (demo) {
    demo.querySelectorAll('[data-demo-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        const tab = button.dataset.demoTab;
        demo.querySelectorAll('[data-demo-tab]').forEach((entry) => {
          const active = entry === button;
          entry.classList.toggle('is-active', active);
          entry.setAttribute('aria-selected', String(active));
        });
        demo.querySelectorAll('[data-demo-panel]').forEach((panel) => {
          panel.classList.toggle('is-active', panel.dataset.demoPanel === tab);
        });
        // Las conexiones se dibujan con medidas reales: al mostrar el panel
        // hay que recalcularlas.
        if (tab === 'canvas') window.dispatchEvent(new Event('resize'));
      });
    });
  }

  /* ---------------------------------------------------------------- */
  /* Demo: lienzo                                                     */
  /* ---------------------------------------------------------------- */
  const canvasArea = document.querySelector('[data-canvas-area]');
  if (canvasArea) {
    const edgesSvg = document.querySelector('[data-canvas-edges]');
    const wheel = document.querySelector('[data-canvas-wheel]');
    const wheelInner = wheel.querySelector('.demo-canvas__wheel-inner');
    const wheelKnob = wheel.querySelector('.demo-canvas__wheel-knob');
    const connectBtn = document.querySelector('[data-canvas-connect-mode]');
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const nodes = [
      { id: 'n1', kind: 'note', x: 4, y: 12, w: 150, h: 104, hue: 47, text: 'Ideas para la portada' },
      { id: 'n2', kind: 'note', x: 38, y: 6, w: 150, h: 104, hue: 152, text: 'Capturas reales, cero mockups' },
      { id: 'n3', kind: 'note', x: 20, y: 56, w: 150, h: 104, hue: 212, text: 'Conectar con el archivo' },
      {
        id: 'f1',
        kind: 'file',
        x: 68,
        y: 42,
        w: 116,
        h: 124,
        name: 'brief-grafito.pdf',
        ext: 'pdf',
        meta: 'PDF · 471 KB',
      },
    ];
    const edges = [
      { from: 'n1', to: 'n2' },
      { from: 'n2', to: 'n3' },
      { from: 'n3', to: 'f1' },
    ];
    let selectedId = 'n1';
    let connectArmed = false;
    let connectSource = null;
    let currentHue = 47;

    const paletteOf = (hue) => ({
      bg: `hsl(${hue} 78% 81%)`,
      border: `hsl(${hue} 42% 55%)`,
    });

    const nodeEl = (id) => canvasArea.querySelector(`.mini-node[data-node-id="${id}"]`);

    const fileGlyph = `
      <svg class="mini-file__glyph" viewBox="0 0 64 80" aria-hidden="true">
        <path d="M8 2h32l16 16v58a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#b5482f"/>
        <path d="M40 2l16 16H40z" fill="#8e3520"/>
        <path d="M15 36h34M15 45h34M15 54h34M15 63h23" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".94"/>
        <text x="32" y="75" text-anchor="middle" fill="#fff" font-size="7.5" font-weight="700" font-family="JetBrains Mono, monospace">PDF</text>
      </svg>`;

    const drawEdges = (temp) => {
      const width = canvasArea.clientWidth;
      const height = canvasArea.clientHeight;
      edgesSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      const paths = edges
        .map((edge) => {
          const from = nodeEl(edge.from);
          const to = nodeEl(edge.to);
          if (!from || !to) return '';
          const x1 = from.offsetLeft + from.offsetWidth;
          const y1 = from.offsetTop + from.offsetHeight / 2;
          const x2 = to.offsetLeft;
          const y2 = to.offsetTop + to.offsetHeight / 2;
          const dx = Math.max(34, Math.abs(x2 - x1) * 0.42);
          return `<path class="mini-edge" d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" fill="none" stroke="#78736a" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#mini-arrow)"/>`;
        })
        .join('');
      edgesSvg.innerHTML = `
        <defs>
          <marker id="mini-arrow" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" refX="6.5" refY="4" orient="auto">
            <path d="M0 0l7 4-7 4z" fill="#78736a"/>
          </marker>
        </defs>
        ${paths}
        ${temp || ''}`;
    };

    const applyHue = (hue) => {
      currentHue = hue;
      const palette = paletteOf(hue);
      wheelInner.style.background = palette.bg;
      wheelKnob.style.transform = `rotate(${hue}deg)`;
      wheel.setAttribute('aria-valuenow', String(hue));
      const selected = nodes.find((node) => node.id === selectedId);
      if (selected && selected.kind === 'note') {
        selected.hue = hue;
        const element = nodeEl(selected.id);
        if (element) {
          element.style.background = palette.bg;
          element.style.borderColor = palette.border;
        }
      }
    };

    const selectNode = (id) => {
      selectedId = id;
      canvasArea.querySelectorAll('.mini-node').forEach((element) => {
        element.classList.toggle('is-selected', element.dataset.nodeId === id);
      });
      const selected = nodes.find((node) => node.id === id);
      if (selected?.kind === 'note') applyHue(selected.hue);
    };

    const addEdge = (from, to) => {
      if (from === to) return;
      if (edges.some((edge) => (edge.from === from && edge.to === to) || (edge.from === to && edge.to === from))) return;
      edges.push({ from, to });
      drawEdges();
    };

    const beginConnect = (event, node) => {
      event.preventDefault();
      event.stopPropagation();
      const temp = document.createElementNS(SVG_NS, 'path');
      temp.setAttribute('fill', 'none');
      temp.setAttribute('stroke', '#1c1b18');
      temp.setAttribute('stroke-width', '1.6');
      temp.setAttribute('stroke-dasharray', '4 4');
      const source = nodeEl(node.id);
      const onMove = (moveEvent) => {
        const rect = canvasArea.getBoundingClientRect();
        const x1 = source.offsetLeft + source.offsetWidth;
        const y1 = source.offsetTop + source.offsetHeight / 2;
        const x2 = moveEvent.clientX - rect.left;
        const y2 = moveEvent.clientY - rect.top;
        const dx = Math.max(30, Math.abs(x2 - x1) * 0.4);
        temp.setAttribute('d', `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`);
        drawEdges(temp.outerHTML);
      };
      const onUp = (upEvent) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        const target = document.elementFromPoint(upEvent.clientX, upEvent.clientY)?.closest('.mini-node');
        drawEdges();
        if (target?.dataset.nodeId) addEdge(node.id, target.dataset.nodeId);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, { once: true });
    };

    const beginDrag = (event, node) => {
      if (event.button !== 0) return;
      if (event.target.closest('textarea, button, .mini-node__port')) return;
      event.preventDefault();
      selectNode(node.id);
      if (connectArmed) {
        if (!connectSource) {
          connectSource = node.id;
          canvasArea.querySelectorAll('.mini-node').forEach((el) => el.classList.toggle('is-source', el.dataset.nodeId === node.id));
        } else {
          addEdge(connectSource, node.id);
          connectSource = null;
          canvasArea.querySelectorAll('.mini-node').forEach((el) => el.classList.remove('is-source'));
        }
        return;
      }
      const element = nodeEl(node.id);
      const rect = canvasArea.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const originX = node.x;
      const originY = node.y;
      const onMove = (moveEvent) => {
        node.x = clamp(originX + ((moveEvent.clientX - startX) / rect.width) * 100, 0, 100 - (node.w / rect.width) * 100);
        node.y = clamp(originY + ((moveEvent.clientY - startY) / rect.height) * 100, 0, 100 - (node.h / rect.height) * 100);
        element.style.left = `${node.x}%`;
        element.style.top = `${node.y}%`;
        drawEdges();
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, { once: true });
    };

    const renderCanvas = () => {
      canvasArea.querySelectorAll('.mini-node').forEach((element) => element.remove());
      for (const node of nodes) {
        const element = document.createElement('div');
        element.className = `mini-node mini-node--${node.kind}`;
        element.dataset.nodeId = node.id;
        element.style.left = `${node.x}%`;
        element.style.top = `${node.y}%`;
        element.style.width = `${node.w}px`;
        element.style.height = `${node.h}px`;
        if (node.kind === 'note') {
          const palette = paletteOf(node.hue);
          element.style.background = palette.bg;
          element.style.borderColor = palette.border;
          element.innerHTML = `
            <span class="mini-note__tape"></span>
            <textarea spellcheck="false" aria-label="Texto de la nota" placeholder="Escribe una idea…">${escapeHtml(node.text || '')}</textarea>
            <button class="mini-node__port" type="button" title="Arrastra para conectar" aria-label="Conectar nota"></button>
            <button class="mini-node__delete" type="button" title="Eliminar nota" aria-label="Eliminar nota"><svg class="icon"><use href="#i-x"/></svg></button>`;
        } else {
          element.innerHTML = `
            ${fileGlyph}
            <span class="mini-file__name">${escapeHtml(node.name)}</span>
            <span class="mini-file__meta">${escapeHtml(node.meta)}</span>
            <button class="mini-node__port" type="button" title="Arrastra para conectar" aria-label="Conectar archivo"></button>
            <button class="mini-node__delete" type="button" title="Eliminar archivo" aria-label="Eliminar archivo"><svg class="icon"><use href="#i-x"/></svg></button>`;
        }
        element.addEventListener('pointerdown', (event) => beginDrag(event, node));
        element.querySelector('.mini-node__port')?.addEventListener('pointerdown', (event) => beginConnect(event, node));
        element.querySelector('.mini-node__delete')?.addEventListener('click', (event) => {
          event.stopPropagation();
          const index = nodes.findIndex((entry) => entry.id === node.id);
          if (index >= 0) nodes.splice(index, 1);
          for (let i = edges.length - 1; i >= 0; i -= 1) {
            if (edges[i].from === node.id || edges[i].to === node.id) edges.splice(i, 1);
          }
          if (selectedId === node.id) selectedId = nodes[0]?.id || null;
          renderCanvas();
        });
        element.querySelector('textarea')?.addEventListener('input', (event) => {
          node.text = event.target.value;
        });
        canvasArea.appendChild(element);
      }
      drawEdges();
      if (selectedId) selectNode(selectedId);
    };

    const pickHue = (event) => {
      const rect = wheel.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      let hue = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
      if (hue < 0) hue += 360;
      applyHue(hue % 360);
    };
    wheel.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      try {
        wheel.setPointerCapture(event.pointerId);
      } catch {}
      pickHue(event);
    });
    wheel.addEventListener('pointermove', (event) => {
      if (event.buttons & 1) pickHue(event);
    });

    document.querySelector('[data-canvas-add]')?.addEventListener('click', () => {
      const id = `n${Date.now()}`;
      nodes.push({
        id,
        kind: 'note',
        x: 8 + Math.round(Math.random() * 46),
        y: 8 + Math.round(Math.random() * 42),
        w: 140,
        h: 96,
        hue: currentHue,
        text: '',
      });
      selectedId = id;
      renderCanvas();
      const created = nodeEl(id)?.querySelector('textarea');
      created?.focus();
    });

    connectBtn?.addEventListener('click', () => {
      connectArmed = !connectArmed;
      connectBtn.classList.toggle('is-armed', connectArmed);
      connectBtn.setAttribute('aria-pressed', String(connectArmed));
      if (!connectArmed) {
        connectSource = null;
        canvasArea.querySelectorAll('.mini-node').forEach((el) => el.classList.remove('is-source'));
      }
    });

    window.addEventListener('resize', drawEdges);
    renderCanvas();
  }
})();
