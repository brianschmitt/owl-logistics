import { useEffect } from 'react';
import { PreflightTest } from '@twilio/voice-react-native-sdk';
import { useVoiceStore } from '../stores/voiceStore';
import { useAuthStore } from '../stores/authStore';
import { voiceBackendService } from '../services/voiceBackendService';
import { voice } from '../services/voiceService';

export function usePreflight() {
  const user = useAuthStore((s) => s.user);
  const networkQuality = useVoiceStore((s) => s.networkQuality);
  const setNetworkQuality = useVoiceStore((s) => s.setNetworkQuality);

  useEffect(() => {
    if (!user || networkQuality !== 'unknown') return;

    let cancelled = false;

    async function run() {
      setNetworkQuality('checking');
      try {
        const { token } = await voiceBackendService.getVoiceToken(user!.id);
        const preflight = await voice.runPreflight(token);

        const timeout = setTimeout(() => {
          preflight.stop();
          if (!cancelled) setNetworkQuality('poor');
        }, 5000);

        preflight.on(PreflightTest.Event.Completed, (report) => {
          clearTimeout(timeout);
          if (cancelled) return;
          if (
            report.callQuality === PreflightTest.CallQuality.Excellent ||
            report.callQuality === PreflightTest.CallQuality.Great ||
            report.callQuality === PreflightTest.CallQuality.Good
          ) {
            setNetworkQuality('good');
          } else {
            setNetworkQuality('poor');
          }
        });

        preflight.on(PreflightTest.Event.Failed, () => {
          clearTimeout(timeout);
          if (!cancelled) setNetworkQuality('poor');
        });
      } catch {
        if (!cancelled) setNetworkQuality('poor');
      }
    }

    run();
    return () => { cancelled = true; };
  }, [user, networkQuality, setNetworkQuality]);

  return networkQuality;
}
