/* Dados sobre el mapa, en una capa que el navegador puede animar sin repintar el tablero. */
(function () {
  'use strict';
  const art = {
    4: {
      outline: [
        [16, 2],
        [30, 25],
        [18, 30],
        [2, 25],
      ],
      facets: [
        [
          [16, 2],
          [18, 26],
          [2, 25],
        ],
        [
          [16, 2],
          [30, 25],
          [18, 26],
        ],
        [
          [2, 25],
          [18, 26],
          [30, 25],
          [18, 30],
        ],
      ],
      face: [15, 20],
    },
    6: {
      outline: [
        [3, 8],
        [20, 3],
        [29, 8],
        [29, 25],
        [21, 30],
        [3, 25],
      ],
      facets: [
        [
          [3, 8],
          [20, 3],
          [29, 8],
          [21, 13],
        ],
        [
          [3, 8],
          [21, 13],
          [21, 30],
          [3, 25],
        ],
        [
          [21, 13],
          [29, 8],
          [29, 25],
          [21, 30],
        ],
      ],
      face: [12, 20],
    },
    8: {
      outline: [
        [16, 1],
        [30, 16],
        [16, 31],
        [2, 16],
      ],
      facets: [
        [
          [16, 1],
          [16, 16],
          [2, 16],
        ],
        [
          [16, 1],
          [30, 16],
          [16, 16],
        ],
        [
          [2, 16],
          [16, 16],
          [16, 31],
        ],
        [
          [16, 16],
          [30, 16],
          [16, 31],
        ],
      ],
      face: [16, 16],
    },
    10: {
      outline: [
        [16, 1],
        [29, 12],
        [28, 22],
        [16, 31],
        [4, 22],
        [3, 12],
      ],
      facets: [
        [
          [16, 1],
          [7, 15],
          [3, 12],
          [4, 22],
        ],
        [
          [16, 1],
          [25, 15],
          [16, 26],
          [7, 15],
        ],
        [
          [16, 1],
          [29, 12],
          [28, 22],
          [25, 15],
        ],
        [
          [4, 22],
          [7, 15],
          [16, 26],
          [16, 31],
        ],
        [
          [16, 26],
          [25, 15],
          [28, 22],
          [16, 31],
        ],
      ],
      face: [16, 15],
    },
    12: {
      outline: [
        [10, 2],
        [22, 2],
        [30, 11],
        [30, 22],
        [21, 30],
        [11, 30],
        [2, 22],
        [2, 11],
      ],
      facets: [
        [
          [10, 2],
          [22, 2],
          [16, 7],
          [7, 14],
          [2, 11],
        ],
        [
          [16, 7],
          [25, 14],
          [22, 24],
          [10, 24],
          [7, 14],
        ],
        [
          [22, 2],
          [30, 11],
          [30, 22],
          [25, 14],
          [16, 7],
        ],
        [
          [2, 11],
          [7, 14],
          [10, 24],
          [11, 30],
          [2, 22],
        ],
        [
          [10, 24],
          [22, 24],
          [30, 22],
          [21, 30],
          [11, 30],
        ],
      ],
      face: [16, 17],
    },
    20: {
      outline: [
        [16, 1],
        [29, 8],
        [29, 24],
        [16, 31],
        [3, 24],
        [3, 8],
      ],
      facets: [
        [
          [16, 1],
          [7, 12],
          [3, 8],
        ],
        [
          [7, 12],
          [25, 12],
          [16, 26],
        ],
        [
          [16, 1],
          [29, 8],
          [25, 12],
        ],
        [
          [3, 8],
          [7, 12],
          [3, 24],
        ],
        [
          [3, 24],
          [7, 12],
          [16, 26],
        ],
        [
          [25, 12],
          [29, 24],
          [16, 26],
        ],
        [
          [7, 12],
          [16, 1],
          [25, 12],
        ],
        [
          [3, 24],
          [16, 26],
          [16, 31],
        ],
        [
          [16, 26],
          [29, 24],
          [16, 31],
        ],
        [
          [29, 8],
          [29, 24],
          [25, 12],
        ],
      ],
      face: [16, 17],
    },
  };
  const palettes = {
    clean: [
      '#5cabad',
      '#357c83',
      '#205058',
      '#37737b',
      '#235e67',
      '#19414b',
      '#78c5c1',
      '#245864',
      '#163943',
      '#30656d',
    ],
    pixel: [
      '#d09b52',
      '#90512d',
      '#5b342b',
      '#a06034',
      '#754027',
      '#56312a',
      '#f7bf66',
      '#673a2a',
      '#4a2a24',
      '#75412c',
    ],
  };
  function paint(die, style) {
    const canvas = document.createElement('canvas'),
      pixel = style === 'pixel',
      size = pixel ? 32 : 96;
    canvas.className = 'board-die-' + style;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const path = points => {
      ctx.beginPath();
      for (const [i, [x, y]] of points.entries()) {
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
    };
    const { outline, facets, face } = art[die.die];
    ctx.scale(size / 32, size / 32);
    for (const [i, points] of facets.entries()) {
      path(points);
      ctx.fillStyle = palettes[style][i];
      ctx.fill();
      ctx.lineWidth = pixel ? 0.65 : 0.4;
      ctx.strokeStyle = pixel ? '#482522' : '#163f46';
      ctx.stroke();
    }
    path(outline);
    ctx.strokeStyle = pixel ? '#301e1d' : '#09272f';
    ctx.lineWidth = pixel ? 1.35 : 1.1;
    ctx.stroke();
    if (pixel) {
      // Elimina los bordes semitransparentes antes de ampliar el sprite.
      const sprite = ctx.getImageData(0, 0, size, size);
      for (let i = 3; i < sprite.data.length; i += 4) sprite.data[i] = sprite.data[i] >= 135 ? 255 : 0;
      ctx.putImageData(sprite, 0, 0);
    }
    const label = die.percentile ? String(die.v).padStart(2, '0') : String(die.v);
    ctx.font = `bold ${label.length > 1 ? 11 : 13}px ${pixel ? 'monospace' : 'system-ui'}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#161917';
    ctx.strokeText(label, ...face);
    ctx.fillStyle = pixel ? '#fff2c9' : '#f4fffb';
    ctx.fillText(label, ...face);
    return canvas;
  }

  function tumble(el, shadow, d) {
    const frames = [
      [0, 1, 1, 1, 1],
      [0.27, 0.54, 0, 0.64, -0.6],
      [0.45, 0.3, 0.48, 0.36, 0.71],
      [0.62, 0.17, 0, 0.18, -0.45],
      [0.74, 0.08, 0.19, 0.09, 0.4],
      [0.87, 0.03, 0, 0.03, -0.16],
      [1, 0, 0, 0, 0],
    ];
    const flight = el.animate(
      frames.map(([offset, travel, lift, turn, tilt]) => ({
        offset,
        transform: `translate(${travel * d.travel}px, ${-lift * d.height - travel * 36}px) rotate(${turn * d.turn + d.rest}deg) rotateX(${tilt * d.tilt}deg) rotateY(${-tilt * d.tilt * 0.7}deg)`,
      })),
      { duration: d.duration },
    );
    shadow.animate(
      frames.map(([offset, travel, lift]) => ({
        offset,
        transform: `translate(${travel * d.travel}px, ${-travel * 36}px) scale(${1 - lift * 0.36})`,
        opacity: 1 - lift * 0.66,
      })),
      { duration: d.duration },
    );
    return flight;
  }

  function throwDice(layer, ev, plan, { reduced, anchor, token, position, onLand }) {
    const group = document.createElement('div');
    group.className = 'board-dice-throw';
    group.dataset.event = ev.id;
    group.dataset.settled = String(reduced);
    if (token) group.dataset.token = token;
    const cols = Math.min(4, plan.dice.length);
    group.style.setProperty('--dice-cols', cols);
    const flights = [];
    for (const d of plan.dice) {
      const slot = document.createElement('div'),
        shadow = document.createElement('span'),
        die = document.createElement('div');
      slot.className = 'board-die-slot';
      slot.style.translate = `${d.x}px ${d.y}px`;
      die.className = 'board-die';
      die.style.transform = `rotate(${d.rest}deg)`;
      die.dataset.die = d.die;
      die.dataset.face = d.v;
      slot.dataset.dropped = String(d.dropped === true);
      shadow.className = 'board-die-shadow';
      die.append(paint(d, 'clean'), paint(d, 'pixel'));
      slot.append(shadow, die);
      group.append(slot);
      if (!reduced) flights.push([die, shadow, d]);
    }
    if (plan.extra) {
      const chip = document.createElement('span');
      chip.className = 'board-dice-extra';
      chip.textContent = '+' + plan.extra;
      group.append(chip);
    }
    layer.append(group);
    position(group, anchor);
    if (!reduced) {
      const animations = flights.map(args => tumble(...args));
      Promise.all(animations.map(a => a.finished)).then(
        () => {
          if (!group.isConnected) return;
          group.dataset.settled = 'true';
          onLand();
        },
        () => {},
      );
    }
    const duration = reduced ? 0 : plan.duration;
    const fade = group.animate([{ opacity: 1 }, { opacity: 0 }], { delay: duration + 1500, duration: 420 });
    fade.onfinish = () => group.remove();
    return group;
  }

  window.BoardDice = { throwDice };
})();
