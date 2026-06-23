import { SceneSetup } from './SceneSetup.js';
import { TrackManager } from './TrackManager.js';
import { InteractionManager } from './InteractionManager.js';
import { TrainManager } from './TrainManager.js';
import { CameraManager } from './CameraManager.js';
import { GameModeManager } from './GameModeManager.js';

let sceneSetup, trackManager, interactionManager, trainManager, cameraManager, gameModeManager;

function init() {
    sceneSetup = new SceneSetup('app');
    trackManager = new TrackManager(sceneSetup.scene);
    interactionManager = new InteractionManager(sceneSetup.scene, sceneSetup.camera, sceneSetup.renderer, trackManager);
    trainManager = new TrainManager(sceneSetup.scene, trackManager);
    cameraManager = new CameraManager(sceneSetup.camera, trainManager);
    gameModeManager = new GameModeManager(sceneSetup.scene, trackManager);

    // Animation Loop
    function animate() {
        requestAnimationFrame(animate);

        if (trainManager) {
            trainManager.update();
        }

        if (cameraManager) {
            cameraManager.update();
        }

        sceneSetup.render();
    }

    animate();
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
