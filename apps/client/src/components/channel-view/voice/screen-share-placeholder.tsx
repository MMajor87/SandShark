import { useUserById } from '@/features/server/users/hooks';
import { useVoice } from '@/features/server/voice/hooks';
import { cn } from '@/lib/utils';
import { Button, Spinner } from '@sandshark/ui';
import { Eye, Monitor } from 'lucide-react';
import { memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { CardTheme } from './card-theme';
import { cardDensity } from './helpers';

type TScreenSharePlaceholderProps = {
  userId: number;
  isCompact: boolean;
  isConnecting: boolean;
};

const ScreenSharePlaceholder = memo(
  ({ userId, isCompact, isConnecting }: TScreenSharePlaceholderProps) => {
    const { t } = useTranslation('common');
    const user = useUserById(userId);
    const { watchScreenShare } = useVoice();
    const density = cardDensity(isCompact);
    const spinnerSize = isCompact ? 'xxs' : 'xs';

    const handleWatch = useCallback(() => {
      watchScreenShare(userId).catch(console.error);
    }, [watchScreenShare, userId]);

    return (
      <div
        className={cn(
          'relative size-full overflow-hidden rounded border border-border bg-card',
          'flex flex-col items-center justify-center text-center',
          isCompact ? 'gap-1' : 'gap-3',
          density.inset
        )}
      >
        <CardTheme profileColor={user?.profileColor} />

        <div
          className={cn(
            'relative flex items-center gap-1.5 min-w-0 max-w-full',
            density.label
          )}
        >
          <Monitor className="size-4 shrink-0" />
          <p className="truncate">
            {t('userIsSharingScreen', { name: user?.name ?? '' })}
          </p>
        </div>

        {isConnecting ? (
          <Spinner size={spinnerSize} className="relative" />
        ) : (
          <Button
            size="sm"
            className="relative"
            onClick={handleWatch}
            title={t('watchStream')}
          >
            <Eye />
            {!isCompact && t('watchStream')}
          </Button>
        )}
      </div>
    );
  }
);

ScreenSharePlaceholder.displayName = 'ScreenSharePlaceholder';

export { ScreenSharePlaceholder };
