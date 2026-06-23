import * as THREE from 'three';
import { TRACK_SIZE } from './TrackManager.js';

export class InteractionManager {
    constructor(scene, camera, renderer, trackManager) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.trackManager = trackManager;

        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        this.currentTool = 'straight'; // default
        this.ghostMesh = null;
        this.ghostRotation = 0; // 0, PI/2, PI, 3PI/2

        // Setup invisible plane for raycasting
        const planeGeo = new THREE.PlaneGeometry(1000, 1000);
        this.plane = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ visible: false }));
        this.plane.rotation.x = -Math.PI / 2;
        this.scene.add(this.plane);

        this.initEventListeners();
        this.updateGhostMesh();
    }

    initEventListeners() {
        const dom = this.renderer.domElement;
        dom.addEventListener('mousemove', this.onMouseMove.bind(this), false);
        dom.addEventListener('mousedown', this.onMouseDown.bind(this), false);
        dom.addEventListener('contextmenu', this.onContextMenu.bind(this), false); // Right click to rotate

        // UI Toolbar setup
        document.querySelectorAll('.track-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.track-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentTool = e.target.dataset.type;
                this.updateGhostMesh();
            });
        });

        document.getElementById('btn-clear-all').addEventListener('click', () => {
            this.trackManager.clearAll();
        });
    }

    updateGhostMesh() {
        if (this.ghostMesh) {
            this.scene.remove(this.ghostMesh);
        }

        if (this.currentTool === 'delete') {
            this.ghostMesh = null;
            return;
        }

        switch (this.currentTool) {
            case 'straight':
                this.ghostMesh = this.trackManager.createStraightTrack();
                break;
            case 'curve':
                this.ghostMesh = this.trackManager.createCurveTrack();
                break;
            case 'cross':
                this.ghostMesh = this.trackManager.createCrossTrack();
                break;
            case 'slopeUp':
                this.ghostMesh = this.trackManager.createSlopeUpTrack();
                break;
            case 'slopeDown':
                this.ghostMesh = this.trackManager.createSlopeDownTrack();
                break;
        }

        if (this.ghostMesh) {
            // Make ghost translucent
            this.ghostMesh.traverse((child) => {
                if (child.isMesh) {
                    child.material = child.material.clone();
                    child.material.transparent = true;
                    child.material.opacity = 0.5;
                }
            });
            this.ghostMesh.rotation.y = this.ghostRotation;
            this.scene.add(this.ghostMesh);
        }
    }

    onMouseMove(event) {
        event.preventDefault();

        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        if (this.ghostMesh) {
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const intersects = this.raycaster.intersectObject(this.plane);

            if (intersects.length > 0) {
                const intersect = intersects[0];

                // Snap to grid
                const snapX = Math.round(intersect.point.x / TRACK_SIZE) * TRACK_SIZE;
                const snapZ = Math.round(intersect.point.z / TRACK_SIZE) * TRACK_SIZE;

                this.ghostMesh.position.set(snapX, 0, snapZ);

                // Basic check for snapping to existing tracks
                this.checkSnapping();
            }
        }
    }

    checkSnapping() {
        // Very basic snapping: if close to an existing track's connector, align.
        // For a full implementation, we'd check distances between world positions of connectors.
        // For now, grid snapping handles most alignment.
    }

    onMouseDown(event) {
        event.preventDefault();

        if (event.button !== 0) return; // Only left click

        this.raycaster.setFromCamera(this.mouse, this.camera);

        if (this.currentTool === 'delete') {
            const intersects = this.raycaster.intersectObjects(this.trackManager.tracks, true);
            if (intersects.length > 0) {
                // Find root group
                let object = intersects[0].object;
                while (object.parent && object.parent.type !== 'Scene' && object.parent !== this.scene) {
                    if (object.userData && object.userData.type) break; // Found the track group
                    object = object.parent;
                }
                this.trackManager.removeTrack(object);
            }
        } else if (this.ghostMesh) {
            // Place track
            let newTrack;
            switch (this.currentTool) {
                case 'straight': newTrack = this.trackManager.createStraightTrack(); break;
                case 'curve': newTrack = this.trackManager.createCurveTrack(); break;
                case 'cross': newTrack = this.trackManager.createCrossTrack(); break;
                case 'slopeUp': newTrack = this.trackManager.createSlopeUpTrack(); break;
                case 'slopeDown': newTrack = this.trackManager.createSlopeDownTrack(); break;
            }

            newTrack.position.copy(this.ghostMesh.position);
            newTrack.rotation.copy(this.ghostMesh.rotation);
            newTrack.updateMatrixWorld(true);

            this.trackManager.addTrack(newTrack);
        }
    }

    onContextMenu(event) {
        event.preventDefault();
        // Right click to rotate the ghost mesh
        if (this.ghostMesh) {
            this.ghostRotation += Math.PI / 2;
            this.ghostMesh.rotation.y = this.ghostRotation;

            // If curve, we might need to adjust position offset to stay on grid nicely,
            // but for simple grid snapping, keeping center rotation is usually okay if geometry is centered.
        }
    }
}
