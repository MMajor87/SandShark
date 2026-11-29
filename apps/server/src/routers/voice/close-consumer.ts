import { Permission, StreamKind } from '@sandshark/shared';
import z from 'zod';
import { config } from '../../config';
import { logger } from '../../logger';
import { VoiceRuntime } from '../../runtimes/voice';
import { invariant } from '../../utils/invariant';
import { protectedProcedure, rateLimitedProcedure } from '../../utils/trpc';

// a viewer stops watching a stream they opted in to. Like closeProducer, it races leaving
// voice and the stream ending, so arriving late is a no-op instead of an error
const closeConsumerRoute = rateLimitedProcedure(protectedProcedure, {
  maxRequests: config.rateLimiters.voiceStream.maxRequests,
  windowMs: config.rateLimiters.voiceStream.windowMs,
  logLabel: 'closeConsumer'
})
  .input(
    z.object({
      kind: z.enum(StreamKind),
      remoteId: z.number()
    })
  )
  .mutation(async ({ ctx, input }) => {
    await ctx.needsPermission(Permission.JOIN_VOICE_CHANNELS);

    if (!ctx.currentVoiceChannelId) {
      logger.debug(
        'Ignoring closeConsumer for %s/%s: user already left voice',
        ctx.user.name,
        input.kind
      );
      return;
    }

    const runtime = VoiceRuntime.findById(ctx.currentVoiceChannelId);

    invariant(runtime, {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Voice runtime not found for this channel'
    });

    runtime.removeConsumer(ctx.user.id, input.remoteId, input.kind);
  });

export { closeConsumerRoute };
