// 形状生成器
const Shapes = {
  sphere(n, r=5) {
    const pts = [], phi = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const rd = Math.sqrt(Math.max(0, 1 - y * y));
      const t = phi * i;
      pts.push([Math.cos(t)*rd*r, y*r, Math.sin(t)*rd*r]);
    }
    return pts;
  },
  cube(n, s=4) {
    const pts = [], g = (1+Math.sqrt(5))/2;
    for (let i = 0; i < n; i++) {
      const face = i % 6, fi = Math.floor(i/6);
      const u = ((fi*g)%1)*2-1, v = ((fi*g*g)%1)*2-1;
      let x=0,y=0,z=0;
      if(face<2){x=face?1:-1;y=u;z=v}
      else if(face<4){y=face%2?1:-1;x=u;z=v}
      else{z=face%2?1:-1;x=u;y=v}
      pts.push([x*s,y*s,z*s]);
    }
    return pts;
  },
  heart(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i/n)*Math.PI*2, fi = (i*1.618)%1;
      const x = 16*Math.pow(Math.sin(t),3)*0.3;
      const y = (13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*0.3;
      const z = (fi*2-1)*2;
      pts.push([x,y,z]);
    }
    return pts;
  },
  helix(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i/n)*Math.PI*8, strand = i%2;
      const r = 3, y = (i/n)*12-6;
      pts.push([Math.cos(t+strand*Math.PI)*r, y, Math.sin(t+strand*Math.PI)*r]);
    }
    return pts;
  },
  torus(n) {
    const pts = [], R=4, r=1.5, g=(1+Math.sqrt(5))/2;
    for (let i = 0; i < n; i++) {
      const u = (i/n)*Math.PI*2, v = ((i*g)%1)*Math.PI*2;
      pts.push([(R+r*Math.cos(v))*Math.cos(u), r*Math.sin(v), (R+r*Math.cos(v))*Math.sin(u)]);
    }
    return pts;
  },
  grid(n) {
    const pts = [], m = Math.ceil(Math.sqrt(n)), sp = 10/m;
    for (let i = 0; i < n; i++) {
      pts.push([(i%m)*sp-5, 0, Math.floor(i/m)*sp-5]);
    }
    return pts;
  },
  cone(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const h = i/n, r = (1-h)*4, t = i*2.4;
      pts.push([Math.cos(t)*r, h*8-4, Math.sin(t)*r]);
    }
    return pts;
  },
  star(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i/n)*Math.PI*2, fi = ((i*1.618)%1)*2-1;
      const mod = 1+0.6*Math.cos(5*a);
      pts.push([Math.cos(a)*mod*4, fi*2, Math.sin(a)*mod*4]);
    }
    return pts;
  },
  wave(n) {
    const pts = [], m = Math.ceil(Math.sqrt(n)), sp = 10/m;
    for (let i = 0; i < n; i++) {
      const x = (i%m)*sp-5, z = Math.floor(i/m)*sp-5;
      pts.push([x, Math.sin(x*0.8)*Math.cos(z*0.8)*2, z]);
    }
    return pts;
  },
  ring(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i/n)*Math.PI*2;
      pts.push([Math.cos(t)*5, 0, Math.sin(t)*5]);
    }
    return pts;
  }
};

const SHAPE_NAMES = {
  sphere:'球体', cube:'立方体', heart:'心形', helix:'双螺旋',
  torus:'圆环', grid:'平面网格', cone:'锥体', star:'星形', wave:'波浪', ring:'圆环线'
};

// 全局状态
let scene, camera, renderer, controls, points, raycaster, mouse;
let droneCount = 300, shapeSeq = [], speed = 1, paused = true;
let currentShapeIdx = 0, transitionProgress = 0, positions = [];
let selectedDrone = -1, geometry, colors = [];
let trailLine = null;

// 缓动函数
const easeInOut = t => t < 0.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;

function init() {
  // 场景
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a0a1a, 0.02);

  // 相机
  camera = new THREE.PerspectiveCamera(60, window.innerWidth/window.innerHeight, 0.1, 1000);
  camera.position.set(12, 8, 12);

  // 渲染器
  renderer = new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setClearColor(0x0a0a1a);
  document.body.appendChild(renderer.domElement);

  // 控制器
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;

  // 网格辅助
  const grid = new THREE.GridHelper(20, 20, 0x1a1a3a, 0x0a0a2a);
  scene.add(grid);

  // 射线检测
  raycaster = new THREE.Raycaster();
  raycaster.params.Points.threshold = 0.3;
  mouse = new THREE.Vector2();

  // 初始化点云
  initPoints();

  // 事件
  window.addEventListener('resize', onResize);
  renderer.domElement.addEventListener('click', onClick);
  setupUI();

  animate();
}

function initPoints() {
  if (points) scene.remove(points);

  geometry = new THREE.BufferGeometry();
  positions = new Float32Array(droneCount * 3);
  colors = new Float32Array(droneCount * 3);

  // 初始球体分布
  const spherePts = Shapes.sphere(droneCount);
  for (let i = 0; i < droneCount; i++) {
    positions[i*3] = spherePts[i][0];
    positions[i*3+1] = spherePts[i][1];
    positions[i*3+2] = spherePts[i][2];
    colors[i*3] = 0.2;
    colors[i*3+1] = 0.5;
    colors[i*3+2] = 1;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.25,
    vertexColors: true,
    transparent: true,
    opacity: 0.9
  });

  points = new THREE.Points(geometry, material);
  scene.add(points);
}

function updateDronePositions() {
  if (shapeSeq.length < 2) return;

  const idx = Math.floor(currentShapeIdx) % shapeSeq.length;
  const nextIdx = (idx + 1) % shapeSeq.length;
  const t = easeInOut(transitionProgress);

  const curr = shapeSeq[idx].points;
  const next = shapeSeq[nextIdx].points;

  const posAttr = geometry.attributes.position;
  const colAttr = geometry.attributes.color;

  for (let i = 0; i < droneCount; i++) {
    const cx = curr[i][0], cy = curr[i][1], cz = curr[i][2];
    const nx = next[i][0], ny = next[i][1], nz = next[i][2];

    const x = cx + (nx - cx) * t;
    const y = cy + (ny - cy) * t;
    const z = cz + (nz - cz) * t;

    posAttr.setXYZ(i, x, y, z);

    // 颜色根据移动距离
    const dist = Math.sqrt((nx-cx)**2+(ny-cy)**2+(nz-cz)**2);
    const hue = Math.min(dist/10, 1) * 0.7;
    const rgb = hslToRgb(hue, 0.8, 0.6);
    if (i === selectedDrone) {
      colAttr.setXYZ(i, 1, 1, 0);
    } else {
      colAttr.setXYZ(i, rgb[0], rgb[1], rgb[2]);
    }
  }

  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;

  updateInfoPanel();
}

function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return [r, g, b];
}

function updateInfoPanel() {
  if (selectedDrone < 0 || selectedDrone >= droneCount) {
    document.getElementById('drone-info').innerHTML = '<span style="color:#555">点击无人机查看坐标</span>';
    return;
  }

  if (shapeSeq.length < 2) return;

  const idx = Math.floor(currentShapeIdx) % shapeSeq.length;
  const nextIdx = (idx + 1) % shapeSeq.length;
  const t = easeInOut(transitionProgress);

  const curr = shapeSeq[idx].points[selectedDrone];
  const next = shapeSeq[nextIdx].points[selectedDrone];
  const x = curr[0] + (next[0]-curr[0])*t;
  const y = curr[1] + (next[1]-curr[1])*t;
  const z = curr[2] + (next[2]-curr[2])*t;

  document.getElementById('drone-info').innerHTML = `
    <div><strong>无人机编号:</strong> #${selectedDrone}</div>
    <div><strong>当前形状:</strong> ${SHAPE_NAMES[shapeSeq[idx].type]}</div>
    <div><strong>目标形状:</strong> ${SHAPE_NAMES[shapeSeq[nextIdx].type]}</div>
    <hr style="border:0;border-top:1px solid #2a2a4a;margin:6px 0">
    <div><strong>当前坐标:</strong></div>
    <div class="coord">X: ${x.toFixed(2)}</div>
    <div class="coord">Y: ${y.toFixed(2)}</div>
    <div class="coord">Z: ${z.toFixed(2)}</div>
    <hr style="border:0;border-top:1px solid #2a2a4a;margin:6px 0">
    <div><strong>起点:</strong> <span class="coord">(${curr[0].toFixed(1)}, ${curr[1].toFixed(1)}, ${curr[2].toFixed(1)})</span></div>
    <div><strong>终点:</strong> <span class="coord">(${next[0].toFixed(1)}, ${next[1].toFixed(1)}, ${next[2].toFixed(1)})</span></div>
    <div><strong>进度:</strong> ${(t*100).toFixed(1)}%</div>
  `;
}

function onClick(e) {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObject(points);

  if (intersects.length > 0) {
    selectedDrone = intersects[0].index;
    updateDronePositions();
  } else {
    selectedDrone = -1;
    updateInfoPanel();
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function updateShapeList() {
  const el = document.getElementById('shapeList');
  if (shapeSeq.length === 0) {
    el.innerHTML = '<div style="color:#555;font-size:11px;padding:8px;text-align:center">请添加至少2个形状</div>';
    return;
  }

  el.innerHTML = shapeSeq.map((s, i) => `
    <div class="shape-item">
      <span><span class="idx">${i+1}</span>${SHAPE_NAMES[s.type]}</span>
      <button class="btn-danger" onclick="removeShape(${i})">×</button>
    </div>
  `).join('');

  document.getElementById('progText').textContent = `0 / ${shapeSeq.length - 1}`;
}

window.removeShape = function(idx) {
  if (paused) {
    shapeSeq.splice(idx, 1);
    updateShapeList();
    if (shapeSeq.length < 2) {
      document.getElementById('startBtn').textContent = '▶ 开始演化';
      currentShapeIdx = 0;
      transitionProgress = 0;
    }
  }
};

function setupUI() {
  // 添加形状
  document.getElementById('addBtn').onclick = () => {
    const type = document.getElementById('shapeSel').value;
    const count = parseInt(document.getElementById('count').value) || 300;
    droneCount = count;

    const pts = Shapes[type](count);
    shapeSeq.push({ type, points: pts });
    updateShapeList();

    // 如果是第一个形状，更新点云
    if (shapeSeq.length === 1) {
      initPoints();
      const posAttr = geometry.attributes.position;
      for (let i = 0; i < count; i++) {
        posAttr.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]);
      }
      posAttr.needsUpdate = true;
    }
  };

  // 开始演化
  document.getElementById('startBtn').onclick = () => {
    if (shapeSeq.length < 2) {
      alert('请至少添加2个形状');
      return;
    }
    // 确保所有形状使用当前无人机数量
    const count = parseInt(document.getElementById('count').value) || 300;
    if (count !== droneCount || !paused) {
      droneCount = count;
      initPoints();
    }
    if (paused) {
      for (let i = 0; i < shapeSeq.length; i++) {
        shapeSeq[i].points = Shapes[shapeSeq[i].type](droneCount);
      }
    }
    paused = !paused;
    document.getElementById('startBtn').textContent = paused ? '▶ 继续演化' : '⏸ 暂停演化';
    document.getElementById('pauseBtn').textContent = paused ? '⏸ 暂停' : '▶ 继续';
  };

  // 暂停
  document.getElementById('pauseBtn').onclick = () => {
    paused = !paused;
    document.getElementById('pauseBtn').textContent = paused ? '⏸ 暂停' : '▶ 继续';
    document.getElementById('startBtn').textContent = paused ? '▶ 继续演化' : '⏸ 暂停演化';
  };

  // 重置
  document.getElementById('resetBtn').onclick = () => {
    paused = true;
    currentShapeIdx = 0;
    transitionProgress = 0;
    document.getElementById('startBtn').textContent = '▶ 开始演化';
    document.getElementById('pauseBtn').textContent = '⏸ 暂停';
    if (shapeSeq.length > 0) {
      const pts = shapeSeq[0].points;
      const posAttr = geometry.attributes.position;
      for (let i = 0; i < droneCount; i++) {
        posAttr.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]);
      }
      posAttr.needsUpdate = true;
    }
    updateProgressUI();
  };

  // 速度
  document.getElementById('speed').oninput = (e) => {
    speed = parseFloat(e.target.value);
    document.getElementById('speedVal').textContent = speed.toFixed(1) + 'x';
  };

  // 进度条
  document.getElementById('progress').oninput = (e) => {
    if (shapeSeq.length < 2) return;
    const total = shapeSeq.length - 1;
    const val = parseFloat(e.target.value) / 100;
    currentShapeIdx = Math.floor(val * total);
    transitionProgress = (val * total) % 1;
    updateDronePositions();
    updateProgressUI();
  };
}

function updateProgressUI() {
  const total = shapeSeq.length - 1;
  if (total <= 0) return;

  const pct = ((currentShapeIdx + transitionProgress) / total) * 100;
  document.getElementById('progFill').style.width = pct + '%';
  document.getElementById('progress').value = pct;
  document.getElementById('progText').textContent = `${currentShapeIdx} / ${total}`;
}

function animate() {
  requestAnimationFrame(animate);

  if (!paused && shapeSeq.length >= 2) {
    transitionProgress += 0.003 * speed;

    if (transitionProgress >= 1) {
      transitionProgress = 0;
      currentShapeIdx++;
      if (currentShapeIdx >= shapeSeq.length) {
        currentShapeIdx = 0; // 循环
      }
    }

    updateDronePositions();
    updateProgressUI();
  }

  controls.update();
  renderer.render(scene, camera);
}

init();
