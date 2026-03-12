import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";

export function useGetEntries() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["entries"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getEntries();
      return [...entries].sort(
        (a, b) => Number(a.timestamp) - Number(b.timestamp),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      speaker,
      originalText,
      translatedText,
      sourceLang,
      targetLang,
    }: {
      speaker: string;
      originalText: string;
      translatedText: string;
      sourceLang: string;
      targetLang: string;
    }) => {
      if (!actor) return;
      await actor.addEntry(
        speaker,
        originalText,
        translatedText,
        sourceLang,
        targetLang,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
    },
  });
}

export function useClearEntries() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) return;
      await actor.clearEntries();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entries"] });
    },
  });
}
