import * as THREE from 'three';

export class CameraManager {
    constructor(camera, trainManager) {
        this.camera = camera;
        this.trainManager = trainManager;

        // Save initial overhead state
        this.overheadPosition = camera.position.clone();
        this.overheadRotation = camera.rotation.clone();

        this.isFirstPerson = false;

        document.getElementById('btn-camera-toggle').addEventListener('click', () => {
            this.toggleCamera();
        });
    }

    toggleCamera() {
        this.isFirstPerson = !this.isFirstPerson;

        if (!this.isFirstPerson) {
            // Revert to overhead
            this.camera.position.copy(this.overheadPosition);
            this.camera.rotation.copy(this.overheadRotation);
        }
    }

    update() {
        if (this.isFirstPerson && this.trainManager && this.trainManager.activeTrain) {
            const train = this.trainManager.activeTrain;

            // Get a point slightly in front of the train and slightly above
            const offset = new THREE.Vector3(0, 1.5, 3); // Adjust based on train size

            // Apply train's world matrix to the offset to get world position
            const targetPos = offset.applyMatrix4(train.matrixWorld);

            this.camera.position.copy(targetPos);

            // Look slightly ahead
            const lookOffset = new THREE.Vector3(0, 1.5, 10);
            const lookTarget = lookOffset.applyMatrix4(train.matrixWorld);
            this.camera.lookAt(lookTarget);
        }
    }
}
