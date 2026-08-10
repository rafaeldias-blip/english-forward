"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, RotateCcw, Volume2 } from "lucide-react";
import type { LessonResource } from "@/lib/lesson-resources";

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

function normalizeWords(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9' ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function wordDistance(first: string[], second: string[]) {
  const matrix = Array.from({ length: first.length + 1 }, () =>
    Array<number>(second.length + 1).fill(0)
  );

  for (let row = 0; row <= first.length; row += 1) matrix[row][0] = row;
  for (let column = 0; column <= second.length; column += 1) matrix[0][column] = column;

  for (let row = 1; row <= first.length; row += 1) {
    for (let column = 1; column <= second.length; column += 1) {
      const cost = first[row - 1] === second[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost
      );
    }
  }

  return matrix[first.length][second.length];
}

function calculateScore(spoken: string, target: string) {
  const spokenWords = normalizeWords(spoken);
  const targetWords = normalizeWords(target);
  const longest = Math.max(spokenWords.length, targetWords.length, 1);
  return Math.max(0, Math.round((1 - wordDistance(spokenWords, targetWords) / longest) * 100));
}

export function SpeakingPractice({ speaking }: { speaking: LessonResource["speaking"] }) {
  const [transcript, setTranscript] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [message, setMessage] = useState("Clique no microfone e permita o uso do áudio.");
  const recognitionRef = useRef<RecognitionInstance | null>(null);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  function validate(value = transcript) {
    if (!value.trim()) {
      setScore(null);
      setMessage("Fale ou digite a frase antes de validar.");
      return;
    }

    const nextScore = calculateScore(value, speaking.target);
    setScore(nextScore);
    setMessage(
      nextScore >= 85
        ? "Excelente! A frase ficou muito próxima do modelo."
        : nextScore >= 65
          ? "Bom caminho. Repita prestando atenção à ordem das palavras."
          : "Vamos por partes: ouça o modelo, repita em blocos e tente novamente."
    );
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
      validate(spoken);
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
          <h3 id="speaking-practice-title">Desafio de fala</h3>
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
      <button className="validate-button" type="button" onClick={() => validate()}>
        <CheckCircle2 size={17} /> Validar pronúncia
      </button>

      <div className={`speech-result${score !== null ? " has-score" : ""}`} aria-live="polite">
        {score !== null && <strong>{score}% de correspondência</strong>}
        <span>{message}</span>
      </div>
      <p className="practice-tip"><strong>Dica:</strong> {speaking.tip}</p>
      <p className="privacy-copy">A validação acontece no navegador. O aplicativo não armazena sua gravação.</p>
    </section>
  );
}
