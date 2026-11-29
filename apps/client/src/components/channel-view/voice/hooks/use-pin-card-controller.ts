import { PinnedCardType, type TPinnedCard } from '@/features/server/types';
import { pinCard, unpinCard } from '@/features/server/voice/actions';
import { usePinnedCards } from '@/features/server/voice/hooks';
import { useCallback, useMemo } from 'react';

const usePinCardController = () => {
  const pinnedCards = usePinnedCards();

  const pinnedCardIds = useMemo(
    () => pinnedCards.map((card) => card.id),
    [pinnedCards]
  );

  const isPinned = useCallback(
    (cardId: string) => pinnedCardIds.includes(cardId),
    [pinnedCardIds]
  );

  return {
    pinnedCards,
    pinnedCardIds,
    pinCard,
    unpinCard,
    isPinned
  };
};

// re-exported so the cards keep importing the pin types from the controller
export { PinnedCardType, usePinCardController };
export type { TPinnedCard };
