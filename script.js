const alarmSound = new Audio();
let timerInterval;
const hand = document.getElementById('hand');
const display = document.getElementById('display');
const settingsMenu = document.getElementById('settings-menu');
const statusText = document.getElementById('upload-status');
let storage; 

// Firebase Configured with Your Live Keys
try {
    const firebaseConfig = {
        apiKey: "AIzaSyDqG9h8-ITc3P4orGH1CgTWxWfmOVLb1OI",
        authDomain: "eternity-server.firebaseapp.com",
        projectId: "eternity-server",
        storageBucket: "eternity-server.firebasestorage.app",
        messagingSenderId: "901533971167",
        appId: "1:901533971167:web:2f610040f2dd11807daf6a"
    };
    
    firebase.initializeApp(firebaseConfig);
    storage = firebase.storage();
    console.log("Firebase Connected Successfully!");
} catch (error) {
    console.warn("Firebase connection issue:", error);
}

// UI Setup
window.onload = () => {
    const savedBgUrl = localStorage.getItem('serverBgUrl');
    const savedAudioUrl = localStorage.getItem('serverAudioUrl');
    if (savedBgUrl) document.body.style.backgroundImage = `url(${savedBgUrl})`;
    if (savedAudioUrl) alarmSound.src = savedAudioUrl;
};

document.getElementById('settings-icon').onclick = () => settingsMenu.classList.remove('hidden');
document.getElementById('closeSettingsBtn').onclick = () => settingsMenu.classList.add('hidden');

// Timer Engine
document.getElementById('startBtn').onclick = () => {
    if(alarmSound.src) {
        alarmSound.play().then(() => {
            alarmSound.pause();
            alarmSound.currentTime = 0;
        }).catch(e => console.log("Unlock handled."));
    }

    const durationInput = document.getElementById('timerInput').value;
    const duration = durationInput ? parseInt(durationInput) : 10;
    startTimer(duration);
};

function startTimer(seconds) {
    if (timerInterval) clearInterval(timerInterval); 
    
    let timeLeft = seconds;
    const step = 360 / seconds;
    let currentAngle = 0;

    display.innerText = timeLeft;
    hand.style.transform = `rotate(0deg)`;

    timerInterval = setInterval(() => {
        timeLeft--;
        currentAngle += step;
        
        hand.style.transform = `rotate(${currentAngle}deg)`;
        display.innerText = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            if(alarmSound.src) alarmSound.play();
            setTimeout(() => alert("Time's Up!"), 100);
        }
    }, 1000);
}

// Client-side Compression
function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800;
                const scaleSize = MAX_WIDTH / img.width;
                canvas.width = MAX_WIDTH;
                canvas.height = img.height * scaleSize;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.6));
            };
        };
    });
}

// Upload Operations
document.getElementById('photoInput').onchange = async (event) => {
    if (!storage) { alert("Firebase integration missing!"); return; }
    const file = event.target.files[0];
    if (!file) return;

    statusText.innerText = "Compressing & Uploading Image...";
    try {
        const compressedData = await compressImage(file);
        const fileName = 'bg_' + Date.now() + '.jpg';
        const storageRef = storage.ref('backgrounds/' + fileName);
        
        await storageRef.putString(compressedData, 'data_url');
        const downloadURL = await storageRef.getDownloadURL();
        
        localStorage.setItem('serverBgUrl', downloadURL);
        document.body.style.backgroundImage = `url(${downloadURL})`;
        statusText.innerText = "Image Uploaded! ✅";
    } catch (error) {
        console.error(error);
        statusText.innerText = "Upload Failed! ❌";
    }
};

document.getElementById('audioInput').onchange = async (event) => {
    if (!storage) { alert("Firebase integration missing!"); return; }
    const file = event.target.files[0];
    if (!file) return;

    statusText.innerText = "Uploading Audio...";
    try {
        const fileName = 'audio_' + Date.now() + '.mp3';
        const storageRef = storage.ref('alarms/' + fileName);
        
        await storageRef.put(file);
        const downloadURL = await storageRef.getDownloadURL();
        
        localStorage.setItem('serverAudioUrl', downloadURL);
        alarmSound.src = downloadURL;
        statusText.innerText = "Audio Uploaded! ✅";
    } catch (error) {
        console.error(error);
        statusText.innerText = "Upload Failed! ❌";
    }
};
