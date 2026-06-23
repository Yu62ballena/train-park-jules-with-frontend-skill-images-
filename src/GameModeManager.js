import * as THREE from 'three';

export class GameModeManager {
    constructor(scene, trackManager) {
        this.scene = scene;
        this.trackManager = trackManager;

        this.currentMode = 'free'; // 'free', 'template', 'preset'
        this.templateGroup = new THREE.Group();
        this.scene.add(this.templateGroup);

        this.initUI();
    }

    initUI() {
        const modes = ['free', 'template', 'preset'];
        modes.forEach(mode => {
            document.getElementById(`btn-mode-${mode}`).addEventListener('click', (e) => {
                // Update active class
                modes.forEach(m => document.getElementById(`btn-mode-${m}`).classList.remove('active'));
                e.target.classList.add('active');

                this.setMode(mode);
            });
        });
    }

    setMode(mode) {
        if (this.currentMode === mode) return;
        this.currentMode = mode;

        // Clear everything first
        this.trackManager.clearAll();

        // Clear templates
        while(this.templateGroup.children.length > 0){
            this.templateGroup.remove(this.templateGroup.children[0]);
        }

        if (mode === 'template') {
            this.loadTemplate();
        } else if (mode === 'preset') {
            this.loadPreset();
        }
    }

    loadTemplate() {
        // Create a simple loop as a ghost template
        const trackData = [
            { type: 'straight', x: 0, z: 0, rot: 0 },
            { type: 'straight', x: 0, z: -10, rot: 0 },
            { type: 'curve', x: 0, z: -20, rot: 0 },
            { type: 'curve', x: 10, z: -20, rot: -Math.PI/2 },
            { type: 'straight', x: 20, z: -10, rot: 0 },
            { type: 'straight', x: 20, z: 0, rot: 0 },
            { type: 'curve', x: 20, z: 10, rot: -Math.PI },
            { type: 'curve', x: 10, z: 10, rot: Math.PI/2 }
        ];

        trackData.forEach(data => {
            let mesh;
            switch(data.type) {
                case 'straight': mesh = this.trackManager.createStraightTrack(); break;
                case 'curve': mesh = this.trackManager.createCurveTrack(); break;
            }

            if (mesh) {
                mesh.position.set(data.x, 0, data.z);
                mesh.rotation.y = data.rot;

                // Make ghosty
                mesh.traverse(child => {
                    if (child.isMesh) {
                        child.material = child.material.clone();
                        child.material.transparent = true;
                        child.material.opacity = 0.3;
                        child.material.color.setHex(0xffff00); // Yellowish tint for template
                    }
                });

                this.templateGroup.add(mesh);
            }
        });
    }

    loadPreset() {
        // Load a fully functional simple loop that the user can immediately play
        const trackData = [
            { type: 'straight', x: 0, z: 0, rot: 0 },
            { type: 'straight', x: 0, z: -10, rot: 0 },
            { type: 'curve', x: 0, z: -20, rot: 0 },
            { type: 'curve', x: 10, z: -20, rot: -Math.PI/2 },
            { type: 'straight', x: 20, z: -10, rot: 0 },
            { type: 'straight', x: 20, z: 0, rot: 0 },
            { type: 'curve', x: 20, z: 10, rot: -Math.PI },
            { type: 'curve', x: 10, z: 10, rot: Math.PI/2 }
        ];

        trackData.forEach(data => {
            let mesh;
            switch(data.type) {
                case 'straight': mesh = this.trackManager.createStraightTrack(); break;
                case 'curve': mesh = this.trackManager.createCurveTrack(); break;
            }

            if (mesh) {
                mesh.position.set(data.x, 0, data.z);
                mesh.rotation.y = data.rot;
                mesh.updateMatrixWorld(true);
                this.trackManager.addTrack(mesh);
            }
        });
    }
}
