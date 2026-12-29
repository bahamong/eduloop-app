import { useStore } from '../state/store.ts';
import { t } from '../i18n/language.ts';
import { hasCloud } from '../cloud/config.ts';
import { mode } from '../platform/mode.ts';
import { isInstalled, isIphone } from '../platform/install.ts';
import { Title } from '../components/basics.tsx';
import { NotFound } from './NotFound.tsx';

/** Steps to have it on any iPhone. The direct link can be shared: #/iphone */
export function Iphone() {
  const s = useStore();
  if (mode !== 'web') return <NotFound />;
  const hasProgress = s.points > 0 || Object.keys(s.lessons).length > 0;
  return (
    <div class="page">
      <Title tab={t.iphone.tab}>{t.iphone.title}</Title>
      {isInstalled() ? (
        <p class="lead">
          {t.iphone.installed} {hasCloud && !s.link && <a href="#/account">{t.iphone.signIn}</a>}
        </p>
      ) : (
        <>
          <p class="lead">{t.iphone.intro}</p>
          <ol class="install">
            {!isIphone() && <li>{t.iphone.visit}</li>}
            <li>{t.iphone.share}</li>
            <li>{t.iphone.add}</li>
            <li>{t.iphone.open(hasCloud)}</li>
          </ol>
          <h2>{t.iphone.progress}</h2>
          <p>
            {t.iphone.apart} {!hasCloud ? t.iphone.withFile : s.link ? t.iphone.withAccount : t.iphone.withoutAccount}
          </p>
          {hasCloud && !s.link && (
            <a class="button" href="#/account">
              {hasProgress ? t.iphone.createToTake : t.iphone.create}
            </a>
          )}
          <p class="note">{t.iphone.note}</p>
        </>
      )}
    </div>
  );
}
