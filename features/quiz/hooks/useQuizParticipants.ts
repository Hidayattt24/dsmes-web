"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import { quizService } from "../services/quizService";
import type { Quiz, QuizParticipant, QuestionnairePair, QuestionnaireComparisonRow } from "../types/quiz";

interface UseQuizParticipantsReturn {
  readonly quiz: Quiz | null;
  readonly participants: readonly QuizParticipant[];
  readonly pair: QuestionnairePair | null;
  readonly comparison: readonly QuestionnaireComparisonRow[] | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly searchQuery: string;
  readonly setSearchQuery: (q: string) => void;
  readonly refetch: () => Promise<void>;
}

export function useQuizParticipants(quizId: string): UseQuizParticipantsReturn {
  const pathname = usePathname();
  const rolePrefix: 'admin' | 'staff' = pathname.startsWith("/admin") ? "admin" : "staff";

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [participants, setParticipants] = useState<readonly QuizParticipant[]>([]);
  const [pair, setPair] = useState<QuestionnairePair | null>(null);
  const [comparison, setComparison] = useState<readonly QuestionnaireComparisonRow[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [quizDetail, pList, pairDetail, comparisonRows] = await Promise.all([
        quizService.getQuizById(quizId, rolePrefix),
        quizService.getParticipantsByQuizId(quizId, rolePrefix),
        quizService.getQuizPair(quizId, rolePrefix),
        quizService.getQuizComparison(quizId, rolePrefix),
      ]);
      if (quizDetail) {
        setQuiz(quizDetail);
        setParticipants(pList);
        setPair(pairDetail);

        const preId = pairDetail?.preTest?.id ?? (quizDetail.type === "PRE_TEST" ? quizDetail.id : quizDetail.sourcePreTestId);
        const postId = pairDetail?.postTest?.id ?? (quizDetail.type === "POST_TEST" ? quizDetail.id : quizDetail.pairedQuestionnaireId);

        let preParticipants: QuizParticipant[] = quizDetail.type === "PRE_TEST" ? pList : [];
        let postParticipants: QuizParticipant[] = quizDetail.type === "POST_TEST" ? pList : [];

        if (preId && quizDetail.type !== "PRE_TEST") {
          preParticipants = await quizService.getParticipantsByQuizId(preId, rolePrefix).catch(() => []);
        }
        if (postId && quizDetail.type !== "POST_TEST") {
          postParticipants = await quizService.getParticipantsByQuizId(postId, rolePrefix).catch(() => []);
        }

        const firstPreByPatient = new Map<string, QuizParticipant>();
        for (const p of preParticipants) {
          firstPreByPatient.set(p.patientId, p);
        }
        const latestPostByPatient = new Map<string, QuizParticipant>();
        for (const p of postParticipants) {
          if (!latestPostByPatient.has(p.patientId)) {
            latestPostByPatient.set(p.patientId, p);
          }
        }

        if (comparisonRows && comparisonRows.length > 0) {
          const enrichedComparison = comparisonRows.map((row) => {
            const preFallback = firstPreByPatient.get(row.patientId);
            const postFallback = latestPostByPatient.get(row.patientId);
            const preDsmqr = row.preDsmqr ?? preFallback?.scoreDsmqr ?? null;
            const preDsmes = row.preDsmes ?? preFallback?.scoreDsmes ?? row.preTestScore ?? preFallback?.score ?? null;
            const postDsmqr = row.postDsmqr ?? postFallback?.scoreDsmqr ?? null;
            const postDsmes = row.postDsmes ?? postFallback?.scoreDsmes ?? row.postTestScore ?? postFallback?.score ?? null;
            const dsmqrChange = row.dsmqrChange ?? (preDsmqr != null && postDsmqr != null ? postDsmqr - preDsmqr : null);
            const dsmesChange = row.dsmesChange ?? (preDsmes != null && postDsmes != null ? postDsmes - preDsmes : null);
            return {
              ...row,
              preDsmqr,
              preDsmes,
              postDsmqr,
              postDsmes,
              dsmqrChange,
              dsmesChange,
            };
          });
          setComparison(enrichedComparison);
        } else {
          setComparison(comparisonRows);
        }
      } else {
        setError("Kuesioner tidak ditemukan.");
      }
    } catch {
      setError("Gagal memuat data partisipan kuesioner.");
    } finally {
      setIsLoading(false);
    }
  }, [quizId, rolePrefix]);

  useEffect(() => {
    if (quizId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
    }
  }, [quizId, fetchData]);

  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      const query = searchQuery.toLowerCase();
      return (
        p.patientName.toLowerCase().includes(query) ||
        p.patientId.toLowerCase().includes(query) ||
        p.puskesmas.toLowerCase().includes(query)
      );
    });
  }, [participants, searchQuery]);

  return {
    quiz,
    participants: filteredParticipants,
    pair,
    comparison,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    refetch: fetchData,
  };
}
