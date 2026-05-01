import { pipeline } from "https://cdn.jsdelivr.net/npm/@xenova/transformers";

let summarizer;

// Load model
async function loadModel() {
  summarizer = await pipeline(
    "summarization",
    "Xenova/distilbart-cnn-6-6"
  );
  console.log("Model loaded!");
}

loadModel();

// Better chunking (word-based, not character-based)
function splitText(text, maxWords = 250) {
  const words = text.split(" ");
  const chunks = [];

  for (let i = 0; i < words.length; i += maxWords) {
    chunks.push(words.slice(i, i + maxWords).join(" "));
  }

  return chunks;
}

// Small delay helper (prevents browser freeze)
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

window.summarize = async function () {
  const input = document.getElementById("input").value;
  const output = document.getElementById("output");
  const button = document.querySelector("button");

  if (!summarizer) {
    output.innerText = "Model is still loading... please wait.";
    return;
  }

  if (!input.trim()) {
    output.innerText = " Please enter some text.";
    return;
  }

  //  LOCK UI IMMEDIATELY (prevents double click)
  button.disabled = true;
  button.style.opacity = "0.6";
  button.style.cursor = "not-allowed";

  // FORCE UI UPDATE BEFORE HEAVY WORK
  output.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Processing your text...
  `;

  await new Promise(requestAnimationFrame);

  const chunks = splitText(input, 200);
  let summaries = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    const result = await summarizer(
      "Summarize in 2 short sentences:\n\n" + chunk,
      {
        max_length: 60,
        min_length: 20,
      }
    );

    summaries.push(result[0].summary_text);

    // Let browser breathe (prevents "page unresponsive")
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  const combined = summaries.join(" ");

  const final = await summarizer(
    "Give 3–4 key bullet-like points:\n\n" + combined,
    {
      max_length: 80,
      min_length: 30,
    }
  );

  output.innerText = final[0].summary_text;

  // RESTORE BUTTON
  button.disabled = false;
  button.style.opacity = "1";
  button.style.cursor = "pointer";
};