"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, RotateCcw, Volume2 } from "lucide-react";
import type { LessonResource } from "@/lib/lesson-resources";
import type { CourseId } from "@/lib/course-data";
import { calculatePhraseMatch } from "@/lib/speaking-match";

type RecognitionResultEvent = Event & {
  results: ArrayLike<{ 0: { transcript: string } }>;
};

type RecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type RecognitionConstructor = new () => RecognitionInstance;

export function SpeakingPractice({ courseId, lessonId, speaking }: { courseId: CourseId; lessonId: string; speaking: LessonResource["speaking"] }) {
  const [transcript, setTranscript] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [message, setMessage] = useState("Clique no microfone e permita o uso do áudio.");
  const recognitionRef = useRef<RecognitionInstance | null>(null);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  async function compare(value = transcript) {
    if (!value.trim()) {
      setScore(null);
      setMessage("Fale ou digite a frase antes de comparar.");
      return;
    }

    const nextScore = calculatePhraseMatch(value, speaking.target);
    setScore(nextScore);
    const feedback =
      nextScore >= 85
        ? "Excelente! A frase ficou muito próxima do modelo."
        : nextScore >= 65
          ? "Bom caminho. Repita prestando atenção à ordem das palavras."
          : "Vamos por partes: ouça o modelo, repita em blocos e tente novamente.";
    setMessage(`${feedback} Salvando a tentativa...`);

    try {
      const response = await fetch("/api/speaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, lessonId, recognizedText: value })
      });
      const result = await response.json() as { phraseMatchPercent?: number; error?: string };
      if (!response.ok || typeof result.phraseMatchPercent !== "number") throw new Error(result.error || "save_failed");
      setScore(result.phraseMatchPercent);
      setMessage(`${feedback} Tentativa salva no seu histórico.`);
    } catch {
      setMessage(`${feedback} O resultado local não pôde ser salvo agora.`);
    }
  }

  function playModel() {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speaking.target);
    utterance.lang = "en-US";
    utterance.rate = 0.86;
    window.speechSynthesis.speak(utterance);
  }

  function startListening() {
    const speechWindow = window as typeof window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setMessage("Reconhecimento de voz indisponível neste navegador. Digite o que falou no campo abaixo.");
      return;
    }

    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setTranscript(spoken);
      void compare(spoken);
    };
    recognition.onerror = () => {
      setMessage("Não consegui captar sua voz. Confira o microfone e tente novamente.");
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);

    setScore(null);
    setMessage("Estou ouvindo... fale a frase em inglês.");
    setIsListening(true);
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setMessage("O microfone já está em uso. Aguarde um instante e tente novamente.");
    }
  }

  function reset() {
    recognitionRef.current?.stop();
    setTranscript("");
    setScore(null);
    setIsListening(false);
    setMessage("Clique no microfone e permita o uso do áudio.");
  }

  return (
    <section className="practice-card speaking-card" aria-labelledby="speaking-practice-title">
      <div className="practice-heading">
        <span className="practice-icon"><Mic size={20} /></span>
        <div>
          <p className="eyebrow">Produção guiada</p>
          <h3 id="speaking-practice-title">Correspondência com a frase-modelo</h3>
        </div>
      </div>

      <p className="practice-prompt">{speaking.prompt}</p>
      <div className="target-phrase">
        <span>Frase-modelo</span>
        <strong lang="en">{speaking.target}</strong>
        <button type="button" onClick={playModel}><Volume2 size={16} /> Ouvir modelo</button>
      </div>

      <div className="speech-actions">
        <button className={isListening ? "record-button listening" : "record-button"} type="button" onClick={startListening} disabled={isListening}>
          <Mic size={19} /> {isListening ? "Ouvindo..." : "Falar agora"}
        </button>
        <button className="quiet-button" type="button" onClick={reset}><RotateCcw size={16} /> Recomeçar</button>
      </div>

      <label className="transcript-field">
        <span>O que foi reconhecido</span>
        <input
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          placeholder="Sua fala aparecerá aqui; você também pode digitar."
          lang="en"
        />
      </label>
      <button className="validate-button" type="button" onClick={() => void compare()}>
        <CheckCircle2 size={17} /> Comparar com a frase
      </button>

      <div className={`speech-result${score !== null ? " has-score" : ""}`} aria-live="polite">
        {score !== null && <strong>{score}% de correspondência</strong>}
        <span>{message}</span>
      </div>
      <p className="practice-tip"><strong>Dica:</strong> {speaking.tip}</p>
      <p className="privacy-copy">A comparação mede palavras reconhecidas, não fonemas, entonação ou pronúncia. O áudio não é armazenado; a transcrição e a pontuação ficam no seu histórico.</p>
    </section>
  );
}
