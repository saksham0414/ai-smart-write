
let video = document.getElementById('video');
let canvas = document.getElementById('drawCanvas');
let ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let mode = 'pen';
let color = '#ff0000';
let size = 4;
let lastX = null, lastY = null;
let drawing = false;

document.getElementById('penBtn').addEventListener('click', () => mode = 'pen');
document.getElementById('eraserBtn').addEventListener('click', () => mode = 'eraser');
document.getElementById('clearBtn').addEventListener('click', () => ctx.clearRect(0, 0, canvas.width, canvas.height));
document.getElementById('sizeSlider').addEventListener('input', (e) => size = e.target.value);
document.getElementById('colorPicker').addEventListener('input', (e) => color = e.target.value);

async function setupCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
    return new Promise(resolve => {
        video.onloadedmetadata = () => {
            resolve(video);
        };
    });
}

function distance(a, b) {
    let dx = a.x - b.x;
    let dy = a.y - b.y;
    return Math.sqrt(dx*dx + dy*dy);
}

function drawPoint(x, y) {
    if(lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
    }
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.strokeStyle = (mode === 'pen') ? color : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    lastX = x;
    lastY = y;
}

function stopDrawing() {
    drawing = false;
    lastX = null;
    lastY = null;
}

async function main() {
    await setupCamera();
    video.play();

    const model = await handpose.load();
    console.log("Handpose model loaded");

    async function detectHands() {
        const predictions = await model.estimateHands(video);
        if (predictions.length > 0) {
            if (predictions.length === 1) {
                let landmarks = predictions[0].landmarks;
                let dist = distance({x: landmarks[4][0], y: landmarks[4][1]}, {x: landmarks[8][0], y: landmarks[8][1]});
                if (dist < 40) { // loose threshold
                    let x = window.innerWidth - landmarks[8][0];
                    let y = landmarks[8][1];
                    drawPoint(x, y);
                    drawing = true;
                } else {
                    stopDrawing();
                }
            } else if (predictions.length >= 2) {
                mode = 'eraser';
            }
        } else {
            stopDrawing();
        }
        requestAnimationFrame(detectHands);
    }
    detectHands();
}

main();
