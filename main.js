import * as THREE from 'three';

// Game state
let scene, camera, renderer;
let sphere, sphereMesh;
let maze = [];
let velocity = new THREE.Vector3();
let gameStartTime;
let timerInterval;
let isGameActive = false;
let goalPosition;
let goalMesh;
let isInitialized = false;

// Physics constants
const GRAVITY = 0.3;
const FRICTION = 0.92;
const ACCELERATION = 0.15;
const MAX_SPEED = 0.5;
const SPHERE_RADIUS = 0.3;
const WALL_HEIGHT = 1;

// Keyboard state
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false
};

// Maze layout (0 = path, 1 = wall, 2 = start, 3 = goal)
const mazeLayout = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 3, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

// Initialize the game
function init() {
    console.log('Initializing game...');

    // Scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

    // Camera setup
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(10, 15, 15);
    camera.lookAt(0, 0, 0);

    // Renderer setup
    const container = document.getElementById('gameContainer');
    console.log('Container found:', container);

    if (!container) {
        console.error('gameContainer not found!');
        return;
    }

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    console.log('Renderer added to container');

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    // Create maze
    createMaze();

    // Create sphere
    createSphere();

    // Event listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    isInitialized = true;
    console.log('Initialization complete');

    // Start animation loop
    animate();
}

function createMaze() {
    const mazeGroup = new THREE.Group();

    for (let row = 0; row < mazeLayout.length; row++) {
        for (let col = 0; col < mazeLayout[row].length; col++) {
            const cell = mazeLayout[row][col];
            const x = col - mazeLayout[0].length / 2;
            const z = row - mazeLayout.length / 2;

            // Create floor
            if (cell !== 1) {
                const floorGeometry = new THREE.BoxGeometry(1, 0.1, 1);
                const floorMaterial = new THREE.MeshStandardMaterial({
                    color: 0xcccccc,
                    roughness: 0.8
                });
                const floor = new THREE.Mesh(floorGeometry, floorMaterial);
                floor.position.set(x, -0.05, z);
                floor.receiveShadow = true;
                mazeGroup.add(floor);
            }

            // Create walls
            if (cell === 1) {
                const wallGeometry = new THREE.BoxGeometry(1, WALL_HEIGHT, 1);
                const wallMaterial = new THREE.MeshStandardMaterial({
                    color: 0x4a5568,
                    roughness: 0.7
                });
                const wall = new THREE.Mesh(wallGeometry, wallMaterial);
                wall.position.set(x, WALL_HEIGHT / 2, z);
                wall.castShadow = true;
                wall.receiveShadow = true;
                wall.userData = { isWall: true };
                mazeGroup.add(wall);
                maze.push(wall);
            }

            // Mark start position
            if (cell === 2) {
                sphere = { x, z };
            }

            // Create goal
            if (cell === 3) {
                goalPosition = new THREE.Vector3(x, SPHERE_RADIUS, z);

                const goalGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 32);
                const goalMaterial = new THREE.MeshStandardMaterial({
                    color: 0xFFD700,
                    emissive: 0xFFD700,
                    emissiveIntensity: 0.5,
                    metalness: 0.8,
                    roughness: 0.2
                });
                goalMesh = new THREE.Mesh(goalGeometry, goalMaterial);
                goalMesh.position.set(x, 0.1, z);
                goalMesh.castShadow = true;
                mazeGroup.add(goalMesh);

                // Add a light at the goal
                const goalLight = new THREE.PointLight(0xFFD700, 1, 5);
                goalLight.position.set(x, 2, z);
                scene.add(goalLight);
            }
        }
    }

    scene.add(mazeGroup);
}

function createSphere() {
    const sphereGeometry = new THREE.SphereGeometry(SPHERE_RADIUS, 32, 32);
    const sphereMaterial = new THREE.MeshStandardMaterial({
        color: 0xff6b6b,
        metalness: 0.3,
        roughness: 0.4
    });
    sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    sphereMesh.position.set(sphere.x, SPHERE_RADIUS, sphere.z);
    sphereMesh.castShadow = true;
    scene.add(sphereMesh);
}

function onKeyDown(event) {
    if (keys.hasOwnProperty(event.key)) {
        keys[event.key] = true;
        event.preventDefault();
    }
}

function onKeyUp(event) {
    if (keys.hasOwnProperty(event.key)) {
        keys[event.key] = false;
        event.preventDefault();
    }
}

function updatePhysics() {
    if (!isGameActive) return;

    // Apply keyboard input
    if (keys.ArrowUp) velocity.z -= ACCELERATION;
    if (keys.ArrowDown) velocity.z += ACCELERATION;
    if (keys.ArrowLeft) velocity.x -= ACCELERATION;
    if (keys.ArrowRight) velocity.x += ACCELERATION;

    // Limit max speed
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (speed > MAX_SPEED) {
        velocity.x = (velocity.x / speed) * MAX_SPEED;
        velocity.z = (velocity.z / speed) * MAX_SPEED;
    }

    // Apply friction
    velocity.x *= FRICTION;
    velocity.z *= FRICTION;

    // Calculate new position
    const newPos = new THREE.Vector3(
        sphereMesh.position.x + velocity.x,
        sphereMesh.position.y,
        sphereMesh.position.z + velocity.z
    );

    // Check collisions
    let collision = false;
    for (let wall of maze) {
        const wallBox = new THREE.Box3().setFromObject(wall);
        const sphereBox = new THREE.Box3().setFromCenterAndSize(
            newPos,
            new THREE.Vector3(SPHERE_RADIUS * 2, SPHERE_RADIUS * 2, SPHERE_RADIUS * 2)
        );

        if (wallBox.intersectsBox(sphereBox)) {
            collision = true;
            break;
        }
    }

    // Update position if no collision
    if (!collision) {
        sphereMesh.position.x = newPos.x;
        sphereMesh.position.z = newPos.z;

        // Rotate sphere based on movement
        sphereMesh.rotation.x -= velocity.z * 2;
        sphereMesh.rotation.z += velocity.x * 2;
    } else {
        // Bounce back on collision
        velocity.x *= -0.5;
        velocity.z *= -0.5;
    }

    // Update camera to follow sphere
    const cameraOffset = new THREE.Vector3(8, 12, 8);
    camera.position.x = sphereMesh.position.x + cameraOffset.x;
    camera.position.y = cameraOffset.y;
    camera.position.z = sphereMesh.position.z + cameraOffset.z;
    camera.lookAt(sphereMesh.position);

    // Check if reached goal
    const distanceToGoal = sphereMesh.position.distanceTo(goalPosition);
    if (distanceToGoal < 0.8) {
        winGame();
    }

    // Animate goal
    if (goalMesh) {
        goalMesh.rotation.y += 0.02;
    }
}

function animate() {
    requestAnimationFrame(animate);

    if (isInitialized && renderer && scene && camera) {
        updatePhysics();
        renderer.render(scene, camera);
    }
}

function onWindowResize() {
    if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

function startGame() {
    console.log('Start game called');

    if (!isInitialized) {
        console.error('Game not initialized yet!');
        return;
    }

    // Hide start screen, show game screen
    const startScreen = document.getElementById('startScreen');
    const gameScreen = document.getElementById('gameScreen');

    console.log('Start screen:', startScreen);
    console.log('Game screen:', gameScreen);

    if (startScreen && gameScreen) {
        startScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');

        isGameActive = true;
        gameStartTime = Date.now();

        // Start timer
        timerInterval = setInterval(updateTimer, 100);

        console.log('Game started, isGameActive:', isGameActive);
    } else {
        console.error('Screen elements not found!');
    }
}

function updateTimer() {
    const elapsed = Date.now() - gameStartTime;
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    const timeString = `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
    const timerElement = document.getElementById('timer');
    if (timerElement) {
        timerElement.textContent = timeString;
    }
}

function winGame() {
    isGameActive = false;
    clearInterval(timerInterval);

    const timerElement = document.getElementById('timer');
    const finalTimeElement = document.getElementById('finalTime');

    if (timerElement && finalTimeElement) {
        const finalTime = timerElement.textContent;
        finalTimeElement.textContent = finalTime;
    }

    // Show victory screen
    setTimeout(() => {
        const gameScreen = document.getElementById('gameScreen');
        const victoryScreen = document.getElementById('victoryScreen');

        if (gameScreen && victoryScreen) {
            gameScreen.classList.add('hidden');
            victoryScreen.classList.remove('hidden');
        }
    }, 500);
}

function restartGame() {
    // Hide victory screen, show start screen
    const victoryScreen = document.getElementById('victoryScreen');
    const startScreen = document.getElementById('startScreen');

    if (victoryScreen && startScreen) {
        victoryScreen.classList.add('hidden');
        startScreen.classList.remove('hidden');
    }

    // Reset sphere position
    if (sphereMesh && sphere) {
        sphereMesh.position.set(sphere.x, SPHERE_RADIUS, sphere.z);
        sphereMesh.rotation.set(0, 0, 0);
        velocity.set(0, 0, 0);
    }

    // Reset timer
    const timerElement = document.getElementById('timer');
    if (timerElement) {
        timerElement.textContent = '00:00';
    }
}

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, setting up event listeners...');

    // Event listeners for UI buttons
    const startButton = document.getElementById('startButton');
    const restartButton = document.getElementById('restartButton');

    console.log('Start button:', startButton);
    console.log('Restart button:', restartButton);

    if (startButton) {
        startButton.addEventListener('click', () => {
            console.log('Start button clicked');
            startGame();
        });
    } else {
        console.error('Start button not found!');
    }

    if (restartButton) {
        restartButton.addEventListener('click', () => {
            console.log('Restart button clicked');
            restartGame();
        });
    } else {
        console.error('Restart button not found!');
    }

    // Initialize the game
    init();
});
