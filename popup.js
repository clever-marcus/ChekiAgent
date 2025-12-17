// popup.js - OpenRouter Pitches + Browser Voice (Three Personas Dialogue)

let lastPitch = "";

// ===== Storage =====
async function saveKey(key) {
  await chrome.storage.sync.set({ openrouterKey: key });
}

async function loadKey() {
  const r = await chrome.storage.sync.get(["openrouterKey"]);
  return r.openrouterKey || "";
}

document.getElementById("saveKey").onclick = async () => {
  await saveKey(document.getElementById("apiKey").value.trim());
  alert("Key saved");
};

(async () => {
  const key = await loadKey();
  if (key) document.getElementById("apiKey").value = key;
})();

// ===== OpenRouter Call =====
async function generatePitch(title, price) {
  const key = await loadKey();
  if (!key) throw new Error("Missing OpenRouter key");

  const prompt = `
You are three friends discussing a product like a conversation: The Enabler (encourages buying, positive, enthusiastic), The Skeptic (questions, points out flaws, cautious), and The Mediator (balances views, leads to conclusion).

Product: ${title}
Price: ${price}

Generate a chatty dialogue where they argue about whether to buy it. Use social proof, emotional benefits, FOMO.
Format as:
Enabler: [text]
Skeptic: [text]
Mediator: [text]

End with Mediator bringing an agreed conclusion on whether to purchase or not (yes or no, with reason).
Keep the full dialogue 60-90 seconds when spoken.
`;

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "anthropic/claude-3.5-sonnet",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 500
    })
  });
  const data = await res.json();
  return data.choices[0].message.content;
}

// ===== Speak with Browser TTS - Different Voices for Each Persona =====
function speak(text) {
  speechSynthesis.cancel();

  // Split the text into lines by speaker
  const lines = text.split('\n').filter(line => line.trim());

  let currentUtterance = null;
  const speakLine = (line, index) => {
    currentUtterance = new SpeechSynthesisUtterance(line);
    
    const voices = speechSynthesis.getVoices();

    // Assign different settings for each persona to make voices distinct
    if (line.startsWith("Enabler:")) {
      currentUtterance.rate = 1.1;  // Faster, enthusiastic
      currentUtterance.pitch = 1.2;  // Higher pitch
    } else if (line.startsWith("Skeptic:")) {
      currentUtterance.rate = 0.9;  // Slower, cautious
      currentUtterance.pitch = 0.8;  // Lower pitch
    } else if (line.startsWith("Mediator:")) {
      currentUtterance.rate = 1.0;  // Neutral, balanced
      currentUtterance.pitch = 1.0;  // Standard pitch
    }

    // Pick a natural voice if available
    const naturalVoice = voices.find(v => v.name.includes("Natural") || v.name.includes("Neural") || v.name.includes("Google") || v.name.includes("Microsoft"));
    if (naturalVoice) currentUtterance.voice = naturalVoice;

    currentUtterance.volume = 1.0;

    currentUtterance.onend = () => {
      if (index < lines.length - 1) {
        speakLine(lines[index + 1], index + 1);
      }
    };

    speechSynthesis.speak(currentUtterance);
  };

  if (lines.length > 0) speakLine(lines[0], 0);
}

// ===== Buttons =====
document.getElementById("pitchBtn").onclick = () => {
  chrome.runtime.sendMessage({ action: "START_PITCH" });
};

document.getElementById("playBtn").onclick = () => {
  if (lastPitch) speak(lastPitch);
};
document.getElementById("stopBtn").onclick = () => speechSynthesis.cancel();

// ===== Receive Product =====
chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "DISPLAY_PRODUCT") {
    document.getElementById("title").textContent = msg.product.title;
    document.getElementById("price").textContent = msg.product.price;
    document.getElementById("scriptText").value = "Generating discussion...";
    lastPitch = await generatePitch(
      msg.product.title,
      msg.product.price
    );
    document.getElementById("scriptText").value = lastPitch;
    speak(lastPitch); // Auto-play the dialogue
  }
});