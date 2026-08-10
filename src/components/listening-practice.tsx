"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Headphones, Play, Volume2 } from "lucide-react";
import type { LessonResource } from "@/lib/lesson-resources";

type ListeningLayer = 1 | 2 | 3;

export function ListeningPractice({ listening }: { listening: LessonResource["listening"] }) {
  const [activeLayer, setActiveLayer] = useState<ListeningLayer>(1);
  const [answerVisible, setAnswerVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => () => window.speechSynthesis.cancel(), []);

  function play(rate: number) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(listening.text);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(
      (voice) => /^en-(US|GB|CA|AU)/.test(voice.lang) && /Google|Microsoft|Samantha|Daniel|Karen/i.test(voice.name)
    ) ?? voices.find((voice) => voice.lang.startsWith("en"));

    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang = preferredVoice?.lang ?? "en-US";
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(utterance);
  }

  const layerCopy = {
    1: {
      title: "Camada 1 · Antecipar",
      description: "Leia as palavras-chave, depois ouça devagar. Busque apenas o assunto.",
      rate: 0.72
    },
    2: {
      title: "Camada 2 · Compreender",
      description: "Ouça em velocidade natural sem ler. Identifique pessoas, ações e números.",
      rate: 0.96
    },
    3: {
      title: "Camada 3 · Confirmar",
      description: "Leia a transcrição, ouça novamente e repita uma frase por shadowing.",
      rate: 0.9
    }
  } satisfies Record<ListeningLayer, { title: string; description: string; rate: number }>;

  const currentLayer = layerCopy[activeLayer];

  return (
    <section className="practice-card listening-card" aria-labelledby="listening-practice-title">
      <div className="practice-heading">
        <span className="practice-icon"><Headphones size={20} /></span>
        <div>
          <p className="eyebrow">Método PDP</p>
          <h3 id="listening-practice-title">Escuta em camadas</h3>
        </div>
      </div>

      <div className="layer-tabs" aria-label="Camadas de escuta">
        {([1, 2, 3] as ListeningLayer[]).map((layer) => (
          <button
            key={layer}
            type="button"
            className={activeLayer === layer ? "active" : ""}
            aria-pressed={activeLayer === layer}
            onClick={() => {
              window.speechSynthesis.cancel();
              setIsPlaying(false);
              setActiveLayer(layer);
            }}
          >
            {layer}
          </button>
        ))}
      </div>

      <div className="layer-stage">
        <p className="eyebrow">{currentLayer.title}</p>
        <p>{currentLayer.description}</p>

        {activeLayer === 1 && (
          <div className="keyword-list">
            {listening.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}
          </div>
        )}

        {activeLayer === 3 && (
          <div className="transcript-box">
            <strong lang="en">{listening.text}</strong>
            <span>{listening.translation}</span>
          </div>
        )}

        <button className="listen-button" type="button" onClick={() => play(currentLayer.rate)} disabled={isPlaying}>
          {isPlaying ? <Volume2 size={18} /> : <Play size={18} fill="currentColor" />}
          {isPlaying ? "Reproduzindo..." : activeLayer === 2 ? "Ouvir em velocidade natural" : "Ouvir esta camada"}
        </button>
      </div>

      <div className="listening-question">
        <span>Pergunta de compreensão</span>
        <strong>{listening.question}</strong>
        <button type="button" onClick={() => setAnswerVisible((current) => !current)}>
          {answerVisible ? <EyeOff size={16} /> : <Eye size={16} />}
          {answerVisible ? "Ocultar resposta" : "Conferir resposta"}
        </button>
        {answerVisible && <p>{listening.answer}</p>}
      </div>
    </section>
  );
}
