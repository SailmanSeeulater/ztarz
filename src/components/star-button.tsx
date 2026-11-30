"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { haptic } from "@/lib/haptics";
import { useTRPC } from "@/trpc/client";

/** Star a card to find it again and drill your starred set. Hidden when signed out. */
export function StarButton({ cardId, className = "" }: { cardId: string; className?: string }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const listKey = trpc.bookmark.list.queryKey();
  const { data, isError } = useQuery(trpc.bookmark.list.queryOptions(undefined, { retry: false, staleTime: 60_000 }));
  const set = useMutation(
    trpc.bookmark.set.mutationOptions({
      // Flip it at once; put it back if saving fails.
      onMutate: async ({ starred }) => {
        await qc.cancelQueries({ queryKey: listKey });
        const before = qc.getQueryData<string[]>(listKey);
        qc.setQueryData<string[]>(listKey, (ids = []) => (starred ? [cardId, ...ids] : ids.filter((x) => x !== cardId)));
        return { before };
      },
      onError: (_e, _v, ctx) => qc.setQueryData(listKey, ctx?.before),
    }),
  );
  if (isError || !data) return null;
  const on = data.includes(cardId);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Unstar this card" : "Star this card"}
      title={on ? "Starred: in your starred drill" : "Star to drill it later"}
      onClick={(e) => {
        e.stopPropagation();
        haptic("tap");
        set.mutate({ cardId, starred: !on });
      }}
      className={`grid size-8 place-items-center rounded-full transition-[background-color,scale] hover:bg-[var(--well)] active:scale-90 ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden className={`size-5 ${on ? "star-on text-[#ffd23f]" : ""}`} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
      </svg>
    </button>
  );
}
