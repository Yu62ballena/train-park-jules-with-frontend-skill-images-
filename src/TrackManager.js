import * as THREE from 'three';

// Constants for track dimensions
export const TRACK_SIZE = 10; // Grid size unit
export const TRACK_WIDTH = 4;
export const TRACK_HEIGHT = 0.5;

const trackMaterial = new THREE.MeshLambertMaterial({ color: 0x4A90E2 }); // Blue plastic
const railMaterial = new THREE.MeshLambertMaterial({ color: 0xcccccc }); // Silver rails

export class TrackManager {
    constructor(scene) {
        this.scene = scene;
        this.tracks = []; // Store placed tracks
    }

    createStraightTrack() {
        const group = new THREE.Group();

        // Base bed
        const bedGeo = new THREE.BoxGeometry(TRACK_WIDTH, TRACK_HEIGHT, TRACK_SIZE);
        const bed = new THREE.Mesh(bedGeo, trackMaterial);
        bed.position.y = TRACK_HEIGHT / 2;
        bed.castShadow = true;
        bed.receiveShadow = true;
        group.add(bed);

        // Rails
        const railGeo = new THREE.BoxGeometry(0.2, TRACK_HEIGHT + 0.2, TRACK_SIZE);
        const leftRail = new THREE.Mesh(railGeo, railMaterial);
        leftRail.position.set(-1, TRACK_HEIGHT / 2 + 0.1, 0);
        group.add(leftRail);

        const rightRail = new THREE.Mesh(railGeo, railMaterial);
        rightRail.position.set(1, TRACK_HEIGHT / 2 + 0.1, 0);
        group.add(rightRail);

        group.userData = {
            type: 'straight',
            connectors: [
                { position: new THREE.Vector3(0, 0, -TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, -1) }, // IN
                { position: new THREE.Vector3(0, 0, TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, 1) }    // OUT
            ]
        };

        return group;
    }

    createCurveTrack() {
        const group = new THREE.Group();

        // A 90-degree curve to fit the grid.
        // Outer radius and inner radius for the track bed
        const shape = new THREE.Shape();
        const rOuter = TRACK_SIZE;
        const rInner = TRACK_SIZE - TRACK_WIDTH;

        shape.moveTo(rOuter, 0);
        shape.absarc(0, 0, rOuter, 0, Math.PI / 2, false);
        shape.lineTo(0, rInner);
        shape.absarc(0, 0, rInner, Math.PI / 2, 0, true);
        shape.lineTo(rOuter, 0);

        const extrudeSettings = {
            depth: TRACK_HEIGHT,
            bevelEnabled: false,
            curveSegments: 12
        };

        const bedGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        const bed = new THREE.Mesh(bedGeo, trackMaterial);

        // Rotate and position so it connects nicely on the grid (bottom left corner of the cell to top right)
        bed.rotation.x = -Math.PI / 2;
        bed.position.set(-TRACK_SIZE/2, 0, TRACK_SIZE/2);

        bed.castShadow = true;
        bed.receiveShadow = true;
        group.add(bed);

        // Simplified rails for curve (using TubeGeometry)
        const pathRadius = TRACK_SIZE - TRACK_WIDTH/2;

        class CurvePath extends THREE.Curve {
            constructor(scale = 1, offset = 0) {
                super();
                this.scale = scale;
                this.offset = offset;
            }
            getPoint(t, optionalTarget = new THREE.Vector3()) {
                const angle = t * Math.PI / 2;
                const r = this.scale + this.offset;
                const x = Math.cos(angle) * r - TRACK_SIZE/2;
                const z = -Math.sin(angle) * r + TRACK_SIZE/2;
                return optionalTarget.set(x, TRACK_HEIGHT + 0.1, z);
            }
        }

        const leftPath = new CurvePath(pathRadius, 1);
        const rightPath = new CurvePath(pathRadius, -1);

        const tubeLeftGeo = new THREE.TubeGeometry(leftPath, 12, 0.1, 8, false);
        const tubeLeft = new THREE.Mesh(tubeLeftGeo, railMaterial);
        group.add(tubeLeft);

        const tubeRightGeo = new THREE.TubeGeometry(rightPath, 12, 0.1, 8, false);
        const tubeRight = new THREE.Mesh(tubeRightGeo, railMaterial);
        group.add(tubeRight);


        group.userData = {
            type: 'curve',
            connectors: [
                { position: new THREE.Vector3(0, 0, TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, 1) }, // Bottom connect
                { position: new THREE.Vector3(TRACK_SIZE / 2, 0, 0), direction: new THREE.Vector3(1, 0, 0) }  // Right connect
            ]
        };

        return group;
    }

    createCrossTrack() {
        const group = new THREE.Group();

        // Main straight
        const str1 = this.createStraightTrack();
        group.add(str1);

        // Crossing straight
        const str2 = this.createStraightTrack();
        str2.rotation.y = Math.PI / 2;
        group.add(str2);

        group.userData = {
            type: 'cross',
            connectors: [
                { position: new THREE.Vector3(0, 0, -TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, -1) },
                { position: new THREE.Vector3(0, 0, TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, 1) },
                { position: new THREE.Vector3(-TRACK_SIZE / 2, 0, 0), direction: new THREE.Vector3(-1, 0, 0) },
                { position: new THREE.Vector3(TRACK_SIZE / 2, 0, 0), direction: new THREE.Vector3(1, 0, 0) }
            ]
        };

        return group;
    }

    createSlopeUpTrack() {
        const group = new THREE.Group();

        // Base bed - slanted
        const bedGeo = new THREE.BoxGeometry(TRACK_WIDTH, TRACK_HEIGHT, Math.sqrt(TRACK_SIZE*TRACK_SIZE + TRACK_SIZE*TRACK_SIZE/4)); // slightly longer for slope
        const bed = new THREE.Mesh(bedGeo, trackMaterial);

        // Slope goes up by TRACK_SIZE/2 over TRACK_SIZE length
        const angle = Math.atan2(TRACK_SIZE/2, TRACK_SIZE);
        bed.rotation.x = angle;

        bed.position.y = TRACK_SIZE/4 + TRACK_HEIGHT/2;
        bed.castShadow = true;
        bed.receiveShadow = true;
        group.add(bed);

        // Pillars
        const pillarGeo = new THREE.CylinderGeometry(0.5, 0.5, TRACK_SIZE/2);
        const pillarMat = new THREE.MeshLambertMaterial({color: 0xdddddd});
        const pillar1 = new THREE.Mesh(pillarGeo, pillarMat);
        pillar1.position.set(-1.5, TRACK_SIZE/4, -TRACK_SIZE/2 + 0.5);
        group.add(pillar1);
        const pillar2 = new THREE.Mesh(pillarGeo, pillarMat);
        pillar2.position.set(1.5, TRACK_SIZE/4, -TRACK_SIZE/2 + 0.5);
        group.add(pillar2);


        group.userData = {
            type: 'slopeUp',
            connectors: [
                { position: new THREE.Vector3(0, 0, TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, 1) }, // Bottom
                { position: new THREE.Vector3(0, TRACK_SIZE/2, -TRACK_SIZE / 2), direction: new THREE.Vector3(0, 0, -1) } // Top
            ]
        };

        return group;
    }

    createSlopeDownTrack() {
        const group = this.createSlopeUpTrack();
        // Rotate to slope down
        group.rotation.y = Math.PI;
        group.userData.type = 'slopeDown';
        // Connectors are automatically updated by world matrix when placed
        return group;
    }

    addTrack(mesh) {
        this.scene.add(mesh);
        this.tracks.push(mesh);
    }

    removeTrack(mesh) {
        this.scene.remove(mesh);
        const index = this.tracks.indexOf(mesh);
        if (index > -1) {
            this.tracks.splice(index, 1);
        }
    }

    clearAll() {
        for(let track of this.tracks) {
            this.scene.remove(track);
        }
        this.tracks = [];
    }
}
