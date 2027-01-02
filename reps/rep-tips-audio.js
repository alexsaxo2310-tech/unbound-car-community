(() => {
  const status = document.getElementById('audio-status');
  const buttons = document.querySelectorAll('.tip-audio');

  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = 'Audio playback is not supported by this browser.';
    return;
  }

  const speech = window.speechSynthesis;
  let active = null;

  function resetButton(button) {
    button.textContent = 'Play tip';
    button.setAttribute('aria-label', `Play ${button.closest('.tip-card').querySelector('h3').textContent}`);
  }

  function stop() {
    if (!active) return;
    const button = active.button;
    active = null;
    speech.cancel();
    resetButton(button);
  }

  function preferredVoice() {
    const voices = speech.getVoices();
    const english = voices.filter(voice => /^en\b/i.test(voice.lang));
    return english.find(voice => /\b(female|samantha|victoria|karen|moira|tessa|fiona|susan|zira|hazel|sonia|libby|aria|jenny)\b/i.test(voice.name))
      || english.find(voice => voice.default)
      || english[0]
      || voices.find(voice => voice.default)
      || null;
  }

  buttons.forEach(button => {
    const card = button.closest('.tip-card');
    const title = card.querySelector('h3').textContent;
    const text = Array.from(card.children)
      .filter(child => child !== button)
      .map(child => child.innerText)
      .join('\n');

    resetButton(button);
    button.disabled = false;
    button.addEventListener('click', () => {
      if (active && active.button === button) {
        stop();
        return;
      }

      stop();
      status.textContent = '';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      const voice = preferredVoice();
      if (voice) utterance.voice = voice;
      active = { button, utterance };
      button.textContent = 'Stop reading';
      button.setAttribute('aria-label', `Stop reading ${title}`);

      utterance.onend = () => {
        if (active && active.utterance === utterance) {
          active = null;
          resetButton(button);
        }
      };
      utterance.onerror = () => {
        if (active && active.utterance === utterance) {
          active = null;
          resetButton(button);
          status.textContent = 'Unable to play this tip. Please try again or check your device audio.';
        }
      };

      try {
        speech.speak(utterance);
      } catch (error) {
        active = null;
        resetButton(button);
        status.textContent = 'Unable to play this tip. Please try again or check your device audio.';
      }
    });
  });

  status.textContent = '';
  window.addEventListener('pagehide', stop);
})();
