const btn = document.querySelector('.talk');
const content = document.querySelector('.content');
let selectedVoice = null;

function speak(text) {
    const speakObj = new SpeechSynthesisUtterance();

    // Phonetic pronunciation hack for "Ahana"
    const phoneticText = text.replace(/Ahana/gi, "uh huh nah");

    speakObj.text = phoneticText;
    speakObj.rate = 1.05; // Slightly faster for a more natural, modern flow
    speakObj.volume = 1;
    speakObj.pitch = 1.1; // Slightly higher but natural pitch

    if (!selectedVoice) {
        setVoice();
    }

    if (selectedVoice) {
        speakObj.voice = selectedVoice;
    }

    // Add visual feedback to the microphone button
    const talkBtn = document.querySelector('.talk');
    if (talkBtn) {
        talkBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
        talkBtn.style.backgroundColor = '#943c9a';
    }

    speakObj.onend = () => {
        if (talkBtn) {
            talkBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            talkBtn.style.backgroundColor = '#c44ec8';
        }
    };

    window.speechSynthesis.speak(speakObj);
}

function stopSpeech() {
    window.speechSynthesis.cancel();
    const talkBtn = document.querySelector('.talk');
    if (talkBtn) {
        talkBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        talkBtn.style.backgroundColor = '#c44ec8';
    }
}

function setVoice() {
    const voices = window.speechSynthesis.getVoices();
    const femalePatterns = [
        "Female", "female", "Zira", "Siri", "Microsoft Eva", "Microsoft Jenny", 
        "Microsoft Katja", "Microsoft Hazel", "Microsoft Heera", "Google US English", 
        "Google UK English Female", "Victoria", "Susan", "Catherine", "Samantha", 
        "Karen", "Moira", "Tessa", "Veena", "Heera"
    ];

    selectedVoice = voices.find(voice =>
        femalePatterns.some(pattern => voice.name.includes(pattern))
    );

    if (!selectedVoice) {
        const allFemaleVoices = voices.filter(voice =>
            voice.lang.startsWith("en") && (
                voice.name.toLowerCase().includes("female") ||
                voice.name.includes("Woman") || voice.name.includes("woman")
            )
        );
        if (allFemaleVoices.length > 0) {
            selectedVoice = allFemaleVoices[0];
        }
    }

    if (!selectedVoice) {
        const enVoices = voices.filter(voice => voice.lang.startsWith("en"));
        if (enVoices.length > 0) {
            selectedVoice = enVoices.find(v => v.name.includes("Female")) || enVoices[0];
        }
    }

    if (selectedVoice) {
        console.log('Selected female voice:', selectedVoice.name);
    } else {
        console.warn('No female voice found, using system default.');
    }
}

// Initialize Speech Synthesis without greeting
window.addEventListener('load', () => {
    setVoice();
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();

recognition.onresult = async (event) => {
    const currentIndex = event.resultIndex;
    const transcript = event.results[currentIndex][0].transcript;
    if (typeof addMessageToChat === 'function') {
        addMessageToChat('user', transcript);
    } else {
        content.textContent = transcript;
    }
    
    // Use the main response logic if available
    if (typeof respondToMessage === 'function') {
        respondToMessage(transcript);
    } else {
        await takeCommand(transcript.toLowerCase());
    }
};

btn.addEventListener('click', () => {
    stopSpeech();
    if (typeof addMessageToChat === 'function') {
        // Just let it start, maybe show some feedback
    } else {
        content.textContent = "Listening...";
    }
    recognition.start();
});

async function takeCommand(message) {
    const apiUrl = 'https://virtual-me-backend-57ea.onrender.com/api/chatbot'; // Production backend URL

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: message })
        });

        const data = await response.json();
        
        if (response.ok) {
            const reply = data.reply; 
            if (typeof addMessageToChat === 'function') {
                addMessageToChat('ai', reply);
            }
            speak(reply);
        } else {
            const errorMsg = data.error || "Sorry, I couldn't process your request.";
            console.error('API Error:', errorMsg);
            speak(errorMsg);
            if (typeof addMessageToChat === 'function') {
                addMessageToChat('ai', "Error: " + errorMsg);
            }
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        speak("Network error. Please check your connection.");
        if (typeof addMessageToChat === 'function') {
            addMessageToChat('ai', "Network error. Please try again later.");
        }
    }
}

// Ensure voices are loaded before speaking
window.speechSynthesis.onvoiceschanged = function() {
    window.speechSynthesis.getVoices(); // Populate voices
    setVoice(); // Set the voice once the voices are loaded
};
