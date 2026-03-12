import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import {
  useAddEntry,
  useClearEntries,
  useGetEntries,
} from "@/hooks/useQueries";
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  Globe,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Trash2,
  Type,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// ─── Languages ────────────────────────────────────────────────────────────────

const LANGUAGES = [
  { flag: "🇺🇸", name: "English", code: "en" },
  { flag: "🇮🇳", name: "Hindi", code: "hi" },
  { flag: "🇫🇷", name: "French", code: "fr" },
  { flag: "🇪🇸", name: "Spanish", code: "es" },
  { flag: "🇩🇪", name: "German", code: "de" },
  { flag: "🇯🇵", name: "Japanese", code: "ja" },
  { flag: "🇨🇳", name: "Chinese", code: "zh" },
  { flag: "🇸🇦", name: "Arabic", code: "ar" },
  { flag: "🇧🇷", name: "Portuguese", code: "pt" },
  { flag: "🇷🇺", name: "Russian", code: "ru" },
  { flag: "🇰🇷", name: "Korean", code: "ko" },
  { flag: "🇮🇹", name: "Italian", code: "it" },
  { flag: "🇹🇷", name: "Turkish", code: "tr" },
  { flag: "🇳🇱", name: "Dutch", code: "nl" },
  { flag: "🇵🇱", name: "Polish", code: "pl" },
  { flag: "🇸🇪", name: "Swedish", code: "sv" },
  { flag: "🇳🇴", name: "Norwegian", code: "no" },
  { flag: "🇩🇰", name: "Danish", code: "da" },
  { flag: "🇫🇮", name: "Finnish", code: "fi" },
  { flag: "🇬🇷", name: "Greek", code: "el" },
  { flag: "🇨🇿", name: "Czech", code: "cs" },
  { flag: "🇷🇴", name: "Romanian", code: "ro" },
  { flag: "🇭🇺", name: "Hungarian", code: "hu" },
  { flag: "🇺🇦", name: "Ukrainian", code: "uk" },
  { flag: "🇻🇳", name: "Vietnamese", code: "vi" },
  { flag: "🇹🇭", name: "Thai", code: "th" },
  { flag: "🇮🇩", name: "Indonesian", code: "id" },
  { flag: "🇲🇾", name: "Malay", code: "ms" },
  { flag: "🇵🇭", name: "Filipino", code: "tl" },
  { flag: "🇮🇱", name: "Hebrew", code: "he" },
  { flag: "🇵🇰", name: "Urdu", code: "ur" },
  { flag: "🇧🇩", name: "Bengali", code: "bn" },
  { flag: "🇰🇪", name: "Swahili", code: "sw" },
  { flag: "🇵🇹", name: "Catalan", code: "ca" },
];

// BCP-47 locale map for TTS
const LANG_BCP47: Record<string, string> = {
  en: "en-US",
  hi: "hi-IN",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  ja: "ja-JP",
  zh: "zh-CN",
  ar: "ar-SA",
  pt: "pt-BR",
  ru: "ru-RU",
  ko: "ko-KR",
  it: "it-IT",
  tr: "tr-TR",
  nl: "nl-NL",
  pl: "pl-PL",
  sv: "sv-SE",
  no: "nb-NO",
  da: "da-DK",
  fi: "fi-FI",
  el: "el-GR",
  cs: "cs-CZ",
  ro: "ro-RO",
  hu: "hu-HU",
  uk: "uk-UA",
  vi: "vi-VN",
  th: "th-TH",
  id: "id-ID",
  ms: "ms-MY",
  tl: "tl-PH",
  he: "he-IL",
  ur: "ur-PK",
  bn: "bn-BD",
  sw: "sw-KE",
  ca: "ca-ES",
};

const LANG_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

// ─── Utilities ────────────────────────────────────────────────────────────────

async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string,
): Promise<string> {
  const src = sourceLang === "auto" ? "autodetect" : sourceLang;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${src}|${targetLang}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Translation API error");
  const data = await res.json();
  if (data?.responseData?.translatedText)
    return data.responseData.translatedText;
  throw new Error("No translation returned");
}

function speakText(text: string, langCode: string) {
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const bcp47 = LANG_BCP47[langCode] ?? langCode;
  utter.lang = bcp47;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(
    (v) => v.lang === bcp47 || v.lang.startsWith(langCode),
  );
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}

// STT types
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}
type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((e: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function useSpeechRecognition() {
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const startRecording = useCallback(
    (lang: string, onResult: (transcript: string) => void) => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast.error("Speech recognition not supported in this browser");
        return;
      }
      const rec = new SR();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = LANG_BCP47[lang] ?? lang;
      recRef.current = rec;
      rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        setIsRecording(false);
        onResult(transcript);
      };
      rec.onerror = (e) => {
        setIsRecording(false);
        toast.error(`Mic error: ${e.error}`);
      };
      rec.onend = () => setIsRecording(false);
      rec.start();
      setIsRecording(true);
    },
    [],
  );

  const stopRecording = useCallback(() => {
    recRef.current?.stop();
    setIsRecording(false);
  }, []);

  return { isRecording, startRecording, stopRecording };
}

// ─── Language Selector Row ─────────────────────────────────────────────────────

interface LangRowProps {
  sourceLang: string;
  targetLang: string;
  onSourceChange: (v: string) => void;
  onTargetChange: (v: string) => void;
  onSwap: () => void;
  sourceOcid: string;
  targetOcid: string;
  swapOcid: string;
  allowAuto?: boolean;
}

function LangRow({
  sourceLang,
  targetLang,
  onSourceChange,
  onTargetChange,
  onSwap,
  sourceOcid,
  targetOcid,
  swapOcid,
  allowAuto = false,
}: LangRowProps) {
  const sourceOptions = allowAuto
    ? [{ flag: "🔍", name: "Auto-detect", code: "auto" }, ...LANGUAGES]
    : LANGUAGES;
  return (
    <div className="flex items-center gap-2">
      <Select value={sourceLang} onValueChange={onSourceChange}>
        <SelectTrigger
          className="flex-1 min-w-0 bg-card border-border/60 text-sm font-medium"
          data-ocid={sourceOcid}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-popover border-border max-h-64">
          {sourceOptions.map((l) => (
            <SelectItem key={l.code} value={l.code}>
              <span className="mr-1.5">{l.flag}</span>
              {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <button
        type="button"
        onClick={onSwap}
        className="flex-shrink-0 w-9 h-9 rounded-full border border-border/60 bg-card flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:shadow-glow-sm transition-all"
        data-ocid={swapOcid}
        aria-label="Swap languages"
      >
        <ArrowLeftRight className="w-4 h-4" />
      </button>

      <Select value={targetLang} onValueChange={onTargetChange}>
        <SelectTrigger
          className="flex-1 min-w-0 bg-card border-border/60 text-sm font-medium"
          data-ocid={targetOcid}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-popover border-border max-h-64">
          {LANGUAGES.map((l) => (
            <SelectItem key={l.code} value={l.code}>
              <span className="mr-1.5">{l.flag}</span>
              {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Text Tab ─────────────────────────────────────────────────────────────────

function TextTab() {
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("es");
  const [inputText, setInputText] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [result, setResult] = useState<{
    source: string;
    translated: string;
    srcLang: string;
    tgtLang: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const addEntry = useAddEntry();

  const handleSwap = () => {
    if (sourceLang === "auto") return;
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsTranslating(true);
    setError("");
    setResult(null);
    try {
      const translated = await translateText(inputText, sourceLang, targetLang);
      setResult({
        source: inputText,
        translated,
        srcLang: sourceLang,
        tgtLang: targetLang,
      });
      await addEntry.mutateAsync({
        speaker: "traveler",
        originalText: inputText,
        translatedText: translated,
        sourceLang,
        targetLang,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Translation failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSpeak = () => {
    if (!result) return;
    speakText(result.translated, result.tgtLang);
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.translated);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied!");
  };

  const srcInfo = LANG_MAP[result?.srcLang ?? ""];
  const tgtInfo = LANG_MAP[result?.tgtLang ?? ""];

  return (
    <div className="flex flex-col gap-4 px-4 pb-4 pt-3">
      <LangRow
        sourceLang={sourceLang}
        targetLang={targetLang}
        onSourceChange={setSourceLang}
        onTargetChange={setTargetLang}
        onSwap={handleSwap}
        sourceOcid="text.select"
        targetOcid="text.target_select"
        swapOcid="text.swap_button"
        allowAuto
      />

      <Textarea
        placeholder="Type your message..."
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        className="min-h-[120px] bg-card border-border/60 text-foreground placeholder:text-muted-foreground resize-none focus-visible:ring-primary/50 text-base"
        data-ocid="text.textarea"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleTranslate();
        }}
      />

      <Button
        onClick={handleTranslate}
        disabled={isTranslating || !inputText.trim()}
        className="w-full bg-primary text-primary-foreground hover:opacity-90 shadow-glow-sm font-semibold tracking-wide text-base py-6"
        data-ocid="text.submit_button"
      >
        {isTranslating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Translating...
          </>
        ) : (
          "Translate"
        )}
      </Button>

      <AnimatePresence mode="wait">
        {isTranslating && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 py-3 px-4 rounded-xl border border-border/40 bg-card"
            data-ocid="text.loading_state"
          >
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">
              Translating...
            </span>
          </motion.div>
        )}

        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-start gap-2 p-4 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive"
            data-ocid="text.error_state"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </motion.div>
        )}

        {result && !isTranslating && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-2xl border border-primary/30 bg-card overflow-hidden shadow-glow"
            data-ocid="text.result_card"
          >
            <div className="px-4 py-3 border-b border-border/40 flex items-center justify-between bg-primary/5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>{srcInfo?.flag ?? ""}</span>
                <span>{srcInfo?.name ?? result.srcLang}</span>
                <ArrowLeftRight className="w-3 h-3 mx-0.5 text-primary/60" />
                <span>{tgtInfo?.flag ?? ""}</span>
                <span className="text-primary font-medium">
                  {tgtInfo?.name ?? result.tgtLang}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  data-ocid="text.speak_button"
                  aria-label="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  data-ocid="text.copy_button"
                  aria-label="Copy translation"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-primary" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
            <div className="px-4 py-3 border-b border-border/30">
              <p className="text-xs text-muted-foreground mb-1">Original</p>
              <p className="text-sm text-foreground/70">{result.source}</p>
            </div>
            <div className="px-4 py-4">
              <p className="text-xs text-muted-foreground mb-2">Translation</p>
              <p className="font-mono text-xl font-semibold text-foreground leading-snug">
                {result.translated}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Mic Button ───────────────────────────────────────────────────────────────

interface MicButtonProps {
  isRecording: boolean;
  onPress: () => void;
  label: string;
  sublabel: string;
  variant: "amber" | "teal";
  text?: string;
  ocid: string;
}

function MicButton({
  isRecording,
  onPress,
  label,
  sublabel,
  variant,
  text,
  ocid,
}: MicButtonProps) {
  const isAmber = variant === "amber";
  const activeClass = isAmber
    ? "bg-primary text-primary-foreground shadow-glow mic-pulse-amber"
    : "bg-secondary text-secondary-foreground shadow-glow-teal mic-pulse-teal";
  const inactiveClass = isAmber
    ? "bg-card text-foreground border-2 border-primary/40 hover:border-primary hover:shadow-glow-sm"
    : "bg-card text-foreground border-2 border-secondary/40 hover:border-secondary hover:shadow-glow-teal-sm";
  const labelColor = isAmber ? "text-primary" : "text-secondary";

  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <div className="text-center">
        <p className={`font-display font-bold text-lg ${labelColor}`}>
          {label}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">{sublabel}</p>
      </div>

      <div className="relative">
        <motion.button
          onClick={onPress}
          className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all ${isRecording ? activeClass : inactiveClass}`}
          whileTap={{ scale: 0.92 }}
          data-ocid={ocid}
          aria-label={isRecording ? "Stop recording" : "Tap to speak"}
        >
          {isRecording ? (
            <MicOff className="w-10 h-10" />
          ) : (
            <Mic className="w-10 h-10" />
          )}
        </motion.button>
      </div>

      <p className="text-xs text-muted-foreground">
        {isRecording ? "Listening... tap to stop" : "Tap to speak"}
      </p>

      <AnimatePresence>
        {text && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`w-full max-w-[280px] rounded-xl px-4 py-3 border ${
              isAmber
                ? "border-primary/30 bg-primary/10"
                : "border-secondary/30 bg-secondary/10"
            }`}
          >
            <p className="text-sm text-center text-foreground/90">{text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Voice Tab ────────────────────────────────────────────────────────────────

function VoiceTab() {
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [travelerText, setTravelerText] = useState("");
  const [localText, setLocalText] = useState("");
  const [activeRecorder, setActiveRecorder] = useState<
    "traveler" | "local" | null
  >(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { isRecording, startRecording, stopRecording } = useSpeechRecognition();
  const addEntry = useAddEntry();

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setTravelerText("");
    setLocalText("");
  };

  const handleTravelerMic = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    setActiveRecorder("traveler");
    startRecording(sourceLang, async (transcript) => {
      setTravelerText(transcript);
      setIsProcessing(true);
      try {
        const translated = await translateText(
          transcript,
          sourceLang,
          targetLang,
        );
        setLocalText(translated);
        speakText(translated, targetLang);
        await addEntry.mutateAsync({
          speaker: "traveler",
          originalText: transcript,
          translatedText: translated,
          sourceLang,
          targetLang,
        });
      } catch {
        toast.error("Translation failed");
      } finally {
        setIsProcessing(false);
        setActiveRecorder(null);
      }
    });
  };

  const handleLocalMic = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    setActiveRecorder("local");
    startRecording(targetLang, async (transcript) => {
      setLocalText(transcript);
      setIsProcessing(true);
      try {
        const translated = await translateText(
          transcript,
          targetLang,
          sourceLang,
        );
        setTravelerText(translated);
        speakText(translated, sourceLang);
        await addEntry.mutateAsync({
          speaker: "local",
          originalText: transcript,
          translatedText: translated,
          sourceLang: targetLang,
          targetLang: sourceLang,
        });
      } catch {
        toast.error("Translation failed");
      } finally {
        setIsProcessing(false);
        setActiveRecorder(null);
      }
    });
  };

  const srcInfo = LANG_MAP[sourceLang];
  const tgtInfo = LANG_MAP[targetLang];

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3">
      <LangRow
        sourceLang={sourceLang}
        targetLang={targetLang}
        onSourceChange={setSourceLang}
        onTargetChange={setTargetLang}
        onSwap={handleSwap}
        sourceOcid="voice.traveler_select"
        targetOcid="voice.local_select"
        swapOcid="text.swap_button"
      />

      {isProcessing && (
        <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Translating...
        </div>
      )}

      <div className="grid grid-cols-1 divide-y divide-border/40 rounded-2xl border border-border/40 bg-card overflow-hidden">
        {/* Traveler Section */}
        <div className="flex flex-col items-center">
          <MicButton
            isRecording={isRecording && activeRecorder === "traveler"}
            onPress={handleTravelerMic}
            label={`You ${srcInfo?.flag ?? ""}`}
            sublabel={srcInfo?.name ?? sourceLang}
            variant="amber"
            text={travelerText}
            ocid="voice.traveler_mic_button"
          />
        </div>

        {/* Local Section */}
        <div className="flex flex-col items-center">
          <MicButton
            isRecording={isRecording && activeRecorder === "local"}
            onPress={handleLocalMic}
            label={`Local ${tgtInfo?.flag ?? ""}`}
            sublabel={tgtInfo?.name ?? targetLang}
            variant="teal"
            text={localText}
            ocid="voice.local_mic_button"
          />
        </div>
      </div>
    </div>
  );
}

// ─── Conversation Tab ─────────────────────────────────────────────────────────

function ConversationTab() {
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [activeRecorder, setActiveRecorder] = useState<
    "traveler" | "local" | null
  >(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { isRecording, startRecording, stopRecording } = useSpeechRecognition();
  const scrollRef = useRef<HTMLDivElement>(null);
  const addEntry = useAddEntry();
  const clearEntries = useClearEntries();
  const { data: entries, isLoading } = useGetEntries();

  // Auto-scroll to bottom on new messages
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional scroll trigger
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
  };

  const handleMicPress = async (speaker: "traveler" | "local") => {
    if (isRecording) {
      stopRecording();
      return;
    }
    const spkLang = speaker === "traveler" ? sourceLang : targetLang;
    const tgtLang = speaker === "traveler" ? targetLang : sourceLang;
    setActiveRecorder(speaker);
    startRecording(spkLang, async (transcript) => {
      setIsProcessing(true);
      try {
        const translated = await translateText(transcript, spkLang, tgtLang);
        speakText(translated, tgtLang);
        await addEntry.mutateAsync({
          speaker,
          originalText: transcript,
          translatedText: translated,
          sourceLang: spkLang,
          targetLang: tgtLang,
        });
      } catch {
        toast.error("Translation failed");
      } finally {
        setIsProcessing(false);
        setActiveRecorder(null);
      }
    });
  };

  const handleClear = async () => {
    await clearEntries.mutateAsync();
    toast.success("Conversation cleared");
  };

  const srcInfo = LANG_MAP[sourceLang];
  const tgtInfo = LANG_MAP[targetLang];

  return (
    <div className="flex flex-col h-full">
      {/* Language row + clear */}
      <div className="px-4 pt-3 pb-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <LangRow
              sourceLang={sourceLang}
              targetLang={targetLang}
              onSourceChange={setSourceLang}
              onTargetChange={setTargetLang}
              onSwap={handleSwap}
              sourceOcid="text.select"
              targetOcid="text.target_select"
              swapOcid="text.swap_button"
            />
          </div>
          <button
            type="button"
            onClick={handleClear}
            disabled={clearEntries.isPending || !entries?.length}
            className="flex-shrink-0 w-9 h-9 rounded-full border border-destructive/40 bg-card flex items-center justify-center text-destructive/70 hover:text-destructive hover:border-destructive transition-all disabled:opacity-40"
            data-ocid="conversation.delete_button"
            aria-label="Clear conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat thread */}
      <ScrollArea
        className="flex-1 px-4"
        ref={scrollRef as any}
        data-ocid="conversation.list"
      >
        {isLoading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-16 rounded-2xl bg-muted/30 animate-pulse ${i % 2 === 0 ? "ml-8" : "mr-8"}`}
              />
            ))}
          </div>
        ) : !entries?.length ? (
          <div
            className="flex flex-col items-center justify-center py-16 text-center"
            data-ocid="conversation.empty_state"
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
              <MessageSquare className="w-7 h-7 text-primary/60" />
            </div>
            <p className="font-display font-semibold text-foreground/80">
              No conversation yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Tap a mic button below to start talking
            </p>
          </div>
        ) : (
          <div className="py-3 space-y-3">
            {entries.map((entry, idx) => {
              const isTraveler = entry.speaker === "traveler";
              const srcL = LANG_MAP[entry.sourceLang];
              const tgtL = LANG_MAP[entry.targetLang];
              return (
                <motion.div
                  key={String(entry.timestamp)}
                  initial={{ opacity: 0, x: isTraveler ? 20 : -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex flex-col gap-1 ${isTraveler ? "items-end" : "items-start"}`}
                  data-ocid={`conversation.item.${idx + 1}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-card-lift ${
                      isTraveler
                        ? "bg-primary/20 border border-primary/30 rounded-tr-sm"
                        : "bg-secondary/20 border border-secondary/30 rounded-tl-sm"
                    }`}
                  >
                    <p className="text-xs text-muted-foreground mb-1">
                      {entry.originalText}
                    </p>
                    <p className="font-semibold text-foreground text-base leading-snug">
                      {entry.translatedText}
                    </p>
                    <div className="flex items-center justify-between mt-2 gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] px-1.5 py-0 border-0 ${
                          isTraveler
                            ? "bg-primary/15 text-primary"
                            : "bg-secondary/15 text-secondary"
                        }`}
                      >
                        {srcL?.flag ?? ""}{" "}
                        {srcL?.code?.toUpperCase() ?? entry.sourceLang} →{" "}
                        {tgtL?.flag ?? ""}{" "}
                        {tgtL?.code?.toUpperCase() ?? entry.targetLang}
                      </Badge>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(entry.translatedText, entry.targetLang)
                        }
                        className="text-muted-foreground hover:text-primary transition-colors"
                        aria-label="Replay"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* Processing indicator */}
      {isProcessing && (
        <div className="px-4 py-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
          Translating...
        </div>
      )}

      {/* Two-mic bottom bar */}
      <div className="px-4 py-3 border-t border-border/40 grid grid-cols-2 gap-3">
        <motion.button
          onClick={() => handleMicPress("traveler")}
          whileTap={{ scale: 0.95 }}
          className={`flex items-center justify-center gap-2 h-14 rounded-2xl font-semibold text-sm transition-all ${
            isRecording && activeRecorder === "traveler"
              ? "bg-primary text-primary-foreground shadow-glow mic-pulse-amber"
              : "bg-primary/15 text-primary border border-primary/40 hover:bg-primary/25"
          }`}
          data-ocid="conversation.traveler_mic_button"
          aria-label={
            isRecording && activeRecorder === "traveler"
              ? "Stop"
              : `Speak as You (${srcInfo?.name})`
          }
        >
          {isRecording && activeRecorder === "traveler" ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
          <span>{srcInfo?.flag ?? ""} You</span>
        </motion.button>

        <motion.button
          onClick={() => handleMicPress("local")}
          whileTap={{ scale: 0.95 }}
          className={`flex items-center justify-center gap-2 h-14 rounded-2xl font-semibold text-sm transition-all ${
            isRecording && activeRecorder === "local"
              ? "bg-secondary text-secondary-foreground shadow-glow-teal mic-pulse-teal"
              : "bg-secondary/15 text-secondary border border-secondary/40 hover:bg-secondary/25"
          }`}
          data-ocid="conversation.local_mic_button"
          aria-label={
            isRecording && activeRecorder === "local"
              ? "Stop"
              : `Speak as Local (${tgtInfo?.name})`
          }
        >
          {isRecording && activeRecorder === "local" ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
          <span>{tgtInfo?.flag ?? ""} Local</span>
        </motion.button>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

type TabId = "text" | "voice" | "conversation";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("text");

  const tabs: { id: TabId; label: string; Icon: React.ElementType }[] = [
    { id: "text", label: "Text", Icon: Type },
    { id: "voice", label: "Voice", Icon: Mic },
    { id: "conversation", label: "Chat", Icon: MessageSquare },
  ];

  return (
    <div className="min-h-dvh bg-background font-body flex flex-col items-center">
      {/* Noise overlay */}
      <div className="fixed inset-0 noise-overlay pointer-events-none z-0" />

      {/* Phone shell on desktop */}
      <div className="relative z-10 w-full max-w-[430px] min-h-dvh flex flex-col shadow-[0_0_60px_oklch(0_0_0/0.5)]">
        {/* Header */}
        <header className="flex-shrink-0">
          {/* Hero image */}
          <div className="relative h-28 overflow-hidden">
            <img
              src="/assets/generated/traveltalk-hero.dim_860x240.jpg"
              alt=""
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-transparent to-background/80" />
            <div className="absolute inset-0 flex items-end px-4 pb-3">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex items-center gap-2.5"
              >
                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-glow">
                  <Globe className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="font-display font-bold text-xl leading-none text-foreground tracking-tight">
                    TravelTalk
                  </h1>
                  <p className="text-[11px] text-primary/80 mt-0.5">
                    Your travel translation companion
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </header>

        {/* Tab content */}
        <main className="flex-1 overflow-hidden flex flex-col bg-background">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="flex-1 overflow-y-auto"
            >
              {activeTab === "text" && <TextTab />}
              {activeTab === "voice" && <VoiceTab />}
              {activeTab === "conversation" && (
                <div
                  className="flex flex-col"
                  style={{ height: "calc(100dvh - 7rem - 4rem)" }}
                >
                  <ConversationTab />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom nav */}
        <nav className="flex-shrink-0 border-t border-border/50 bg-card/80 backdrop-blur-md">
          <div className="grid grid-cols-3">
            {tabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`relative flex flex-col items-center justify-center gap-1 py-3 text-xs font-medium transition-all ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground/70"
                  }`}
                  data-ocid={`nav.${id}_tab`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <div
                    className={`p-1.5 rounded-xl transition-all ${
                      isActive ? "bg-primary/15" : ""
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  {label}
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 w-6 h-0.5 bg-primary rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Footer (outside phone shell, desktop only) */}
      <footer className="relative z-10 py-4 text-center hidden md:block">
        <p className="text-xs text-muted-foreground/50">
          &copy; {new Date().getFullYear()}. Built with ❤️ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary/60 hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </footer>

      <Toaster />
    </div>
  );
}
