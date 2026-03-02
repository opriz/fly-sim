// ========== 别墅3D模型 + 平面图 ==========
let scene, camera, renderer, controls, villaGroup;
let autoRotate = true, wireframe = false;
let currentFloor = 2, currentView = '3d';

// 楼层数据
const FLOORS = {
  '-1': {
    name: '地下层', height: -3, h: 3, color: '#4a5568',
    rooms: [
      { name: '车库', x: 0, z: 0, w: 10, d: 7, color: '#4a5568' },
      { name: '影音室', x: 11, z: 0, w: 6, d: 5, color: '#6b46c1' },
      { name: '酒窖', x: 11, z: 5.5, w: 3, d: 3, color: '#9b2c2c' },
      { name: '储藏室', x: 14.5, z: 5.5, w: 2.5, d: 3, color: '#718096' },
      { name: '设备间', x: 0, z: 7.5, w: 4, d: 3, color: '#718096' }
    ]
  },
  '0': {
    name: '一层', height: 0, h: 4, color: '#e2c07c',
    rooms: [
      { name: '客厅', x: 0, z: 0, w: 10, d: 8, color: '#d4a853' },
      { name: '厨房', x: 10.5, z: 0, w: 6, d: 4, color: '#48bb78' },
      { name: '餐厅', x: 10.5, z: 4.5, w: 6, d: 4, color: '#ed8936' },
      { name: '门厅', x: 0, z: 8.5, w: 5, d: 3, color: '#a0aec0' },
      { name: '卫生间', x: 5.5, z: 8.5, w: 3, d: 3, color: '#4299e1' },
      { name: '书房', x: 9, z: 9, w: 4, d: 3, color: '#9f7aea' }
    ]
  },
  '1': {
    name: '二层', height: 4, h: 3.5, color: '#a0c4e8',
    rooms: [
      { name: '客卧1', x: 0, z: 0, w: 6, d: 5, color: '#63b3ed' },
      { name: '客卧2', x: 6.5, z: 0, w: 6, d: 5, color: '#76e4f7' },
      { name: '儿童房', x: 0, z: 5.5, w: 6, d: 5, color: '#f687b3' },
      { name: '卫生间1', x: 13, z: 0, w: 3.5, d: 3, color: '#4299e1' },
      { name: '卫生间2', x: 13, z: 3.5, w: 3.5, d: 3, color: '#4299e1' },
      { name: '走廊', x: 6.5, z: 5.5, w: 6, d: 2, color: '#a0aec0' },
      { name: '家庭厅', x: 6.5, z: 8, w: 10, d: 4, color: '#fbd38d' }
    ]
  },
  '2': {
    name: '三层', height: 7.5, h: 3.5, color: '#c4b5fd',
    rooms: [
      { name: '主卧', x: 0, z: 0, w: 8, d: 6, color: '#805ad5' },
      { name: '主卫', x: 8.5, z: 0, w: 4, d: 3, color: '#4299e1' },
      { name: '衣帽间', x: 8.5, z: 3.5, w: 4, d: 2.5, color: '#d69e2e' },
      { name: '书房', x: 0, z: 6.5, w: 5, d: 4, color: '#9f7aea' },
      { name: '露台', x: 5.5, z: 6.5, w: 7, d: 5, color: '#48bb78' },
      { name: '卫生间', x: 13, z: 0, w: 3.5, d: 3, color: '#4299e1' }
    ]
  }
};

function init() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a12);
  scene.fog = new THREE.FogExp2(0x0a0a12, 0.012);

  camera = new THREE.PerspectiveCamera(45, getAspect(), 0.1, 500);
  camera.position.set(30, 25, 30);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(getWidth(), window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('canvas-container').appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.target.set(8, 4, 5);
  controls.maxPolarAngle = Math.PI / 2.1;

  addLights();
  buildVilla();
  buildExterior();

  window.addEventListener('resize', onResize);
  setupUI();

  // 初始绘制默认楼层平面图
  setTimeout(() => drawFloorPlan(String(currentFloor)), 100);

  animate();
}

function getWidth() {
  return window.innerWidth - 320;
}
function getAspect() {
  return getWidth() / window.innerHeight;
}

function addLights() {
  scene.add(new THREE.AmbientLight(0x404060, 0.6));

  const sun = new THREE.DirectionalLight(0xffeedd, 1.2);
  sun.position.set(20, 30, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x8888ff, 0.3);
  fill.position.set(-10, 10, -10);
  scene.add(fill);

  const point = new THREE.PointLight(0xffa500, 0.5, 30);
  point.position.set(5, 2, 4);
  scene.add(point);
}

function makeMat(color, opts = {}) {
  return new THREE.MeshPhongMaterial({
    color, transparent: opts.transparent || false,
    opacity: opts.opacity || 1, side: opts.side || THREE.FrontSide,
    wireframe: wireframe
  });
}

function buildVilla() {
  if (villaGroup) scene.remove(villaGroup);
  villaGroup = new THREE.Group();

  // 地基
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.5, 14),
    makeMat(0x333344)
  );
  base.position.set(8.5, -0.25, 6);
  base.receiveShadow = true;
  villaGroup.add(base);

  // 各楼层
  Object.entries(FLOORS).forEach(([key, floor]) => {
    const y = floor.height;
    floor.rooms.forEach(room => {
      const geo = new THREE.BoxGeometry(room.w, floor.h, room.d);
      const color = new THREE.Color(room.color);
      const mat = makeMat(color.getHex(), { transparent: true, opacity: 0.7 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(room.x + room.w/2, y + floor.h/2, room.z + room.d/2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { room: room.name, floor: floor.name };
      villaGroup.add(mesh);

      // 边框
      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x555577 }));
      line.position.copy(mesh.position);
      villaGroup.add(line);
    });

    // 楼板
    if (key !== '-1') {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(17, 0.15, 13),
        makeMat(0x444455, { transparent: true, opacity: 0.5 })
      );
      slab.position.set(8.5, y, 6);
      slab.receiveShadow = true;
      villaGroup.add(slab);
    }
  });

  // 玻璃幕墙效果 - 一层正面
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 4),
    makeMat(0x88ccff, { transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  glass.position.set(5, 2, -0.01);
  villaGroup.add(glass);

  // 屋顶
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(17, 0.3, 13),
    makeMat(0x555566)
  );
  roof.position.set(8.5, 11.15, 6);
  roof.castShadow = true;
  villaGroup.add(roof);

  // 屋顶栏杆
  for (let i = 0; i < 4; i++) {
    const isX = i < 2;
    const len = isX ? 17 : 13;
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? len : 0.1, 1, isX ? 0.1 : len),
      makeMat(0x666677)
    );
    const px = isX ? 8.5 : (i === 2 ? 0 : 17);
    const pz = !isX ? 6 : (i === 0 ? -0.5 : 12.5);
    rail.position.set(px, 11.8, pz);
    villaGroup.add(rail);
  }

  scene.add(villaGroup);
}

function buildExterior() {
  // 地面
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    makeMat(0x1a2a1a)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -3;
  ground.receiveShadow = true;
  scene.add(ground);

  // 泳池
  const poolGroup = new THREE.Group();
  const poolWater = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.1, 4),
    makeMat(0x2288cc, { transparent: true, opacity: 0.6 })
  );
  poolWater.position.set(8, -0.5, -4);
  poolGroup.add(poolWater);

  const poolEdge = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.3, 5),
    makeMat(0xcccccc)
  );
  poolEdge.position.set(8, -0.65, -4);
  poolGroup.add(poolEdge);

  // 泳池水波纹
  const poolInner = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 4),
    makeMat(0x115588, { transparent: true, opacity: 0.4 })
  );
  poolInner.rotation.x = -Math.PI / 2;
  poolInner.position.set(8, -0.44, -4);
  poolGroup.add(poolInner);
  scene.add(poolGroup);

  // 花园 - 草坪区域
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(25, 15),
    makeMat(0x2d5a2d)
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(8, -2.99, -10);
  scene.add(lawn);

  // 花园小径
  const path = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.05, 12),
    makeMat(0x998877)
  );
  path.position.set(8, -2.95, -10);
  scene.add(path);

  // 树木
  const treePositions = [[-5,-3,-8],[22,-3,-8],[-5,-3,-15],[22,-3,-15],[-3,-3,3],[20,-3,3],[-5,-3,10],[22,-3,10]];
  treePositions.forEach(([x, y, z]) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 2, 8),
      makeMat(0x8B4513)
    );
    trunk.position.set(x, y + 1, z);
    trunk.castShadow = true;
    scene.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 8, 8),
      makeMat(0x228B22)
    );
    crown.position.set(x, y + 3, z);
    crown.castShadow = true;
    scene.add(crown);
  });

  // 车道
  const driveway = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.05, 8),
    makeMat(0x444444)
  );
  driveway.position.set(-2, -2.97, 4);
  scene.add(driveway);

  // 围墙
  const wallMat = makeMat(0x555555, { transparent: true, opacity: 0.3 });
  [[-8, 0, 30, 0.2], [-8, 0, 0.2, 25], [22, 0, 0.2, 25], [-8, -18, 30, 0.2]].forEach(([x, z, w, d]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 2, d), wallMat);
    wall.position.set(x + w/2, -2, z - d/2);
    scene.add(wall);
  });
}

// 绘制CAD风格平面图
let selectedRoom = null;

function drawFloorPlan(floorKey) {
  const canvas = document.getElementById('floorplan');
  if (!canvas) return;

  // 修正canvas尺寸匹配实际显示尺寸
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  const ctx = canvas.getContext('2d');
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const W = rect.width, H = rect.height;
  const floor = FLOORS[floorKey];
  if (!floor) return;

  const scale = Math.min((W - 60) / 20, (H - 80) / 16);
  const ox = (W - 18 * scale) / 2, oy = 45;

  // CAD 背景颜色
  ctx.fillStyle = '#1a1a2a';
  ctx.fillRect(0, 0, W, H);

  // 绘制边框
  ctx.strokeStyle = '#4a4a5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // 绘制网格 (CAD风格)
  ctx.strokeStyle = '#2a2a3a';
  ctx.lineWidth = 0.5;
  const gridSize = scale;
  for (let x = 0; x <= 20; x++) {
    ctx.beginPath();
    ctx.moveTo(ox + x * gridSize, oy);
    ctx.lineTo(ox + x * gridSize, oy + 14 * gridSize);
    ctx.stroke();
  }
  for (let y = 0; y <= 14; y++) {
    ctx.beginPath();
    ctx.moveTo(ox, oy + y * gridSize);
    ctx.lineTo(ox + 20 * gridSize, oy + y * gridSize);
    ctx.stroke();
  }

  // 绘制墙体 (粗线)
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'square';

  // 绘制房间轮廓
  floor.rooms.forEach(room => {
    const rx = ox + room.x * scale;
    const ry = oy + room.z * scale;
    const rw = room.w * scale;
    const rh = room.d * scale;

    const isSelected = selectedRoom && selectedRoom.name === room.name && selectedRoom.floor === floor.name;

    // 墙体
    if (isSelected) {
      ctx.strokeStyle = '#7aa2f7';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#7aa2f7';
      ctx.shadowBlur = 10;
    } else {
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 0;
    }

    ctx.strokeRect(rx, ry, rw, rh);
    ctx.shadowBlur = 0;

    // 填充 (淡色，CAD风格)
    if (isSelected) {
      ctx.fillStyle = 'rgba(122, 162, 247, 0.15)';
      ctx.fillRect(rx, ry, rw, rh);
    }

    // 门的位置示意 (开口)
    ctx.strokeStyle = '#1a1a2a';
    ctx.lineWidth = 3;
    // 在每面墙随机位置开门洞
    if (room.w > 2) {
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.3, ry);
      ctx.lineTo(rx + rw * 0.4, ry);
      ctx.stroke();
    }
  });

  // 绘制房间文字标注 (CAD风格)
  ctx.font = `${Math.max(9, scale * 0.6)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  floor.rooms.forEach(room => {
    const cx = ox + (room.x + room.w/2) * scale;
    const cy = oy + (room.z + room.d/2) * scale;

    // 房间编号
    const roomNum = floor.rooms.indexOf(room) + 1;
    const isSel = selectedRoom && selectedRoom.name === room.name && selectedRoom.floor === floor.name;
    ctx.fillStyle = isSel ? '#7aa2f7' : '#888';
    ctx.font = `bold ${Math.max(10, scale * 0.65)}px "Courier New", monospace`;
    ctx.fillText(`${roomNum.toString().padStart(2, '0')}`, cx, cy - 8);

    // 房间名称
    ctx.fillStyle = isSel ? '#fff' : '#aaa';
    ctx.font = `${Math.max(8, scale * 0.5)}px "Courier New", monospace`;
    ctx.fillText(room.name, cx, cy + 5);

    // 尺寸标注 (CAD风格引线)
    drawCADDimension(ctx, cx, cy + room.d * scale / 2 + 12, `${room.w}m`, true, scale);
  });

  // 绘制整体尺寸标注
  drawCADDimensions(ctx, floor, ox, oy, scale);

  // 标题栏 (CAD风格)
  drawCADTitleBlock(ctx, W, H, floor, floorKey);

  // 指北针
  drawCADNorthArrow(ctx, W - 35, 50, 12);

  // 更新图例
  updateLegend(floor);

  // 存储绘图参数供点击检测使用
  canvas._floorKey = floorKey;
  canvas._scale = scale;
  canvas._ox = ox;
  canvas._oy = oy;
}

// CAD风格尺寸标注线
function drawCADDimension(ctx, x, y, text, isHorizontal, scale) {
  const tickSize = 4;
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 0.5;
  ctx.fillStyle = '#666';
  ctx.font = `${Math.max(7, scale * 0.4)}px "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  if (isHorizontal) {
    ctx.beginPath();
    ctx.moveTo(x - 8, y - tickSize);
    ctx.lineTo(x - 8, y + tickSize);
    ctx.moveTo(x + 8, y - tickSize);
    ctx.lineTo(x + 8, y + tickSize);
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.stroke();
    ctx.fillText(text, x, y + tickSize + 2);
  }
}

// 绘制整体尺寸标注
function drawCADDimensions(ctx, floor, ox, oy, scale) {
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 0.8;
  ctx.fillStyle = '#888';
  ctx.font = `${Math.max(7, scale * 0.4)}px "Courier New", monospace`;

  // 总长度标注 (顶部)
  const totalW = 17 * scale;
  const dimY = oy - 10;
  ctx.beginPath();
  ctx.moveTo(ox, dimY - 4);
  ctx.lineTo(ox, dimY + 4);
  ctx.moveTo(ox + totalW, dimY - 4);
  ctx.lineTo(ox + totalW, dimY + 4);
  ctx.moveTo(ox, dimY);
  ctx.lineTo(ox + totalW, dimY);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillText('17.0m', ox + totalW/2, dimY - 6);

  // 总宽度标注 (左侧)
  const totalD = 13 * scale;
  const dimX = ox - 10;
  ctx.beginPath();
  ctx.moveTo(dimX - 4, oy);
  ctx.lineTo(dimX + 4, oy);
  ctx.moveTo(dimX - 4, oy + totalD);
  ctx.lineTo(dimX + 4, oy + totalD);
  ctx.moveTo(dimX, oy);
  ctx.lineTo(dimX, oy + totalD);
  ctx.stroke();
  ctx.save();
  ctx.translate(dimX - 6, oy + totalD/2);
  ctx.rotate(-Math.PI/2);
  ctx.fillText('13.0m', 0, 0);
  ctx.restore();
}

// CAD风格标题栏
function drawCADTitleBlock(ctx, W, H, floor, floorKey) {
  const blockW = 120, blockH = 40;
  const bx = W - blockW - 8, by = H - blockH - 8;

  // 标题栏边框
  ctx.strokeStyle = '#4a4a5a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, blockW, blockH);

  // 内部分隔线
  ctx.beginPath();
  ctx.moveTo(bx, by + 15);
  ctx.lineTo(bx + blockW, by + 15);
  ctx.moveTo(bx + 70, by + 15);
  ctx.lineTo(bx + 70, by + blockH);
  ctx.stroke();

  // 文字
  ctx.fillStyle = '#7aa2f7';
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(floor.name + ' FLOOR PLAN', bx + 5, by + 3);

  ctx.fillStyle = '#888';
  ctx.font = '9px "Courier New", monospace';
  ctx.fillText('PROJECT: VILLA', bx + 5, by + 18);
  ctx.fillText('SCALE: 1:100', bx + 5, by + 30);
  ctx.fillText('DATE: 2025.02', bx + 75, by + 18);
  ctx.fillText('DWG: FL-' + floorKeyToNum(floorKey), bx + 75, by + 30);
}

function floorKeyToNum(key) {
  const map = {'-1': 'B1', '0': 'F1', '1': 'F2', '2': 'F3'};
  return map[key] || key;
}

// CAD风格指北针
function drawCADNorthArrow(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);

  // 圆圈
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.stroke();

  // 箭头
  ctx.fillStyle = '#888';
  ctx.beginPath();
  ctx.moveTo(0, -size + 2);
  ctx.lineTo(size - 3, size - 2);
  ctx.lineTo(0, size - 6);
  ctx.closePath();
  ctx.fill();

  // N字母
  ctx.fillStyle = '#7aa2f7';
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -size/2);

  ctx.restore();
}

function updateLegend(floor) {
  const el = document.getElementById('roomLegend');
  if (!el) return;
  el.innerHTML = floor.rooms.map((r, i) => `
    <div class="legend-item" style="font-family:'Courier New',monospace">
      <span style="color:#666;background:#222;padding:1px 4px;border-radius:2px;margin-right:4px">${(i+1).toString().padStart(2,'0')}</span>
      <span style="color:#aaa">${r.name}</span>
      <span style="color:#666;margin-left:auto">${(r.w*r.d).toFixed(0)}㎡</span>
    </div>
  `).join('');
}

function handleFloorplanClick(e) {
  const canvas = document.getElementById('floorplan');
  if (!canvas || !canvas._floorKey) return;

  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  const floor = FLOORS[canvas._floorKey];
  const scale = canvas._scale, ox = canvas._ox, oy = canvas._oy;

  selectedRoom = null;
  for (const room of floor.rooms) {
    const rx = ox + room.x * scale;
    const ry = oy + room.z * scale;
    const rw = room.w * scale;
    const rh = room.d * scale;

    if (mx >= rx && mx <= rx + rw && my >= ry && my <= ry + rh) {
      selectedRoom = { ...room, floor: floor.name };
      break;
    }
  }

  drawFloorPlan(canvas._floorKey);

  // 显示选中房间信息
  const legend = document.getElementById('roomLegend');
  if (selectedRoom && legend) {
    const area = (selectedRoom.w * selectedRoom.d).toFixed(1);
    const roomNum = floor.rooms.findIndex(r => r.name === selectedRoom.name) + 1;
    legend.innerHTML = `
      <div style="width:100%;padding:10px;background:rgba(122,162,247,0.1);border:1px solid #333;border-radius:4px;font-family:'Courier New',monospace;font-size:10px;line-height:1.8">
        <div style="color:#7aa2f7;font-size:12px;margin-bottom:6px;border-bottom:1px solid #333;padding-bottom:4px">
          房间编号: ${(roomNum).toString().padStart(2,'0')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
          <div style="color:#888">名称:</div><div style="color:#fff">${selectedRoom.name}</div>
          <div style="color:#888">尺寸:</div><div style="color:#fff">${selectedRoom.w}m × ${selectedRoom.d}m</div>
          <div style="color:#888">面积:</div><div style="color:#7aa2f7">${area} ㎡</div>
          <div style="color:#888">楼层:</div><div style="color:#fff">${floor.name}</div>
        </div>
      </div>
    `;
  }
}

function setupUI() {
  // Tab切换
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'floors') {
        setTimeout(() => drawFloorPlan(String(currentFloor)), 50);
      }
    };
  });

  // 楼层切换 - 自动切换到平面图标签页
  document.querySelectorAll('.floor-btn').forEach(btn => {
    btn.onclick = () => {
      // 切换到楼层平面标签页
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      const floorsTab = document.querySelector('.tab-btn[data-tab="floors"]');
      floorsTab.classList.add('active');
      document.getElementById('tab-floors').classList.add('active');

      // 更新楼层按钮状态
      document.querySelectorAll('.floor-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFloor = parseInt(btn.dataset.floor);

      // 绘制平面图并高亮3D模型
      setTimeout(() => {
        drawFloorPlan(String(currentFloor));
        highlightFloor(currentFloor);
      }, 50);
    };
  });

  // 视图切换
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentView = btn.dataset.view;
      updateView();
    };
  });

  // 控制按钮
  document.getElementById('btnReset').onclick = () => {
    camera.position.set(30, 25, 30);
    controls.target.set(8, 4, 5);
  };

  document.getElementById('btnAuto').onclick = () => {
    autoRotate = !autoRotate;
    document.getElementById('btnAuto').textContent = autoRotate ? '⏸' : '▶';
  };

  document.getElementById('btnWireframe').onclick = () => {
    wireframe = !wireframe;
    buildVilla();
  };

  // 鼠标悬停提示
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const tooltip = document.getElementById('tooltip');

  renderer.domElement.addEventListener('mousemove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(villaGroup ? villaGroup.children : []);

    const hit = intersects.find(i => i.object.userData.room);
    if (hit) {
      tooltip.style.opacity = 1;
      tooltip.style.left = (e.clientX + 15) + 'px';
      tooltip.style.top = (e.clientY - 10) + 'px';
      tooltip.innerHTML = `<strong>${hit.object.userData.room}</strong><br><span style="color:#888">${hit.object.userData.floor}</span>`;
    } else {
      tooltip.style.opacity = 0;
    }
  });

  // 平面图canvas点击事件
  const floorCanvas = document.getElementById('floorplan');
  if (floorCanvas) {
    floorCanvas.style.cursor = 'pointer';
    floorCanvas.addEventListener('click', handleFloorplanClick);
  }
}

function highlightFloor(floorIdx) {
  if (!villaGroup) return;
  const floor = FLOORS[String(floorIdx)];
  if (!floor) return;

  villaGroup.children.forEach(child => {
    if (child.material && child.material.opacity !== undefined && child.userData.room) {
      const isTarget = child.userData.floor === floor.name;
      child.material.opacity = isTarget ? 0.9 : 0.15;
    }
  });

  // 移动相机到该楼层
  const targetY = floor.height + floor.h / 2;
  const startY = controls.target.y;
  const startTime = Date.now();
  const dur = 800;

  function animateCamera() {
    const t = Math.min((Date.now() - startTime) / dur, 1);
    const ease = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2;
    controls.target.y = startY + (targetY - startY) * ease;
    if (t < 1) requestAnimationFrame(animateCamera);
    else {
      // 恢复透明度
      setTimeout(() => {
        villaGroup.children.forEach(child => {
          if (child.material && child.material.opacity !== undefined && child.userData.room) {
            child.material.opacity = 0.7;
          }
        });
      }, 2000);
    }
  }
  animateCamera();
}

function updateView() {
  const dur = 1000;
  let targetPos, targetLook;

  switch (currentView) {
    case '3d':
      targetPos = { x: 30, y: 25, z: 30 };
      targetLook = { x: 8, y: 4, z: 5 };
      break;
    case 'floor':
      targetPos = { x: 8, y: 35, z: 6 };
      targetLook = { x: 8, y: 0, z: 6 };
      break;
    case 'section':
      targetPos = { x: 8, y: 8, z: 40 };
      targetLook = { x: 8, y: 4, z: 0 };
      break;
  }

  const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
  const startLook = { x: controls.target.x, y: controls.target.y, z: controls.target.z };
  const startTime = Date.now();

  function animateView() {
    const t = Math.min((Date.now() - startTime) / dur, 1);
    const ease = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2;

    camera.position.set(
      startPos.x + (targetPos.x - startPos.x) * ease,
      startPos.y + (targetPos.y - startPos.y) * ease,
      startPos.z + (targetPos.z - startPos.z) * ease
    );
    controls.target.set(
      startLook.x + (targetLook.x - startLook.x) * ease,
      startLook.y + (targetLook.y - startLook.y) * ease,
      startLook.z + (targetLook.z - startLook.z) * ease
    );

    if (t < 1) requestAnimationFrame(animateView);
  }
  animateView();
}

function onResize() {
  camera.aspect = getAspect();
  camera.updateProjectionMatrix();
  renderer.setSize(getWidth(), window.innerHeight);
}

let time = 0;
function animate() {
  requestAnimationFrame(animate);
  time += 0.01;

  if (autoRotate) {
    const r = 35;
    camera.position.x = Math.cos(time * 0.15) * r;
    camera.position.z = Math.sin(time * 0.15) * r;
    camera.position.y = 20 + Math.sin(time * 0.1) * 5;
    controls.target.set(8, 4, 5);
  }

  // 泳池水波动画
  scene.children.forEach(child => {
    if (child.children) {
      child.children.forEach(c => {
        if (c.material && c.material.color && c.material.color.getHex() === 0x2288cc) {
          c.position.y = -0.5 + Math.sin(time * 2) * 0.03;
        }
      });
    }
  });

  controls.update();
  renderer.render(scene, camera);
}

init();
