import * as THREE from "three";

export type WalkMilestone = {
  year: number;
  label: string;
  title: string;
  color: string;
  logos?: readonly string[];
  product?: string;
};

export type WalkYear = {
  year: number;
  answers: number | null;
  github: number | null;
};

export type CareerWalkController = {
  play: () => void;
  pause: () => void;
  goTo: (year: number, instant?: boolean) => void;
  dispose: () => void;
};

type Options = {
  milestones: WalkMilestone[];
  awardYears: number[];
  years: WalkYear[];
  reducedMotion: boolean;
  faceUrl: string;
  onYear: (year: number) => void;
  onEnd: () => void;
};

const colors = {
  canvas: 0x0e1520,
  path: 0x223047,
  answer: 0xffad78,
  build: 0x79efd0,
  skin: 0xb9785a,
  shirt: 0x8a8589,
  trousers: 0x2c3e5c,
  shoe: 0xe6e8ec,
};

const secondsPerYear = 1.6;
const yearSpacing = 4.2;
const pillarHeight = 6.5;

function labelTexture(
  lines: string[],
  color: string,
  logos: HTMLImageElement[],
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to draw career walk labels.");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const draw = () => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(14, 21, 32, 0.86)";
    context.beginPath();
    context.roundRect(4, 4, 504, 152, 22);
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 5;
    context.stroke();
    context.textAlign = "center";
    const textStart = logos.length ? 114 : 20;
    const textWidth = 492 - textStart;
    const center = textStart + textWidth / 2;
    context.fillStyle = color;
    context.font = `700 ${lines[2] ? 46 : 54}px system-ui, sans-serif`;
    context.fillText(
      lines[0],
      center,
      lines[2] ? 59 : lines[1] ? 74 : 98,
      textWidth,
    );
    if (lines[1]) {
      context.fillStyle = "#f3f6fc";
      context.font = "500 34px system-ui, sans-serif";
      context.fillText(lines[1], center, lines[2] ? 100 : 126, textWidth);
    }
    if (lines[2]) {
      context.font = "600 27px system-ui, sans-serif";
      context.fillStyle = "#adbccc";
      context.fillText(lines[2], center, 134, textWidth);
    }

    logos.forEach((image, index) => {
      if (!image.complete || !image.naturalWidth || !image.naturalHeight)
        return;
      const slotHeight = 128 / logos.length;
      const scale = Math.min(
        78 / image.naturalWidth,
        (slotHeight - 12) / image.naturalHeight,
      );
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      context.drawImage(
        image,
        62 - width / 2,
        16 + (index + 0.5) * slotHeight - height / 2,
        width,
        height,
      );
    });
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}

export function createCareerWalk(
  host: HTMLElement,
  {
    milestones,
    awardYears,
    years,
    reducedMotion,
    faceUrl,
    onYear,
    onEnd,
  }: Options,
): CareerWalkController {
  const startYear = milestones[0].year;
  const endYear = milestones[milestones.length - 1].year;
  const span = endYear - startYear;
  const byYear = new Map(years.map((row) => [row.year, row]));
  const maxActivity = Math.max(
    ...years.flatMap((row) => [row.answers ?? 0, row.github ?? 0]),
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(colors.canvas);
  scene.fog = new THREE.Fog(colors.canvas, 18, 46);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 120);

  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x0b1018, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(-6, 12, 10);
  scene.add(sun);

  // Everything created here is tracked so it can be released on unmount.
  let disposed = false;
  const disposables: { dispose: () => void }[] = [];
  function track<T extends { dispose: () => void }>(item: T): T {
    disposables.push(item);
    return item;
  }
  const material = (
    color: number,
    extra: THREE.MeshStandardMaterialParameters = {},
  ) =>
    track(new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...extra }));

  const ground = new THREE.Mesh(
    track(new THREE.PlaneGeometry(400, 120)),
    material(0x101926, { roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(span * yearSpacing * 0.5, -0.01, 0);
  scene.add(ground);
  const grid = new THREE.GridHelper(400, 200, 0x1e2b3d, 0x162232);
  grid.position.copy(ground.position);
  track(grid.geometry);
  track(grid.material as THREE.Material);
  scene.add(grid);

  const curve = new THREE.CatmullRomCurve3(
    Array.from(
      { length: span + 1 },
      (_, index) =>
        new THREE.Vector3(index * yearSpacing, 0, Math.sin(index * 0.75) * 1.8),
    ),
  );
  const progressAt = (year: number) =>
    THREE.MathUtils.clamp((year - startYear) / span, 0, 1);
  const pointAt = (year: number) => curve.getPoint(progressAt(year));
  const sideAt = (year: number) => {
    const tangent = curve.getTangent(progressAt(year));
    return new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  };

  function ribbon(width: number, y: number) {
    const segments = span * 24;
    const positions: number[] = [];
    for (let step = 0; step < segments; step += 1) {
      const quad = [step, step + 1].map((index) => {
        const t = index / segments;
        const point = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x)
          .normalize()
          .multiplyScalar(width / 2);
        return [point.clone().add(side), point.clone().sub(side)];
      });
      const [[a, b], [c, d]] = quad;
      for (const vertex of [a, c, b, b, c, d])
        positions.push(vertex.x, y, vertex.z);
    }
    const geometry = track(new THREE.BufferGeometry());
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.computeVertexNormals();
    return { geometry, vertices: positions.length / 3 };
  }

  const road = ribbon(1.5, 0.01);
  scene.add(new THREE.Mesh(road.geometry, material(colors.path)));
  const trail = ribbon(0.32, 0.02);
  const trailMaterial = material(colors.build, {
    emissive: colors.build,
    emissiveIntensity: 0.65,
  });
  scene.add(new THREE.Mesh(trail.geometry, trailMaterial));

  const sprite = (
    lines: string[],
    color: string,
    logoUrls: readonly string[] = [],
  ) => {
    const images = logoUrls.map(() => new Image());
    const { texture, draw } = labelTexture(lines, color, images);
    const spriteMaterial = track(
      new THREE.SpriteMaterial({
        map: track(texture),
        transparent: true,
        depthWrite: false,
      }),
    );
    images.forEach((image, index) => {
      const url = logoUrls[index];
      image.onload = () => {
        if (disposed) return;
        draw();
        if (!running) renderer.render(scene, camera);
      };
      image.onerror = () => {
        if (!disposed) console.warn(`Career walk logo could not load: ${url}`);
      };
      image.src = url;
    });
    return new THREE.Sprite(spriteMaterial);
  };

  // Company gates mark each role change on the path.
  const gates = milestones.map((milestone) => {
    const point = pointAt(milestone.year);
    const side = sideAt(milestone.year);
    const color = new THREE.Color(milestone.color).getHex();
    const gateMaterial = material(color, {
      emissive: color,
      emissiveIntensity: 0.15,
    });
    const nearPostMaterial = track(gateMaterial.clone());
    nearPostMaterial.transparent = true;
    const group = new THREE.Group();
    const postGeometry = track(new THREE.BoxGeometry(0.16, 3.2, 0.16));
    for (const direction of [-1, 1]) {
      const post = new THREE.Mesh(
        postGeometry,
        direction === 1 ? nearPostMaterial : gateMaterial,
      );
      post.position.copy(side.clone().multiplyScalar(direction * 1.15));
      post.position.y = 1.6;
      group.add(post);
    }
    const beam = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, 0.16, 2.46)),
      gateMaterial,
    );
    beam.position.y = 3.2;
    beam.rotation.y = Math.atan2(side.x, side.z);
    group.add(beam);
    const lines = [milestone.label, `${milestone.year} / ${milestone.title}`];
    if (milestone.product) lines.push(milestone.product);
    const label = sprite(lines, milestone.color, milestone.logos);
    label.scale.set(3.72, 1.16, 1);
    label.position.y = 4.15;
    group.add(label);
    group.position.copy(point);
    scene.add(group);
    return { year: milestone.year, gateMaterial, nearPostMaterial };
  });

  // One pair of pillars per year: answers on one side, GitHub on the other.
  const pillarGeometry = track(new THREE.BoxGeometry(0.55, 1, 0.55));
  pillarGeometry.translate(0, 0.5, 0);
  const answerMaterial = material(colors.answer, {
    emissive: colors.answer,
    emissiveIntensity: 0.22,
  });
  const buildMaterial = material(colors.build, {
    emissive: colors.build,
    emissiveIntensity: 0.22,
  });
  const pillars: { year: number; mesh: THREE.Mesh; height: number }[] = [];
  const yearMarkers: { year: number; label: THREE.Sprite }[] = [];
  for (let year = startYear; year <= endYear; year += 1) {
    const row = byYear.get(year);
    const point = pointAt(year);
    const side = sideAt(year);
    const along = curve.getTangent(progressAt(year));
    // Both pillars stand behind the path so they never hide the walker.
    for (const [value, pillarMaterial, offset] of [
      [row?.answers, answerMaterial, -0.36],
      [row?.github, buildMaterial, 0.36],
    ] as const) {
      if (!value) continue;
      const mesh = new THREE.Mesh(pillarGeometry, pillarMaterial);
      mesh.position
        .copy(point)
        .addScaledVector(side, -2.1)
        .addScaledVector(along, offset);
      mesh.scale.y = 0.0001;
      scene.add(mesh);
      pillars.push({
        year,
        mesh,
        height: Math.max(0.08, (value / maxActivity) * pillarHeight),
      });
    }
    const isAwardYear = awardYears.includes(year);
    const yearLabel = sprite(
      isAwardYear ? [String(year), "RECOGNITION"] : [String(year)],
      isAwardYear ? "#ffd78a" : "#f3f6fc",
    );
    yearLabel.position.copy(point).addScaledVector(side, 1.65);
    yearLabel.position.y = 0.32;
    scene.add(yearLabel);
    yearMarkers.push({ year, label: yearLabel });
  }

  function highlightYear(current: number) {
    yearMarkers.forEach(({ year, label }) => {
      const active = year === current;
      label.scale.set(active ? 1.5 : 1.15, active ? 0.47 : 0.36, 1);
      label.material.opacity = active ? 1 : 0.75;
    });
  }
  highlightYear(startYear);

  // The walker: life-size proportions with Sajee's own face.
  const walker = new THREE.Group();
  const body = new THREE.Group();
  walker.add(body);
  const tee = material(colors.shirt, { roughness: 0.92 });
  const skin = material(colors.skin, { roughness: 0.72 });
  const jeans = material(colors.trousers, { roughness: 0.88 });
  const shoes = material(colors.shoe, { roughness: 0.55 });
  const segment = (
    length: number,
    radius: number,
    segmentMaterial: THREE.Material,
  ) => {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(radius, length - radius * 2, 6, 12)),
      segmentMaterial,
    );
    mesh.position.y = -length / 2;
    const end = new THREE.Group();
    end.position.y = -length;
    pivot.add(mesh, end);
    return { pivot, end };
  };

  const legs = [-1, 1].map((direction) => {
    const thigh = segment(0.48, 0.085, jeans);
    thigh.pivot.position.set(direction * 0.1, 0.97, 0);
    const shin = segment(0.46, 0.064, jeans);
    thigh.end.add(shin.pivot);
    const shoe = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.055, 0.17, 4, 10)),
      shoes,
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.02, 0.06);
    shin.end.add(shoe);
    body.add(thigh.pivot);
    return { hip: thigh.pivot, knee: shin.pivot };
  });
  const pelvis = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.12, 0.1, 4, 12)),
    jeans,
  );
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1, 0.75);
  pelvis.position.y = 0.97;
  body.add(pelvis);

  const torso = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.21, 0.17, 0.56, 20)),
    tee,
  );
  torso.position.y = 1.27;
  torso.scale.z = 0.62;
  const shoulders = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.08, 0.3, 4, 12)),
    tee,
  );
  shoulders.rotation.z = Math.PI / 2;
  shoulders.scale.set(1, 1, 0.85);
  shoulders.position.y = 1.52;
  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.058, 0.14, 12)),
    skin,
  );
  neck.position.y = 1.62;
  body.add(torso, shoulders, neck);

  // An open blazer appears once the walker reaches Microsoft.
  const blazer = new THREE.Mesh(
    track(
      new THREE.CylinderGeometry(
        0.225,
        0.188,
        0.6,
        24,
        1,
        true,
        0.5,
        Math.PI * 2 - 1,
      ),
    ),
    material(0x26324a, { roughness: 0.8, side: THREE.DoubleSide }),
  );
  blazer.position.y = 1.27;
  blazer.scale.z = 0.66;
  body.add(blazer);
  const badgeMaterial = material(0xffffff, { emissiveIntensity: 0.5 });
  const badge = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.075, 0.1, 0.012)),
    badgeMaterial,
  );
  badge.position.set(0.09, 1.36, 0.135);
  body.add(badge);

  const arms = [-1, 1].map((direction) => {
    const upper = segment(0.3, 0.056, skin);
    upper.pivot.position.set(direction * 0.25, 1.52, 0);
    upper.pivot.rotation.z = direction * 0.07;
    const sleeve = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.075, 0.068, 0.17, 14)),
      tee,
    );
    sleeve.position.y = -0.07;
    upper.pivot.add(sleeve);
    const lower = segment(0.27, 0.047, skin);
    upper.end.add(lower.pivot);
    const hand = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.052, 12, 10)),
      skin,
    );
    hand.scale.set(0.8, 1.3, 1);
    hand.position.y = -0.03;
    lower.end.add(hand);
    body.add(upper.pivot);
    return { shoulder: upper.pivot, elbow: lower.pivot };
  });

  const faceHeight = 0.5;
  const faceGeometry = track(new THREE.PlaneGeometry(1, faceHeight, 8, 1));
  const faceVertices = faceGeometry.getAttribute("position");
  for (let i = 0; i < faceVertices.count; i += 1) {
    const across = faceVertices.getX(i) * 2;
    faceVertices.setZ(i, 0.068 - 0.025 * across * across);
  }
  // Seat the bottom of the portrait just inside the neck rather than in front of it.
  faceGeometry.translate(0, faceHeight / 2 - 0.025, 0);
  const face = new THREE.Mesh(
    faceGeometry,
    track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.25,
      }),
    ),
  );
  face.rotation.y = -Math.PI / 3;
  face.visible = false;
  neck.add(face);
  new THREE.TextureLoader().load(
    faceUrl,
    (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      track(texture);
      face.scale.x = faceHeight * (texture.image.width / texture.image.height);
      face.material.map = texture;
      face.material.needsUpdate = true;
      face.visible = true;
      if (!running) renderer.render(scene, camera);
    },
    undefined,
    (error) => {
      if (!disposed)
        console.warn("Career walk portrait could not load.", error);
    },
  );

  const backpack = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.34, 0.42, 0.16)),
    material(0x39475c),
  );
  backpack.position.set(0, 1.3, -0.21);
  body.add(backpack);
  const laptop = new THREE.Group();
  const laptopMaterial = material(0x9aa8ba, { metalness: 0.5 });
  const base = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.38, 0.025, 0.26)),
    laptopMaterial,
  );
  const screen = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.38, 0.25, 0.015)),
    material(colors.build, { emissive: colors.build, emissiveIntensity: 0.9 }),
  );
  screen.position.set(0, 0.12, -0.13);
  screen.rotation.x = -0.25;
  laptop.add(base, screen);
  laptop.position.set(0, 1.08, 0.34);
  body.add(laptop);
  // A small AI companion joins the walker in the final chapter.
  const companion = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.16, 1)),
    material(colors.build, { emissive: colors.build, emissiveIntensity: 1.4 }),
  );
  const companionLight = new THREE.PointLight(colors.build, 2.4, 6);
  companion.add(companionLight);
  walker.add(companion);
  scene.add(walker);

  const shadow = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.42, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.35,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  walker.add(shadow);

  // Answers fly off as orange cards, commits stack up as green cubes.
  const particleGeometry = track(new THREE.BoxGeometry(0.13, 0.13, 0.13));
  const particles = Array.from({ length: 70 }, () => {
    const mesh = new THREE.Mesh(particleGeometry, answerMaterial);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, life: 0, velocity: new THREE.Vector3() };
  });
  let particleCursor = 0;
  const emitCredit = { answers: 0, github: 0 };

  let year = startYear;
  let reportedYear = startYear;
  let target: number | null = null;
  let playing = false;
  let stride = 0;
  let phase = 0;
  let running = false;
  let inView = true;
  let frame = 0;
  let last = performance.now();
  const cameraTarget = new THREE.Vector3();
  const look = new THREE.Vector3();

  function chapterAt(current: number) {
    let index = 0;
    milestones.forEach((milestone, step) => {
      if (milestone.year <= current + 0.001) index = step;
    });
    return index;
  }

  function resize() {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 58 : 42;
    camera.updateProjectionMatrix();
  }

  function update(delta: number) {
    const narrow = camera.aspect < 1;
    const before = year;
    if (playing) {
      year = Math.min(endYear, year + delta / secondsPerYear);
      if (year >= endYear) {
        playing = false;
        onEnd();
      }
    } else if (target !== null) {
      const distance = target - year;
      const step =
        Math.sign(distance) * Math.min(Math.abs(distance), delta * 4);
      year += step;
      if (Math.abs(target - year) < 0.001) {
        year = target;
        target = null;
      }
    }
    const speed = Math.abs(year - before) / Math.max(delta, 0.0001);

    const wholeYear = Math.floor(year + 0.0001);
    if (wholeYear !== reportedYear) {
      reportedYear = wholeYear;
      highlightYear(wholeYear);
      onYear(wholeYear);
    }

    const chapter = chapterAt(year);
    badgeMaterial.color.set(milestones[chapter].color);
    badgeMaterial.emissive.set(milestones[chapter].color);
    blazer.visible = chapter >= 2 && chapter < milestones.length - 1;
    backpack.visible = chapter < 2;
    laptop.visible = chapter === milestones.length - 1;
    companion.visible = laptop.visible;
    gates.forEach((gate) => {
      const reached = gate.year <= year + 0.001 ? 0.75 : 0.12;
      gate.gateMaterial.emissiveIntensity =
        delta === 0 || reducedMotion
          ? reached
          : THREE.MathUtils.lerp(
              gate.gateMaterial.emissiveIntensity,
              reached,
              Math.min(1, delta * 4),
            );
      gate.nearPostMaterial.emissiveIntensity =
        gate.gateMaterial.emissiveIntensity;
      // The camera-side post shouldn't hide the walker at a stop.
      const clear = THREE.MathUtils.smoothstep(
        Math.abs(gate.year - year),
        0.12,
        0.5,
      );
      gate.nearPostMaterial.opacity = THREE.MathUtils.lerp(0.18, 1, clear);
      gate.nearPostMaterial.depthWrite = clear === 1;
    });

    const point = pointAt(year);
    const tangent = curve.getTangent(progressAt(year));
    walker.position.copy(point);
    walker.rotation.y = Math.atan2(tangent.x, tangent.z);
    const walking = !reducedMotion && speed > 0.01;
    stride = THREE.MathUtils.lerp(
      stride,
      walking ? 1 : 0,
      Math.min(1, delta * 6),
    );
    phase += delta * (5 + Math.min(speed, 4) * 1.6) * stride;
    // A natural gait: knees bend while the leg swings through, elbows stay soft.
    legs.forEach((leg, index) => {
      const legPhase = phase + index * Math.PI;
      leg.hip.rotation.x = Math.sin(legPhase) * 0.5 * stride;
      leg.knee.rotation.x =
        -Math.max(0, Math.cos(legPhase)) * 0.9 * stride - 0.04;
    });
    arms.forEach((arm, index) => {
      const armPhase = phase + (index ? 0 : Math.PI);
      arm.shoulder.rotation.x = laptop.visible
        ? -0.75
        : Math.sin(armPhase) * 0.42 * stride;
      arm.elbow.rotation.x = laptop.visible
        ? -0.85
        : -0.18 - Math.max(0, -Math.sin(armPhase)) * 0.35 * stride;
    });
    body.position.y = (Math.abs(Math.cos(phase)) - 1) * 0.035 * stride;
    // Turn three-quarters toward the camera so the face and chest stay in view.
    body.rotation.y = -0.6 + Math.sin(phase) * 0.06 * stride;
    const time = performance.now() / 1000;
    companion.position.set(
      Math.cos(time * 2) * 0.75,
      2.65 + Math.sin(time * 3) * 0.12,
      Math.sin(time * 2) * 0.75,
    );

    pillars.forEach((pillar) => {
      const goal = pillar.year <= year + 0.001 ? pillar.height : 0.0001;
      pillar.mesh.scale.y = reducedMotion
        ? goal
        : THREE.MathUtils.lerp(
            pillar.mesh.scale.y,
            goal,
            Math.min(1, delta * 3),
          );
      pillar.mesh.visible = pillar.mesh.scale.y > 0.02;
    });

    const row = byYear.get(wholeYear);
    if (!reducedMotion && speed > 0.05 && row) {
      emitCredit.answers += ((row.answers ?? 0) / maxActivity) * 14 * delta;
      emitCredit.github += ((row.github ?? 0) / maxActivity) * 14 * delta;
      const side = sideAt(year);
      for (const [key, emitMaterial, bias] of [
        ["answers", answerMaterial, -0.6],
        ["github", buildMaterial, 0.6],
      ] as const) {
        while (emitCredit[key] >= 1) {
          emitCredit[key] -= 1;
          const particle = particles[particleCursor];
          particleCursor = (particleCursor + 1) % particles.length;
          particle.mesh.material = emitMaterial;
          particle.mesh.visible = true;
          particle.life = 1.2;
          particle.mesh.position.copy(point);
          particle.mesh.position.y = 1.5;
          particle.velocity
            .copy(side)
            .multiplyScalar(-(1.5 + Math.random()))
            .add(
              new THREE.Vector3(
                bias + Math.random() - 0.5,
                2 + Math.random() * 1.5,
                0,
              ),
            );
        }
      }
    }
    particles.forEach((particle) => {
      if (!particle.mesh.visible) return;
      particle.life -= delta;
      particle.velocity.y -= 3 * delta;
      particle.mesh.position.addScaledVector(particle.velocity, delta);
      particle.mesh.rotation.x += delta * 4;
      particle.mesh.rotation.y += delta * 3;
      particle.mesh.scale.setScalar(Math.max(0.01, particle.life));
      if (particle.life <= 0) particle.mesh.visible = false;
    });

    cameraTarget.set(
      point.x - (narrow ? 1.6 : 2.4),
      narrow ? 4.4 : 3.6,
      point.z + (narrow ? 9 : 9),
    );
    look.set(point.x + (narrow ? 1.3 : 2.6), 1.9, point.z - 1.6);
    if (reducedMotion || delta === 0) camera.position.copy(cameraTarget);
    else camera.position.lerp(cameraTarget, Math.min(1, delta * 3));
    camera.lookAt(look);
  }

  function renderFrame(now: number) {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(delta);
    renderer.render(scene, camera);
    frame = running ? requestAnimationFrame(renderFrame) : 0;
  }

  function syncLoop() {
    const shouldRun = inView && !document.hidden;
    if (shouldRun && !running) {
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(renderFrame);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    resize();
    if (!running) renderer.render(scene, camera);
  });
  resizeObserver.observe(host);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncLoop();
  });
  visibilityObserver.observe(host);
  document.addEventListener("visibilitychange", syncLoop);

  resize();
  update(0);
  renderer.render(scene, camera);
  syncLoop();

  return {
    play() {
      if (year >= endYear) {
        year = startYear;
        target = null;
        update(0);
      }
      playing = true;
    },
    pause() {
      playing = false;
      target = null;
    },
    goTo(next, instant = reducedMotion) {
      playing = false;
      target = next;
      if (instant) {
        year = next;
        target = null;
        update(0);
        renderer.render(scene, camera);
      }
    },
    dispose() {
      disposed = true;
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
