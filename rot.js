// The frame rots in 1 minute while its video plays (home.js calls rot). It stays rotten until the page loads again, also when
// the other video plays. The pictures load only after the click. Without them, the frame is only darker
const ROT_TIME = 60000;
const rotting = new Map(); // for each .video: the time it has rotted, and its canvas

/** The frame and its 8 rotten pictures, in the width that the browser chose for the frame. Tries again until all are there. */
async function rotPictures(box, whole) {
  for (let wait = 1000; ; wait = Math.min(2 * wait, 60000)) {
    try {
      await whole.decode();
      const end = whole.currentSrc.match(/-\d+\.webp$/)[0];
      const rotten = await Promise.all(box.dataset.rot.split(' ').map(async name => {
        const picture = Object.assign(new Image(), { src: name + end });
        await picture.decode();
        return picture;
      }));
      return { pictures: [whole, ...rotten], width: parseInt(end.slice(1)) };
    } catch { await new Promise(done => setTimeout(done, wait)); }
  }
}

/** The pixels of the frame (not of the opening) in the order in which they change: small flakes that grow, 1 group after the other.
 *  Group g is `list` from `starts[g]` to `starts[g + 1]`. */
const GROUPS = 64;
function flakes(width, height) {
  const table = Float32Array.from({ length: 4096 }, Math.random), soft = t => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j), at = (a, b) => table[(a & 63) + 64 * (b & 63)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  const size = 1880 / width, edge = Math.ceil(142 / size), pixels = [], values = [], count = new Uint32Array(1025);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (x === edge && y >= edge && y < height - edge) x = width - edge;
    const value = Math.floor(1023 * (.35 * noise(x * size / 60, y * size / 60) + .4 * noise(x * size / 13, y * size / 13) + .25 * noise(x * size / 5, y * size / 5)));
    pixels.push(y * width + x); values.push(value); count[value + 1]++;
  }
  for (let i = 1; i < 1025; i++) count[i] += count[i - 1];
  const list = new Uint32Array(pixels.length), next = count.slice();
  pixels.forEach((pixel, i) => { list[next[values[i]]++] = pixel; });
  return { list, starts: Array.from({ length: GROUPS + 1 }, (_, g) => Math.round(g / GROUPS * list.length)) };
}

async function rotCanvas(box, whole, state) {
  const { pictures, width } = await rotPictures(box, whole);
  const canvas = Object.assign(document.createElement('canvas'), { width, height: Math.round(width * whole.getAttribute('height') / whole.getAttribute('width')) });
  const pen = canvas.getContext('2d', { willReadFrequently: true }), { list, starts } = flakes(width, canvas.height);
  const read = picture => {
    pen.clearRect(0, 0, width, canvas.height);
    pen.drawImage(picture, 0, 0, width, canvas.height);
    return pen.getImageData(0, 0, width, canvas.height);
  };
  const SOFT = 5; // so many groups change at the same time, each one softly
  let step = -1, now, from, to, done;
  // The frame goes from 1 picture to the next flake by flake
  state.draw = () => {
    const at = state.time / ROT_TIME * (pictures.length - 1), i = Math.min(pictures.length - 2, Math.floor(at));
    if (i !== step) {
      if (i === step + 1 && to) { from = to; now.data.set(from); } else { now = read(pictures[i]); from = now.data.slice(); }
      to = read(pictures[i + 1]).data; done = 0; step = i;
    }
    const place = (at - i) * (GROUPS + SOFT);
    for (let g = done; g < Math.min(GROUPS, place); g++) {
      const part = Math.min(1, (place - g) / SOFT);
      for (let k = starts[g]; k < starts[g + 1]; k++) for (let c = 4 * list[k], end = c + 4; c < end; c++) now.data[c] = from[c] + (to[c] - from[c]) * part;
    }
    done = Math.max(0, Math.floor(place - SOFT));
    pen.putImageData(now, 0, 0);
  };
  state.draw();
  whole.after(canvas);
  whole.style.visibility = 'hidden';
}

function rot(box) {
  const whole = box.querySelector(':scope > img');
  if (!rotting.has(box)) rotting.set(box, { time: 0 });
  const state = rotting.get(box);
  let before = performance.now();
  const timer = setInterval(() => {
    const now = performance.now(), passed = now - before;
    before = now;
    if (!box.querySelector('iframe') || state.time >= ROT_TIME) return clearInterval(timer);
    if (state.draw) {
      state.time = Math.min(ROT_TIME, state.time + passed);
      state.draw();
      if (state.time === ROT_TIME) state.draw = null; // the canvas keeps the last picture, and the memory is free again
    } else if (!state.loading && whole.offsetParent) { // a phone shows no frame
      state.loading = true;
      rotCanvas(box, whole, state);
    }
  }, 200); // more often is too much work for a slow phone
}
