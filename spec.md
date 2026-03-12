# TravelTalk — Smart Traveler Translation App

## Current State
Basic single-direction translator exists with text/voice input, MyMemory API for translation, Web Speech API for TTS, and a simple translation history backend.

## Requested Changes (Diff)

### Add
- Two-Way Conversation Mode: alternating speech bubbles between Traveler and Local, each side has its own mic button and language selector
- Conversation thread UI: chat-bubble style showing each message in original + translated form, indicating speaker side (left = local, right = traveler)
- Auto language detection using MyMemory API (langpair=autodetect|target)
- 30+ supported languages with flag emojis
- Mobile-first layout optimized for one-handed use
- Fullscreen conversation view mode
- Quick-swap button to swap traveler ↔ local languages
- Tap-to-replay any bubble's audio
- Backend stores full conversation sessions with speaker role, original text, translated text, source lang, target lang, timestamp

### Modify
- Replace single-direction translation with two-sided conversation architecture
- Upgrade language list from ~12 to 30+ global languages
- Redesign UI: three views — Text tab, Voice tab, Conversation tab
- History panel replaced by in-app conversation thread per session

### Remove
- Standalone history panel (replaced by conversation thread)

## Implementation Plan
1. Backend: ConversationEntry records with speaker ("traveler" | "local"), originalText, translatedText, sourceLang, targetLang, timestamp
2. Backend: addEntry, getEntries, clearEntries methods
3. Frontend: Three tab views — Text, Voice, Conversation
4. Text tab: source lang selector + input, target lang selector, translate button, result display
5. Voice tab: two large mic buttons (Traveler / Local), each auto-translates and speaks result in opposite language
6. Conversation tab: chat bubble thread, traveler bubbles on right, local on left, each bubble shows original + translated, tap to replay
7. Language swap button between both language selectors
8. 30+ language list with flag emojis
9. All translation via MyMemory free API
10. TTS via window.speechSynthesis with language-appropriate voice selection
11. Mobile-first design with large tap targets
