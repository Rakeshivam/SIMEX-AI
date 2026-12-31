"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { SimexApiClient } from "@simex/api-client";
import { SimexApiError } from "@simex/api-client";
import type {
  AiCitation,
  AiConversationSummary,
  AiMessageView,
  AiPracticeQuestion,
  AiQuotaStatus,
  AiToolTrace,
  LanguageCode,
} from "@simex/types";
import {
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SHADOWS,
  SIMEX_SPRINT5_COPY,
  SIMEX_SPRINT6_COPY,
} from "@simex/ui";
import { SimexIcon } from "./SimexBrandVisuals";

export interface AiTutorPanelProps {
  client: SimexApiClient;
  language: LanguageCode;
  isAuthenticated: boolean;
  experienceSlug?: string | null;
  experienceTitle?: string | null;
  selectedComponentId?: string | null;
  selectedComponentTitle?: string | null;
  experimentState?: {
    simulationSlug: string;
    inputs: Record<string, number | string | boolean>;
    computedOutputs: Record<string, number | string>;
  } | null;
  compact?: boolean;
  onRequestAuth?: () => void;
}

export function AiTutorPanel({
  client,
  language,
  isAuthenticated,
  experienceSlug,
  experienceTitle,
  selectedComponentId,
  selectedComponentTitle,
  experimentState,
  compact = false,
  onRequestAuth,
}: AiTutorPanelProps) {
  const copy = SIMEX_SPRINT5_COPY[language];
  const copy6 = SIMEX_SPRINT6_COPY[language];

  const [quota, setQuota] = useState<AiQuotaStatus | null>(null);
  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageView[]>([]);
  const [streamingText, setStreamingText] = useState<string>("");
  const [streamingTools, setStreamingTools] = useState<AiToolTrace[]>([]);
  const [streamingCitations, setStreamingCitations] = useState<AiCitation[]>([]);
  const [practiceQuestions, setPracticeQuestions] = useState<AiPracticeQuestion[]>([]);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 420));
    utter.lang = language === "hi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utter);
  }

  function handleVoiceCapture() {
    if (!isAuthenticated) {
      onRequestAuth?.();
      setErrorMsg(copy.signInPrompt);
      return;
    }
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const RecognitionCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setErrorMsg(copy6.voiceUnsupported);
      return;
    }

    const rec = new RecognitionCtor();
    rec.lang = language === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    setListening(true);
    setErrorMsg(null);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript ?? "";
      if (spoken.trim()) {
        setDraft(spoken.trim());
        void (async () => {
          setBusy(true);
          try {
            const voiceRes = await client.sendVoiceTutorTurn({
              transcript: spoken.trim(),
              experienceSlug: experienceSlug ?? undefined,
              selectedComponentId: selectedComponentId ?? undefined,
              language,
            });
            const nowIso = new Date().toISOString();
            setMessages((prev) => [
              ...prev,
              {
                id: `v-u-${Date.now()}`,
                conversationId: activeConvId ?? "voice",
                role: "USER",
                content: voiceRes.transcript,
                modelProvider: voiceRes.provider,
                modelId: "voice-asr",
                modelTier: "FAST",
                citations: [],
                toolCalls: [],
                promptTokens: 0,
                completionTokens: 0,
                latencyMs: 0,
                safetyFlagged: false,
                createdAt: nowIso,
              },
              {
                id: `v-a-${Date.now()}`,
                conversationId: activeConvId ?? "voice",
                role: "ASSISTANT",
                content: voiceRes.replyText,
                modelProvider: voiceRes.provider,
                modelId: "voice-tts-preview",
                modelTier: "FAST",
                citations: voiceRes.citations,
                toolCalls: voiceRes.toolCalls,
                promptTokens: 0,
                completionTokens: 0,
                latencyMs: 0,
                safetyFlagged: voiceRes.safetyFlagged,
                createdAt: nowIso,
              },
            ]);
            setQuota(voiceRes.quota);
            speakText(voiceRes.replyText);
          } catch (err) {
            setErrorMsg(err instanceof SimexApiError ? err.message : copy.offlineNotice);
          } finally {
            setBusy(false);
          }
        })();
      }
    };
    rec.onerror = () => {
      setListening(false);
      setErrorMsg(copy6.voiceUnsupported);
    };
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function handleImageSelected(file: File | null) {
    if (!file) return;
    if (!isAuthenticated) {
      onRequestAuth?.();
      setErrorMsg(copy.signInPrompt);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrorMsg("Only JPEG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg("Image must be <= 4 MB.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      });
      const res = await client.submitImageDoubt({
        imageBase64: dataUrl,
        question: draft.trim() || undefined,
        experienceSlug: experienceSlug ?? undefined,
        selectedComponentId: selectedComponentId ?? undefined,
        language,
      });
      const nowIso = new Date().toISOString();
      setMessages((prev) => [
        ...prev,
        {
          id: `i-u-${Date.now()}`,
          conversationId: activeConvId ?? "vision",
          role: "USER",
          content: `[${copy6.imageUploadButton}: ${file.name}] ${draft.trim()}`,
          modelProvider: res.provider,
          modelId: "image-upload",
          modelTier: "VISION",
          citations: [],
          toolCalls: [],
          promptTokens: 0,
          completionTokens: 0,
          latencyMs: 0,
          safetyFlagged: false,
          createdAt: nowIso,
        },
        {
          id: `i-a-${Date.now()}`,
          conversationId: activeConvId ?? "vision",
          role: "ASSISTANT",
          content: `${res.analysisText}\n\n${res.privacyNotice}`,
          modelProvider: res.provider,
          modelId: "simex-vision-dev",
          modelTier: "VISION",
          citations: res.citations,
          toolCalls: [],
          promptTokens: 0,
          completionTokens: 0,
          latencyMs: 0,
          safetyFlagged: res.safetyFlagged,
          createdAt: nowIso,
        },
      ]);
      setQuota(res.quota);
      setDraft("");
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? err.message : copy.offlineNotice);
    } finally {
      setBusy(false);
    }
  }

  const loadHeaderData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [q, list] = await Promise.all([
        client.getAiQuota(),
        compact ? Promise.resolve([]) : client.listAiConversations(15),
      ]);
      setQuota(q);
      if (!compact) setConversations(list);
    } catch {
      // Keep UI calm before migration 0004 or offline
    }
  }, [client, isAuthenticated, compact]);

  useEffect(() => {
    void loadHeaderData();
  }, [loadHeaderData]);

  async function ensureConversation(): Promise<string> {
    if (activeConvId) return activeConvId;
    const created = await client.createAiConversation({
      title: selectedComponentTitle
        ? `${selectedComponentTitle}`
        : experienceTitle ?? (language === "hi" ? "विज्ञान अध्ययन" : "Science Tutor"),
      experienceSlug: experienceSlug ?? undefined,
      selectedComponentId: selectedComponentId ?? undefined,
      language,
    });
    setActiveConvId(created.id);
    setQuota(created.quota);
    if (!compact) {
      void client.listAiConversations(15).then(setConversations).catch(() => undefined);
    }
    return created.id;
  }

  async function handleSelectConversation(id: string) {
    setErrorMsg(null);
    setPracticeQuestions([]);
    try {
      const detail = await client.getAiConversation(id);
      setActiveConvId(detail.id);
      setMessages(detail.messages);
      setQuota(detail.quota);
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? err.message : copy.offlineNotice);
    }
  }

  async function handleAsk(promptOverride?: string) {
    const text = (promptOverride ?? draft).trim();
    if (!text) return;
    if (!isAuthenticated) {
      onRequestAuth?.();
      setErrorMsg(copy.signInPrompt);
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setStreamingText("");
    setStreamingTools([]);
    setStreamingCitations([]);
    if (!promptOverride) setDraft("");

    try {
      const convId = await ensureConversation();
      const optimisticUser: AiMessageView = {
        id: `temp-${Date.now()}`,
        conversationId: convId,
        role: "USER",
        content: text,
        modelProvider: "mock",
        modelId: "learner-input",
        modelTier: "FAST",
        citations: [],
        toolCalls: [],
        promptTokens: 0,
        completionTokens: 0,
        latencyMs: 0,
        safetyFlagged: false,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);

      await client.streamAiMessage(
        convId,
        {
          content: text,
          experienceSlug: experienceSlug ?? undefined,
          selectedComponentId: selectedComponentId ?? undefined,
          experimentState: experimentState ?? undefined,
          language,
        },
        (evt) => {
          if (evt.type === "tool") {
            setStreamingTools((prev) => [...prev, evt.trace]);
          } else if (evt.type === "citation") {
            setStreamingCitations(evt.citations);
          } else if (evt.type === "token") {
            setStreamingText((prev) => prev + evt.text);
          } else if (evt.type === "done") {
            setMessages((prev) => [...prev, evt.message]);
            setQuota(evt.quota);
            setStreamingText("");
            setStreamingTools([]);
            setStreamingCitations([]);
          } else if (evt.type === "error") {
            setErrorMsg(evt.code === "ENTITLEMENT_QUOTA_EXCEEDED" ? copy.quotaExhausted : evt.message);
          }
        }
      );

      if (!compact) {
        void client.listAiConversations(15).then(setConversations).catch(() => undefined);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof SimexApiError
          ? err.code === "ENTITLEMENT_QUOTA_EXCEEDED"
            ? copy.quotaExhausted
            : `${err.code}: ${err.message}`
          : copy.offlineNotice
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePractice() {
    if (!isAuthenticated) {
      onRequestAuth?.();
      setErrorMsg(copy.signInPrompt);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await client.generateAiPractice({
        experienceSlug: experienceSlug ?? undefined,
        selectedComponentId: selectedComponentId ?? undefined,
        topic: selectedComponentTitle ?? experienceTitle ?? undefined,
        count: 2,
        language,
      });
      setPracticeQuestions(res.questions);
      setPracticeAnswers({});
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? err.message : copy.offlineNotice);
    } finally {
      setBusy(false);
    }
  }

  const quickPrompts =
    language === "hi"
      ? [
          selectedComponentTitle
            ? `${selectedComponentTitle} का मुख्य कार्य क्या है?`
            : "दोहरा परिसंचरण क्या है?",
          "ओम का नियम सरल उदाहरण से समझाएं",
        ]
      : [
          selectedComponentTitle
            ? `Why is ${selectedComponentTitle} important in this model?`
            : "Explain double circulation step-by-step",
          "How does a split-ring commutator keep a DC motor rotating?",
        ];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: compact ? "1fr" : "240px minmax(0, 1fr)",
        gap: 14,
        alignItems: "start",
      }}
    >
      {!compact && (
        <aside className="simex-card" style={{ padding: 14, display: "grid", gap: 10 }}>
          <button
            type="button"
            onClick={() => {
              setActiveConvId(null);
              setMessages([]);
              setPracticeQuestions([]);
            }}
            style={{
              padding: "9px 12px",
              borderRadius: 10,
              border: "none",
              background: SIMEX_COLORS_LIGHT.brandPrimary,
              color: "#FFFFFF",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            + {copy.newChatButton}
          </button>

          <div style={{ fontSize: 12, fontWeight: 700, color: SIMEX_COLORS_LIGHT.textSecondary }}>
            {copy.conversationsTitle}
          </div>

          {conversations.length === 0 ? (
            <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.45 }}>
              {copy.emptyConversations}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void handleSelectConversation(c.id)}
                  style={{
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: 9,
                    border: `1px solid ${c.id === activeConvId ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                    background: c.id === activeConvId ? "#EEF2FF" : "#FFFFFF",
                    fontSize: 12,
                    fontWeight: c.id === activeConvId ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  <div>{c.title}</div>
                  <div style={{ fontSize: 10, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                    {c.messageCount} msgs
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
      )}

      <section
        className={compact ? undefined : "simex-card"}
        style={{
          padding: compact ? 0 : 18,
          display: "grid",
          gap: 12,
          boxShadow: compact ? undefined : SIMEX_SHADOWS.softCard,
        }}
      >
        {/* Header + Free Mock Gateway Badge + Daily Quota */}
        <div
          className="simex-dark-stage"
          style={{
            borderRadius: 12,
            padding: compact ? "10px 12px" : "14px 16px",
            color: "#FFFFFF",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <SimexIcon name="sparkles" size={compact ? 16 : 20} color="#A78BFA" />
            <div>
              <div style={{ fontWeight: 700, fontSize: compact ? 13 : 16 }}>{copy.tutorTitle}</div>
              {!compact && <div style={{ fontSize: 12, color: "#CBD5E1" }}>{copy.tutorSubtitle}</div>}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span
              style={{
                padding: "3px 9px",
                borderRadius: 999,
                background: "rgba(22, 163, 106, 0.22)",
                border: "1px solid rgba(74, 222, 128, 0.45)",
                color: "#BBF7D0",
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {copy.mockGatewayBadge}
            </span>
            {quota && (
              <span
                style={{
                  padding: "3px 9px",
                  borderRadius: 999,
                  background: "rgba(65, 105, 225, 0.28)",
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {copy.quotaLabel}: {quota.remainingToday}/{quota.dailyLimit}
              </span>
            )}
          </div>
        </div>

        {/* Auth Gate Notice */}
        {!isAuthenticated && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: "#EEF2FF",
              border: "1px solid #C7D2FE",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              fontSize: 12,
            }}
          >
            <span>{copy.signInPrompt}</span>
            {onRequestAuth && (
              <button
                type="button"
                onClick={onRequestAuth}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: SIMEX_COLORS_LIGHT.brandPrimary,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Sign In
              </button>
            )}
          </div>
        )}

        {/* Quick Context-Linked Prompts */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              disabled={busy}
              onClick={() => void handleAsk(p)}
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid #C7D2FE",
                background: "#EEF2FF",
                color: SIMEX_COLORS_LIGHT.brandPrimaryDark,
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGeneratePractice()}
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              border: "1px solid #C4B5FD",
              background: "#F5F3FF",
              color: "#6D28D9",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {copy.practiceButton}
          </button>
        </div>

        {/* Message Stream */}
        <div
          style={{
            display: "grid",
            gap: 10,
            maxHeight: compact ? 250 : 380,
            overflowY: "auto",
            paddingRight: 4,
          }}
        >
          {messages.map((msg) => {
            const isUser = msg.role === "USER";
            return (
              <div
                key={msg.id}
                style={{
                  justifySelf: isUser ? "end" : "start",
                  maxWidth: "92%",
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: isUser
                    ? SIMEX_COLORS_LIGHT.brandPrimary
                    : msg.safetyFlagged
                    ? "#FEF2F2"
                    : SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                  color: isUser ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                  border: msg.safetyFlagged ? "1px solid #FECACA" : "none",
                  fontSize: 13,
                  lineHeight: 1.5,
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ whiteSpace: "pre-wrap" }}>{msg.content}</div>

                {!isUser && msg.toolCalls.length > 0 && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {msg.toolCalls.map((tc, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: 10,
                          padding: "2px 6px",
                          borderRadius: 6,
                          background: "#E0E7FF",
                          color: "#3730A3",
                          fontWeight: 600,
                        }}
                      >
                        {tc.toolName}
                      </span>
                    ))}
                  </div>
                )}

                {!isUser && msg.citations.length > 0 && (
                  <div style={{ display: "grid", gap: 3 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                      {copy.citationsTitle}
                    </div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      {msg.citations.map((cit) => (
                        <span
                          key={cit.chunkId}
                          style={{
                            fontSize: 10,
                            padding: "2px 7px",
                            borderRadius: 999,
                            background: "#FFFFFF",
                            border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                            color: SIMEX_COLORS_LIGHT.brandPrimaryDark,
                            fontWeight: 600,
                          }}
                        >
                          {cit.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {busy && (streamingText || streamingTools.length > 0) && (
            <div
              style={{
                justifySelf: "start",
                maxWidth: "92%",
                padding: "10px 12px",
                borderRadius: 12,
                background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                fontSize: 13,
                lineHeight: 1.5,
                display: "grid",
                gap: 6,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: SIMEX_COLORS_LIGHT.brandAccent }}>
                {copy.streamingLabel}
              </div>
              {streamingTools.length > 0 && (
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {streamingTools.map((tc, i) => (
                    <span
                      key={i}
                      style={{
                        fontSize: 10,
                        padding: "2px 6px",
                        borderRadius: 6,
                        background: "#EDE9FE",
                        color: "#5B21B6",
                        fontWeight: 600,
                      }}
                    >
                      {tc.toolName}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ whiteSpace: "pre-wrap" }}>{streamingText}</div>
              {streamingCitations.length > 0 && (
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {streamingCitations.map((cit) => (
                    <span
                      key={cit.chunkId}
                      style={{
                        fontSize: 10,
                        padding: "2px 6px",
                        borderRadius: 999,
                        background: "#FFFFFF",
                        border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                      }}
                    >
                      {cit.title}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI-Generated Practice Cards */}
        {practiceQuestions.length > 0 && (
          <div
            style={{
              padding: 12,
              borderRadius: 12,
              background: "#F5F3FF",
              border: "1px solid #DDD6FE",
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: "#6D28D9" }}>{copy.practiceBadge}</div>
            {practiceQuestions.map((q) => (
              <div key={q.id} style={{ display: "grid", gap: 5, fontSize: 12 }}>
                <strong>{q.question}</strong>
                {q.options.map((opt, idx) => {
                  const chosen = practiceAnswers[q.id] === idx;
                  const correct = idx === q.correctIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPracticeAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      style={{
                        textAlign: "left",
                        padding: "6px 9px",
                        borderRadius: 8,
                        border: `1px solid ${
                          chosen
                            ? correct
                              ? SIMEX_COLORS_LIGHT.semanticSuccess
                              : SIMEX_COLORS_LIGHT.semanticError
                            : "#DDD6FE"
                        }`,
                        background: chosen ? (correct ? "#ECFDF5" : "#FEF2F2") : "#FFFFFF",
                        cursor: "pointer",
                        fontSize: 12,
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
                {practiceAnswers[q.id] !== undefined && (
                  <div style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>{q.explanation}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {errorMsg && (
          <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.semanticError, fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        {/* Composer + Voice & Image Doubt Controls */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk();
          }}
          style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={copy.askPlaceholder}
            style={{
              flex: "1 1 180px",
              padding: "9px 12px",
              borderRadius: 10,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              fontSize: 13,
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleVoiceCapture}
            style={{
              padding: "9px 11px",
              borderRadius: 10,
              border: `1px solid ${listening ? "#DC2626" : SIMEX_COLORS_LIGHT.borderSubtle}`,
              background: listening ? "#FEF2F2" : "#FFFFFF",
              color: listening ? "#DC2626" : SIMEX_COLORS_LIGHT.textPrimary,
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            {listening ? copy6.voiceListening : copy6.voiceButton}
          </button>
          <label
            style={{
              padding: "9px 11px",
              borderRadius: 10,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              background: "#FFFFFF",
              color: SIMEX_COLORS_LIGHT.textPrimary,
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            {copy6.imageUploadButton}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                void handleImageSelected(file);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="submit"
            disabled={busy || !draft.trim()}
            style={{
              padding: "9px 14px",
              borderRadius: 10,
              border: "none",
              background: SIMEX_COLORS_LIGHT.brandPrimary,
              color: "#FFFFFF",
              fontWeight: 700,
              fontSize: 13,
              cursor: busy ? "wait" : "pointer",
            }}
          >
            {copy.sendButton}
          </button>
        </form>

        <div style={{ fontSize: 10, color: SIMEX_COLORS_LIGHT.textSecondary }}>
          {copy.groundedDisclaimer} · {copy6.imagePrivacyHint}
        </div>
      </section>
    </div>
  );
}
