import { describe, expect, test } from 'bun:test';
import { serverSliceActions, serverSliceReducer } from '../../slice';
import { PinnedCardType, type TPinnedCard } from '../../types';

const initialState = () => serverSliceReducer(undefined, { type: 'init' });

const screenCard = (userId: number): TPinnedCard => ({
  id: `screen-${userId}`,
  type: PinnedCardType.SCREEN_SHARE,
  userId
});

const userCard = (userId: number): TPinnedCard => ({
  id: `user-${userId}`,
  type: PinnedCardType.USER,
  userId
});

const watching = (...userIds: number[]) =>
  userIds.reduce(
    (state, userId) =>
      serverSliceReducer(
        state,
        serverSliceActions.addWatchedScreenShare(userId)
      ),
    initialState()
  );

describe('watched screen share reducers', () => {
  test('should watch a share once and stop watching it', () => {
    let state = watching(2, 2, 3);

    expect(state.watchedScreenShareUserIds).toEqual([2, 3]);

    state = serverSliceReducer(
      state,
      serverSliceActions.removeWatchedScreenShare(2)
    );

    expect(state.watchedScreenShareUserIds).toEqual([3]);
  });

  // otherwise the next share from the same user would be received without asking
  test('should end the opt in and drop the screen pin when the share ends', () => {
    let state = watching(2, 3);

    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(screenCard(2))
    );
    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(userCard(2))
    );

    state = serverSliceReducer(
      state,
      serverSliceActions.updateVoiceUserState({
        channelId: 1,
        userId: 2,
        newState: { sharingScreen: false }
      })
    );

    expect(state.watchedScreenShareUserIds).toEqual([3]);
    expect(state.pinnedCards).toEqual([userCard(2)]);
  });

  test('should keep the opt in for a state change that is not the share ending', () => {
    const state = serverSliceReducer(
      watching(2),
      serverSliceActions.updateVoiceUserState({
        channelId: 1,
        userId: 2,
        newState: { micMuted: true }
      })
    );

    expect(state.watchedScreenShareUserIds).toEqual([2]);
  });

  test('should end the opt in when the sharer leaves voice', () => {
    const state = serverSliceReducer(
      watching(2, 3),
      serverSliceActions.removeUserFromVoiceChannel({ channelId: 1, userId: 2 })
    );

    expect(state.watchedScreenShareUserIds).toEqual([3]);
  });

  test('should clear every opt in', () => {
    const state = serverSliceReducer(
      watching(2, 3),
      serverSliceActions.clearWatchedScreenShares()
    );

    expect(state.watchedScreenShareUserIds).toEqual([]);
  });
});

describe('pinned card reducers', () => {
  test('should pin several cards, each once, in the order they were pinned', () => {
    let state = initialState();

    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(screenCard(2))
    );
    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(screenCard(3))
    );
    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(screenCard(2))
    );

    expect(state.pinnedCards).toEqual([screenCard(2), screenCard(3)]);
  });

  test('should unpin one card and clear them all', () => {
    let state = initialState();

    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(screenCard(2))
    );
    state = serverSliceReducer(
      state,
      serverSliceActions.addPinnedCard(userCard(3))
    );
    state = serverSliceReducer(
      state,
      serverSliceActions.removePinnedCard('screen-2')
    );

    expect(state.pinnedCards).toEqual([userCard(3)]);

    state = serverSliceReducer(state, serverSliceActions.clearPinnedCards());

    expect(state.pinnedCards).toEqual([]);
  });
});
