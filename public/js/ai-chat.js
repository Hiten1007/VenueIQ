/**
 * VenueIQ — AI Chat Module
 * ==========================
 * Handles the Gemini AI assistant chat interface.
 * Sends prompts to the backend and displays responses.
 *
 * Google Service: Google Gemini API
 *
 * @file ai-chat.js
 */

/* global document, fetch, Accessibility */

const AIChat = (() => {
  'use strict';

  /** @type {string|null} Last AI response for TTS */
  let lastAIResponse = null;

  /**
   * Initializes the chat module.
   * Sets up event listeners for send button and Enter key.
   */
  function init() {
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send');
    const ttsBtn = document.getElementById('chat-tts');

    if (sendBtn) {
      sendBtn.addEventListener('click', handleSend);
    }

    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSend();
        }
      });
    }

    if (ttsBtn) {
      ttsBtn.addEventListener('click', handleTTS);
    }

    console.log('🤖 AI Chat module initialized');
  }

  /**
   * Handles sending a message to the AI assistant.
   */
  async function handleSend() {
    const input = document.getElementById('chat-input');
    const prompt = input.value.trim();

    if (!prompt) return;

    // Display user message
    addMessage(prompt, 'user');
    input.value = '';
    input.focus();

    // Show loading indicator
    const loadingId = addMessage('Thinking...', 'system');

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      // Remove loading indicator
      removeMessage(loadingId);

      // Display AI response
      addMessage(data.response, 'ai');
      lastAIResponse = data.response;

      // Show metadata if from cache or fallback
      if (data.metadata.fromCache) {
        addMessage('(Response served from cache)', 'system');
      }
      if (data.metadata.fallback) {
        addMessage('(AI is using fallback mode — Gemini API may be unavailable)', 'system');
      }
    } catch (error) {
      removeMessage(loadingId);
      addMessage('Sorry, I encountered an error. Please try again.', 'ai');
      console.error('AI Chat error:', error);
    }
  }

  /**
   * Reads the last AI response aloud using Google Cloud TTS.
   */
  async function handleTTS() {
    if (!lastAIResponse) {
      Accessibility.announce('No AI response to read aloud');
      return;
    }

    const ttsBtn = document.getElementById('chat-tts');
    if (ttsBtn) {
      ttsBtn.disabled = true;
      ttsBtn.textContent = '⏳';
    }

    try {
      const response = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: lastAIResponse.substring(0, 500),
          languageCode: 'en-US'
        })
      });

      const data = await response.json();

      if (data.available && data.audio) {
        // Play the audio
        const audio = new Audio(`data:audio/mpeg;base64,${data.audio}`);
        audio.play();
        Accessibility.announce('Playing audio response');
      } else {
        // Fallback to browser TTS
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(lastAIResponse.substring(0, 300));
          utterance.rate = 0.9;
          window.speechSynthesis.speak(utterance);
          Accessibility.announce('Reading response aloud using browser speech');
        } else {
          Accessibility.announce('Text-to-speech is not available');
        }
      }
    } catch (error) {
      console.error('TTS error:', error);
      // Fallback to browser TTS
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(lastAIResponse.substring(0, 300));
        window.speechSynthesis.speak(utterance);
      }
    } finally {
      if (ttsBtn) {
        ttsBtn.disabled = false;
        ttsBtn.textContent = '🔊';
      }
    }
  }

  /**
   * Adds a message to the chat panel.
   * @param {string} text - Message text
   * @param {string} type - 'user', 'ai', or 'system'
   * @returns {string} Message element ID for later removal
   */
  function addMessage(text, type) {
    const container = document.getElementById('chat-messages');
    if (!container) return '';

    const id = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const msg = document.createElement('div');
    msg.id = id;
    msg.className = `chat-message chat-message--${type}`;

    // Format the text — preserve line breaks and bullet points
    msg.innerHTML = formatChatText(text);

    const senderLabel = { user: 'You', ai: 'VenueIQ AI', system: 'System' }[type];
    msg.setAttribute('aria-label', `${senderLabel}: ${text.substring(0, 100)}`);

    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;

    return id;
  }

  /**
   * Removes a message by ID.
   * @param {string} id - Message element ID
   */
  function removeMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  /**
   * Formats chat text with basic markdown-like rendering.
   * @param {string} text - Raw text
   * @returns {string} HTML-formatted text
   */
  function formatChatText(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n- /g, '<br>• ')
      .replace(/\n\d+\. /g, (match) => '<br>' + match.trim() + ' ')
      .replace(/\n/g, '<br>');
  }

  return { init, addMessage, handleTTS };
})();
