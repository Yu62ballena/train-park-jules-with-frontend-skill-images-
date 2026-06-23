import * as THREE from 'three';

export class SceneSetup {
    constructor(containerId) {
        this.container = document.getElementById(containerId);

        // Setup Scene
        this.scene = new THREE.Scene();
        // Light pastel sky background
        this.scene.background = new THREE.Color(0xcce7ff);
        this.scene.fog = new THREE.FogExp2(0xcce7ff, 0.005);

        // Setup Camera (Isometric-ish overhead view)
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 1, 1000);
        this.camera.position.set(50, 40, 50);
        this.camera.lookAt(0, 0, 0);

        // Setup Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Setup Lights
        this.setupLights();

        // Setup Environment (Ground, Mountains)
        this.setupEnvironment();

        // Handle Resize
        window.addEventListener('resize', this.onWindowResize.bind(this), false);
    }

    setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(50, 100, 20);
        dirLight.castShadow = true;
        dirLight.shadow.camera.top = 100;
        dirLight.shadow.camera.bottom = -100;
        dirLight.shadow.camera.left = -100;
        dirLight.shadow.camera.right = 100;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        this.scene.add(dirLight);
    }

    setupEnvironment() {
        // Ground Plane
        const groundGeo = new THREE.PlaneGeometry(500, 500);
        // Green grassy color
        const groundMat = new THREE.MeshLambertMaterial({ color: 0x98FB98 });
        this.ground = new THREE.Mesh(groundGeo, groundMat);
        this.ground.rotation.x = -Math.PI / 2;
        this.ground.receiveShadow = true;
        this.scene.add(this.ground);

        // Grid Helper
        const gridHelper = new THREE.GridHelper(100, 50, 0x000000, 0x000000);
        gridHelper.material.opacity = 0.1;
        gridHelper.material.transparent = true;
        gridHelper.position.y = 0.1; // Slightly above ground to prevent z-fighting
        this.scene.add(gridHelper);

        // Add some simple mountain shapes in the background
        this.createMountain(-80, 0, -100, 40, 50);
        this.createMountain(80, 0, -120, 60, 70);
        this.createMountain(120, 0, -60, 30, 40);
        this.createMountain(-150, 0, -50, 50, 60);
    }

    createMountain(x, y, z, radius, height) {
        const geometry = new THREE.ConeGeometry(radius, height, 4);
        const material = new THREE.MeshLambertMaterial({ color: 0x76c876 }); // Darker green
        const mountain = new THREE.Mesh(geometry, material);
        mountain.position.set(x, height / 2, z);
        mountain.rotation.y = Math.PI / 4; // Rotate to look like a pyramid
        mountain.receiveShadow = true;
        this.scene.add(mountain);

        // Snow cap
        const capGeo = new THREE.ConeGeometry(radius * 0.4, height * 0.4, 4);
        const capMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(x, height - (height * 0.4 / 2) + 0.1, z);
        cap.rotation.y = Math.PI / 4;
        this.scene.add(cap);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    render() {
        this.renderer.render(this.scene, this.camera);
    }
}
