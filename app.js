import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// --- Set Initial Position ---
const cameraSpeed = 0.4;

camera.position.set(0, 5, 35);
camera.lookAt(0, 0, 0); 


// initial camera state
let initialCameraState = {
    position: camera.position.clone(),
    rotation: camera.rotation.clone()
}

// --- State Variables ---
, isAnimationPlaying = true
, currentCameraView = 'external'
, activeShipIndex = 0;

const keysPressed = {}
, ships = []
, loader = new GLTFLoader()


// ==========================================
// 1. 3D MODEL LOADING (REPLACES PRIMITIVES)
// ==========================================
, stationRoot = new THREE.Group();
scene.add(stationRoot);

loader.load(
    'models/mod.glb',
    (gltf) => {
        const model = gltf.scene;
        
        model.traverse((node) => {
            if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
            }
        });

        stationRoot.add(model);
        console.log('Space station model injected successfully.');
    },
    (xhr) => {
        console.log(`Loading model: ${Math.round((xhr.loaded / xhr.total) * 100)}% complete`);
    },
    (error) => {
        console.error('An error occurred loading the 3D asset:', error);
    }
);




// ==========================================
// 2. SPACECRAFT SETUP 
// ==========================================

function loadSpaceCraft(radius, speed, heightOffset) {
    const orbitPivot = new THREE.Group();
    scene.add(orbitPivot);

    loader.load(
        'models/spacecraft.glb', 
        (gltf) => {
            const model = gltf.scene;
            
            model.position.set(radius, heightOffset, 0);
            model.rotation.y = Math.PI / 2; 

            model.traverse((node) => {
                if (node.isMesh) {
                    node.castShadow = true;
                    node.receiveShadow = true;
                }
            });

            orbitPivot.add(model);
            
            if (speed > 0) {
                model.rotation.y += Math.PI; 
            }

            // mount camera to ship
            const cameraMount = new THREE.Group();

            cameraMount.position.set(-5, 6.5, -5);
            model.add(cameraMount);  

            ships.push({
                pivot: orbitPivot,
                mesh: model,
                cameraMount: cameraMount,
                speed: speed
            });
        }
    );
}

// generate 4 spacecrafts
loadSpaceCraft(35, 0.0008, 0, -5, 6.5, -5);  
loadSpaceCraft(40, 0.001, -5);  
loadSpaceCraft(45, -0.0006, 5); 
loadSpaceCraft(35, -0.003, -8); 



// show earth behind spacecraft
const earthRoot = new THREE.Group();
scene.add(earthRoot);

loader.load('models/earth.glb', (gltf) => {
    const earthModel = gltf.scene;
    earthModel.scale.set(1000, 1000, 1000);
    earthModel.position.set(0,-100,-100)
    earthRoot.add(earthModel);
    console.log('Earth globe injected successfully.');
});


// add stars to the background
(() => {
    const starCount = 5000; // Total number of stars
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3); // 3 coordinates (X, Y, Z) per star

    for (let i = 0; i < starCount * 3; i += 3) {
        // Generate random points on a giant spherical shell far away from the station
        const radius = 400 + Math.random() * 200; // Keeps stars between 400 and 600 units away
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);

        // Convert spherical coordinates to Cartesian (X, Y, Z)
        positions[i]     = radius * Math.sin(phi) * Math.cos(theta);
        positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i + 2] = radius * Math.cos(phi);
    }

    // Assign positions to geometry
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Create a subtle, glowing particle material
    const material = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.7,
        sizeAttenuation: true // Makes closer stars look slightly larger
    });

    // Create the particle system and add it to the scene
    const starField = new THREE.Points(geometry, material);
    scene.add(starField);
    
    return starField;
})();

 



// ==========================================
// VISIBLE SUN MESH SETUP
// ==========================================

const sunGeometry = new THREE.SphereGeometry(10, 32, 32); // Radius of 8 units
const sunMaterial = new THREE.MeshBasicMaterial({
    color: 0xfffbe6,
});

const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
sunMesh.position.set(120, 36, 60); 
scene.add(sunMesh);

//directional light
const dirLight = new THREE.DirectionalLight(0xfffbe6, 2.0);
dirLight.position.set(120, 36, 60);
scene.add(dirLight);
scene.add(new THREE.AmbientLight(0x555555));


// flare when the sun hits the space station or spacecrafts
const textureLoader = new THREE.TextureLoader();
textureLoader.load('https://threejs.org/examples/textures/lensflare/lensflare0.png', (flareTexture) => {
    const lensflare = new Lensflare();
    
    // main bright sun core flare 
    lensflare.addElement(new LensflareElement(flareTexture, 800, 0, new THREE.Color(0xffffff)));
    // secondary softer outer ring glow
    lensflare.addElement(new LensflareElement(flareTexture, 128, 0.6, new THREE.Color(0xfff5cc)));
    
    // flare tracking logic to your directional light source
    dirLight.add(lensflare);
});





// ==========================================
// KEYBOARD PRESS ACTION HANDLERS
// ==========================================

let controlsWrapper = document.getElementById("controls")

window.addEventListener('keydown', (e) => {
    keysPressed[e.key.toLowerCase()] = true;
    if (e.key === ' ') isAnimationPlaying = !isAnimationPlaying;
    
    
    // '0' switches back to main camera
    if (e.key === '0') {
        currentCameraView = 'external';
        if(controlsWrapper) controlsWrapper.style.display = "flex" 
    }

    // '1','2','3','4' switches between spacecrafts
    if (['1','2','3','4'].includes(e.key)) {
        currentCameraView = 'ship'
        activeShipIndex = Number(e.key) - 1;
        if(controlsWrapper) controlsWrapper.style.display = "none" 
    }

    
});

// release movement
window.addEventListener('keyup', (e) => { keysPressed[e.key.toLowerCase()] = false; });

// ==========================================
// UI BUTTON ACTION HANDLERS
// ==========================================

let elements = document.querySelectorAll(".button");

for(let i = 0; i < elements.length; i++) {
    let item = elements[i]
    if(!item) continue;

    item.addEventListener("mousedown", () => {
        keysPressed[item.dataset.key] = true;
    })
    item.addEventListener("mouseup", () => {
        keysPressed[item.dataset.key] = false;
    })
}




// ==========================================
// MAIN LOOP
// ==========================================
const clock = new THREE.Clock();
let primaryShip = null;

function animate() {
    requestAnimationFrame(animate);

    if (isAnimationPlaying) {
        // Rotate the space station on its Y axis
        stationRoot.rotation.y += 0.0008;

        // Loop through all loaded ships and update their independent pivots
        ships.forEach((ship) => {
            ship.pivot.rotation.y += ship.speed;
        });
        
        // Dynamically assign primaryShip once the first loader finishes executing
        if (ships.length > 0 && !primaryShip) {
            primaryShip = ships[0].mesh;
        }
    }

    // Camera updates
    let UP = 'arrowup', DOWN = 'arrowdown', RIGHT = 'arrowright', LEFT = 'arrowleft', FORWARD = 'w', BACK = 's'

    if (currentCameraView === 'external') {

        
        // If the user isn't pressing any movement keys, smoothly slide back to the home position
        const isMoving = keysPressed[UP] || keysPressed[DOWN] || keysPressed[LEFT] || 
            keysPressed[RIGHT] || keysPressed[FORWARD] || keysPressed[BACK];

        if (!isMoving) {
            // Smoothly glide position back home
            camera.position.lerp(initialCameraState.position, 0.05);
            
            // Smoothly orient back to looking at the center (0,0,0)
            const targetRotation = new THREE.Quaternion().setFromEuler(initialCameraState.rotation);
            camera.quaternion.slerp(targetRotation, 0.05);
        } else {


            // Standard manual keyboard controls if they start flying around manually
            const moveVector = new THREE.Vector3();

            // foward/back
            if (keysPressed[FORWARD]) moveVector.z -= 1;
            if (keysPressed[BACK]) moveVector.z += 1;

            //left right
            if (keysPressed[LEFT]) moveVector.x -= 1;
            if (keysPressed[RIGHT]) moveVector.x += 1;

            // up/down
            if (keysPressed[UP]) moveVector.y += 1;
            if (keysPressed[DOWN]) moveVector.y -= 1;

            moveVector.normalize().multiplyScalar(cameraSpeed);
            camera.translateOnAxis(moveVector, 1);

            initialCameraState = {
                position: camera.position.clone(),
                rotation: camera.rotation.clone()
            };

        }
    } else if (currentCameraView === 'ship' && ships[activeShipIndex]) {
        
        const targetShip = ships[activeShipIndex];
        
        // vectors to hold world positions
        const targetPosition = new THREE.Vector3();
        const stationPosition = new THREE.Vector3();
        
        // World positions
        targetShip.cameraMount.getWorldPosition(targetPosition);
        stationRoot.getWorldPosition(stationPosition);
        camera.position.lerp(targetPosition, 0.1);
        camera.lookAt(stationPosition);
    }

        renderer.render(scene, camera);
    }

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();




