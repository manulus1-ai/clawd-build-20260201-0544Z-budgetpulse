import { Injectable } from '@angular/core';
import { ChallengeConfig } from './models';

@Injectable({ providedIn: 'root' })
export class ShareService {
  encodeChallenge(cfg: ChallengeConfig): string {
    const json = JSON.stringify(cfg);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return b64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  }

  decodeChallenge(token: string): ChallengeConfig | null {
    try {
      const padded = token + '='.repeat((4 - (token.length % 4)) % 4);
      const b64 = padded.replaceAll('-', '+').replaceAll('_', '/');
      const json = decodeURIComponent(escape(atob(b64)));
      const cfg = JSON.parse(json) as ChallengeConfig;
      if (!cfg || cfg.version !== 1) return null;
      return cfg;
    } catch {
      return null;
    }
  }
}
