import * as THREE from 'three';
import { TRACK_SIZE, TRACK_HEIGHT } from './TrackManager.js';

export class TrainManager {
    constructor(scene, trackManager) {
        this.scene = scene;
        this.trackManager = trackManager;

        this.trains = [];
        this.currentTrainType = 'shinkansen';

        this.activeTrain = null;
        this.isPlaying = false;

        // Simple train state for movement
        this.trainParams = {
            progress: 0,
            speed: 0.05, // Grid units per frame approx
            currentTrackIndex: -1,
            direction: 1 // 1 for forward along track connector 0->1
        };

        this.initUI();
    }

    initUI() {
        document.getElementById('btn-train-shinkansen').addEventListener('click', (e) => {
            this.setTrainType('shinkansen');
            e.target.classList.add('active');
            document.getElementById('btn-train-steam').classList.remove('active');
        });

        document.getElementById('btn-train-steam').addEventListener('click', (e) => {
            this.setTrainType('steam');
            e.target.classList.add('active');
            document.getElementById('btn-train-shinkansen').classList.remove('active');
        });

        document.getElementById('btn-play-train').addEventListener('click', (e) => {
            this.isPlaying = !this.isPlaying;
            e.target.innerText = this.isPlaying ? '■' : '▶';
            e.target.style.background = this.isPlaying ? '#f44336' : '#4CAF50';

            if (this.isPlaying && !this.activeTrain) {
                this.spawnTrain();
            }
        });
    }

    setTrainType(type) {
        this.currentTrainType = type;
        if (this.activeTrain) {
            // Replace visual model if train exists
            const pos = this.activeTrain.position.clone();
            const rot = this.activeTrain.rotation.clone();
            this.scene.remove(this.activeTrain);
            this.activeTrain = this.createTrainMesh(type);
            this.activeTrain.position.copy(pos);
            this.activeTrain.rotation.copy(rot);
            this.scene.add(this.activeTrain);
        }
    }

    createTrainMesh(type) {
        const group = new THREE.Group();

        if (type === 'shinkansen') {
            // Bullet train: Long, white with a blue stripe, aerodynamic nose
            const bodyGeo = new THREE.BoxGeometry(2, 2.5, 6);
            const bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
            const body = new THREE.Mesh(bodyGeo, bodyMat);
            body.position.y = 1.25;
            group.add(body);

            // Nose
            const noseGeo = new THREE.CylinderGeometry(0.1, 1.5, 3, 4);
            const nose = new THREE.Mesh(noseGeo, bodyMat);
            nose.rotation.x = Math.PI / 2;
            nose.rotation.y = Math.PI / 4;
            nose.position.set(0, 1.25, 4.5);
            group.add(nose);

            // Blue stripe
            const stripeGeo = new THREE.BoxGeometry(2.1, 0.5, 6);
            const stripeMat = new THREE.MeshLambertMaterial({ color: 0x0033cc });
            const stripe = new THREE.Mesh(stripeGeo, stripeMat);
            stripe.position.y = 1;
            group.add(stripe);

            const noseStripeGeo = new THREE.CylinderGeometry(0.1, 1.55, 3, 4);
            const noseStripe = new THREE.Mesh(noseStripeGeo, stripeMat);
            noseStripe.rotation.x = Math.PI / 2;
            noseStripe.rotation.y = Math.PI / 4;
            noseStripe.position.set(0, 1, 4.5);
            noseStripe.scale.set(1, 0.2, 1);
            group.add(noseStripe);

        } else if (type === 'steam') {
            // Steam Locomotive: Black, cylindrical boiler, chimney, cabin
            const boilerGeo = new THREE.CylinderGeometry(1, 1, 5);
            const blackMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
            const boiler = new THREE.Mesh(boilerGeo, blackMat);
            boiler.rotation.x = Math.PI / 2;
            boiler.position.set(0, 1.5, 1);
            group.add(boiler);

            // Cabin
            const cabinGeo = new THREE.BoxGeometry(2.5, 3, 2.5);
            const cabin = new THREE.Mesh(cabinGeo, blackMat);
            cabin.position.set(0, 1.5, -2);
            group.add(cabin);

            // Chimney
            const chimGeo = new THREE.CylinderGeometry(0.3, 0.4, 1.5);
            const chim = new THREE.Mesh(chimGeo, blackMat);
            chim.position.set(0, 2.5, 2.5);
            group.add(chim);

            // Gold trim
            const trimGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.2);
            const goldMat = new THREE.MeshLambertMaterial({ color: 0xffd700 });
            const trim1 = new THREE.Mesh(trimGeo, goldMat);
            trim1.rotation.x = Math.PI / 2;
            trim1.position.set(0, 1.5, 3);
            group.add(trim1);
        }

        // Lift train to rest on rails
        group.position.y = TRACK_HEIGHT + 0.2;
        group.castShadow = true;

        // Ensure all parts cast/receive shadows
        group.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        return group;
    }

    spawnTrain() {
        if (this.trackManager.tracks.length === 0) return;

        // Spawn on the first placed track
        const startTrack = this.trackManager.tracks[0];

        this.activeTrain = this.createTrainMesh(this.currentTrainType);

        // Initialize position
        this.trainParams.currentTrackIndex = 0;
        this.trainParams.progress = 0;

        this.updateTrainPosition();
        this.scene.add(this.activeTrain);
    }

    update() {
        if (!this.isPlaying || !this.activeTrain || this.trackManager.tracks.length === 0) return;

        // Very simplified movement logic for MVP:
        // Move along Z axis of current track's local space.
        // When reaching the end of a track piece, look for the next connected track.

        this.trainParams.progress += this.trainParams.speed * this.trainParams.direction;

        if (this.trainParams.progress > TRACK_SIZE / 2 || this.trainParams.progress < -TRACK_SIZE / 2) {
            // Find next track
            this.findNextTrack();
        }

        this.updateTrainPosition();
    }

    findNextTrack() {
        const currentTrack = this.trackManager.tracks[this.trainParams.currentTrackIndex];
        if (!currentTrack) return;

        currentTrack.updateMatrixWorld();

        // Calculate where the train is trying to go in world space
        const localExitPos = new THREE.Vector3(0, 0, this.trainParams.progress > 0 ? TRACK_SIZE/2 : -TRACK_SIZE/2);
        const worldExitPos = localExitPos.applyMatrix4(currentTrack.matrixWorld);

        // Find track that has a connector near worldExitPos
        let found = false;

        for (let i = 0; i < this.trackManager.tracks.length; i++) {
            if (i === this.trainParams.currentTrackIndex) continue;

            const track = this.trackManager.tracks[i];
            track.updateMatrixWorld();

            // For simple grid layouts, check if centers are close (manhattan dist)
            // A more robust system would check connector positions explicitly.
            const dist = track.position.distanceTo(worldExitPos);

            if (dist < TRACK_SIZE) {
                // Determine new progress and direction based on relative orientation
                this.trainParams.currentTrackIndex = i;

                // Hacky way to snap to the start of the new track based on distance
                // In a full graph implementation, nodes/edges would handle this perfectly.
                const localStartPos = track.worldToLocal(worldExitPos.clone());

                if (localStartPos.z > 0) {
                    this.trainParams.progress = TRACK_SIZE/2;
                    this.trainParams.direction = -1;
                } else {
                    this.trainParams.progress = -TRACK_SIZE/2;
                    this.trainParams.direction = 1;
                }

                found = true;
                break;
            }
        }

        if (!found) {
            // Hit end of line, reverse direction
            this.trainParams.direction *= -1;
            this.trainParams.progress += this.trainParams.speed * this.trainParams.direction;
        }
    }

    updateTrainPosition() {
        if (!this.activeTrain || this.trainParams.currentTrackIndex === -1) return;

        const track = this.trackManager.tracks[this.trainParams.currentTrackIndex];
        if (!track) return;

        // Calculate local position
        const localPos = new THREE.Vector3(0, TRACK_HEIGHT + 0.2, this.trainParams.progress);

        // If it's a curve, calculate position on arc
        if (track.userData.type === 'curve') {
             // simplified curve logic: map linear progress to arc angle
             const t = (this.trainParams.progress + TRACK_SIZE/2) / TRACK_SIZE; // 0 to 1
             const angle = t * Math.PI / 2;
             const r = TRACK_SIZE - TRACK_WIDTH/2;
             localPos.x = Math.cos(angle) * r - TRACK_SIZE/2;
             localPos.z = -Math.sin(angle) * r + TRACK_SIZE/2;

             // Tangent for rotation
             const tx = -Math.sin(angle);
             const tz = -Math.cos(angle);

             // Set world position
             const worldPos = localPos.clone().applyMatrix4(track.matrixWorld);
             this.activeTrain.position.copy(worldPos);

             // Set rotation
             const lookAtLocal = new THREE.Vector3(localPos.x + tx*this.trainParams.direction, localPos.y, localPos.z + tz*this.trainParams.direction);
             const lookAtWorld = lookAtLocal.applyMatrix4(track.matrixWorld);
             this.activeTrain.lookAt(lookAtWorld);

        } else {
             // Straight / Slopes
             const worldPos = localPos.clone().applyMatrix4(track.matrixWorld);
             this.activeTrain.position.copy(worldPos);

             // Handle slopes Y pos
             if (track.userData.type === 'slopeUp') {
                 // Adjust Y based on progress
                 const slopeFactor = (this.trainParams.progress + TRACK_SIZE/2) / TRACK_SIZE;
                 this.activeTrain.position.y += slopeFactor * (TRACK_SIZE/2);
             } else if (track.userData.type === 'slopeDown') {
                 const slopeFactor = (TRACK_SIZE/2 - this.trainParams.progress) / TRACK_SIZE;
                 this.activeTrain.position.y += slopeFactor * (TRACK_SIZE/2);
             }

             // Rotation
             const lookAtLocal = new THREE.Vector3(0, localPos.y, this.trainParams.progress + this.trainParams.direction);
             const lookAtWorld = lookAtLocal.applyMatrix4(track.matrixWorld);
             this.activeTrain.lookAt(lookAtWorld);
        }
    }
}
