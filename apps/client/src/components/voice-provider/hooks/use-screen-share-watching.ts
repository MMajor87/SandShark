import {
  addWatchedScreenShare,
  isScreenShareWatched,
  removeWatchedScreenShare
} from '@/features/server/voice/actions';
import { voiceLogger } from '@/helpers/browser-logger';
import { getTRPCClient } from '@/lib/trpc';
import { getTrpcError, StreamKind } from '@sandshark/shared';
import type { RtpCapabilities } from 'mediasoup-client/types';
import { useCallback, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const SCREEN_SHARE_KINDS = [
  StreamKind.SCREEN,
  StreamKind.SCREEN_AUDIO
] as const;

type TUseScreenShareWatchingParams = {
  consume: (
    remoteId: number,
    kind: StreamKind,
    rtpCapabilities: RtpCapabilities
  ) => Promise<void>;
  closeConsumer: (remoteId: number, kind: StreamKind) => void;
  rtpCapabilitiesRef: RefObject<RtpCapabilities | null | undefined>;
};

// screen shares are opt in: nothing is received until the viewer asks to watch, and
// stopping releases the stream on the server too, so an unwatched share costs no bandwidth
const useScreenShareWatching = ({
  consume,
  closeConsumer,
  rtpCapabilitiesRef
}: TUseScreenShareWatchingParams) => {
  const { t } = useTranslation('common');

  const releaseScreenShare = useCallback(
    async (userId: number) => {
      SCREEN_SHARE_KINDS.forEach((kind) => closeConsumer(userId, kind));

      try {
        const trpc = getTRPCClient();

        await Promise.all(
          SCREEN_SHARE_KINDS.map((kind) =>
            trpc.voice.closeConsumer.mutate({ remoteId: userId, kind })
          )
        );
      } catch (error) {
        // the local consumer is already gone, the server one goes with the transport
        voiceLogger.warn('watch: releasing screen share failed', {
          userId,
          error
        });
      }
    },
    [closeConsumer]
  );

  const watchScreenShare = useCallback(
    async (userId: number) => {
      const rtpCapabilities = rtpCapabilitiesRef.current;

      if (!rtpCapabilities) return;

      addWatchedScreenShare(userId);

      try {
        const trpc = getTRPCClient();
        const { remoteScreenIds, remoteScreenAudioIds } =
          await trpc.voice.getProducers.query();

        await Promise.all([
          remoteScreenIds.includes(userId) &&
            consume(userId, StreamKind.SCREEN, rtpCapabilities),
          remoteScreenAudioIds.includes(userId) &&
            consume(userId, StreamKind.SCREEN_AUDIO, rtpCapabilities)
        ]);
      } catch (error) {
        removeWatchedScreenShare(userId);
        toast.error(getTrpcError(error, t('failedWatchStream')));
        return;
      }

      // stop watching was pressed while the consume was still in flight
      if (!isScreenShareWatched(userId)) {
        await releaseScreenShare(userId);
      }
    },
    [consume, releaseScreenShare, rtpCapabilitiesRef, t]
  );

  const stopWatchingScreenShare = useCallback(
    async (userId: number) => {
      removeWatchedScreenShare(userId);
      await releaseScreenShare(userId);
    },
    [releaseScreenShare]
  );

  return { watchScreenShare, stopWatchingScreenShare };
};

export { useScreenShareWatching };
