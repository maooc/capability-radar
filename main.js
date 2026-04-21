import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a1a3e);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 50, 50);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas'), antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(50, 100, 50);
scene.add(directionalLight);

const radarGroup = new THREE.Group();
scene.add(radarGroup);

// 雷达图数据
const dimensions = ['性能', '价格', '品质', '服务', '创新', '易用'];
const datasets = {
    productA: { name: '产品A', values: [85, 70, 90, 80, 75, 85], color: 0xff6b6b },
    productB: { name: '产品B', values: [75, 90, 70, 85, 80, 75], color: 0x4ecdc4 },
    productC: { name: '产品C', values: [90, 65, 85, 75, 90, 80], color: 0x45b7d1 }
};

function createRadarChart(datasetKey) {
    radarGroup.clear();
    
    const data = datasets[datasetKey];
    const radius = 20;
    const levels = 5;
    const angleStep = (Math.PI * 2) / dimensions.length;
    
    // 绘制网格
    for (let i = 1; i <= levels; i++) {
        const levelRadius = (radius / levels) * i;
        const points = [];
        
        for (let j = 0; j <= dimensions.length; j++) {
            const angle = j * angleStep - Math.PI / 2;
            const x = Math.cos(angle) * levelRadius;
            const z = Math.sin(angle) * levelRadius;
            points.push(new THREE.Vector3(x, 0, z));
        }
        
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0x444444 });
        const line = new THREE.Line(geometry, material);
        radarGroup.add(line);
    }
    
    // 绘制轴线
    dimensions.forEach((dim, index) => {
        const angle = index * angleStep - Math.PI / 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        
        const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, 0, z)];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color: 0x666666 });
        const line = new THREE.Line(geometry, material);
        radarGroup.add(line);
        
        // 维度标签
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 64;
        context.fillStyle = 'white';
        context.font = 'bold 16px Arial';
        context.textAlign = 'center';
        context.fillText(dim, 64, 40);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(x * 1.2, 2, z * 1.2);
        sprite.scale.set(6, 3, 1);
        radarGroup.add(sprite);
    });
    
    // 绘制数据区域
    const dataPoints = [];
    data.values.forEach((value, index) => {
        const angle = index * angleStep - Math.PI / 2;
        const r = (value / 100) * radius;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        dataPoints.push(new THREE.Vector3(x, value / 5, z));
    });
    dataPoints.push(dataPoints[0].clone());
    
    // 创建填充面
    const shape = new THREE.Shape();
    dataPoints.forEach((point, index) => {
        if (index === 0) {
            shape.moveTo(point.x, point.z);
        } else {
            shape.lineTo(point.x, point.z);
        }
    });
    
    const extrudeSettings = { depth: 2, bevelEnabled: false };
    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    const material = new THREE.MeshPhongMaterial({ 
        color: data.color,
        transparent: true,
        opacity: 0.5
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = Math.PI / 2;
    radarGroup.add(mesh);
    
    // 绘制数据线
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(dataPoints);
    const lineMaterial = new THREE.LineBasicMaterial({ color: data.color, linewidth: 3 });
    const line = new THREE.Line(lineGeometry, lineMaterial);
    radarGroup.add(line);
    
    // 数据点
    dataPoints.slice(0, -1).forEach((point, index) => {
        const sphereGeometry = new THREE.SphereGeometry(1, 16, 16);
        const sphereMaterial = new THREE.MeshPhongMaterial({ color: data.color });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.copy(point);
        sphere.userData = { dimension: dimensions[index], value: data.values[index] };
        radarGroup.add(sphere);
    });
    
    // 更新图例
    document.getElementById('legend').innerHTML = `
        <div style="color: #${data.color.toString(16).padStart(6, '0')}">
            ● ${data.name}
        </div>
    `;
}

createRadarChart('productA');

// 鼠标交互
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const tooltip = document.getElementById('tooltip');

window.addEventListener('mousemove', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(radarGroup.children);

    let found = false;
    for (let intersect of intersects) {
        if (intersect.object.userData.dimension) {
            const data = intersect.object.userData;
            tooltip.style.display = 'block';
            tooltip.style.left = event.clientX + 10 + 'px';
            tooltip.style.top = event.clientY + 10 + 'px';
            tooltip.innerHTML = `
                <strong>${data.dimension}</strong><br>
                数值: ${data.value}
            `;
            document.body.style.cursor = 'pointer';
            found = true;
            break;
        }
    }
    
    if (!found) {
        tooltip.style.display = 'none';
        document.body.style.cursor = 'default';
    }
});

let autoRotate = false;
function animate() {
    requestAnimationFrame(animate);
    
    if (autoRotate) {
        radarGroup.rotation.y += 0.005;
    }
    
    controls.update();
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById('datasetSelect').addEventListener('change', (e) => {
    createRadarChart(e.target.value);
});

document.getElementById('rotateBtn').addEventListener('click', () => {
    autoRotate = !autoRotate;
});
