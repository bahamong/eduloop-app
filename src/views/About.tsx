import { course } from '../state/course.ts';
import { language, t } from '../i18n/language.ts';
import { hasCloud } from '../cloud/config.ts';
import { expo, mode, platform } from '../platform/mode.ts';
import { Title } from '../components/basics.tsx';

const SITE = 'https://bahamong.github.io/eduloop-app';
const REPOSITORY = 'https://github.com/bahamong/eduloop-app';
const linkTo = (url: string) => (text: string) => (
  <a href={url} target="_blank" rel="noreferrer">
    {text}
  </a>
);

export const About = () => (
  <div class="page reading">
    <Title tab={t.about.tab}>{t.about.title}</Title>
    <p class="lead">{t.about.intro}</p>
    <h2>{t.about.data}</h2>
    {mode === 'lms' ? (
      <p>{t.about.lms}</p>
    ) : (
      <>
        <p>{t.about.local(hasCloud, mode === 'web')}</p>
        {hasCloud && <p>{t.about.account}</p>}
      </>
    )}
    <p>{t.about.others(hasCloud)}</p>
    <ul>
      {mode === 'web' && <li>{t.about.github}</li>}
      {expo && <li>{t.about.expo}</li>}
      {platform === 'ios' && <li>{t.about.icloud}</li>}
      {platform === 'android' && <li>{t.about.shared}</li>}
      <li>{t.about.voice(mode !== 'native')}</li>
    </ul>
    <h2>{t.about.content}</h2>
    <p>{t.about.contentText}</p>
    <p>{t.about.figures}</p>
    <p>{t.about.counted(course.reduce((s, m) => s + m.lessons.reduce((n, l) => n + l.questions.length, 0), 0))}</p>
    <h2>{t.about.limits}</h2>
    <p>{t.about.limitsText}</p>
    {mode !== 'lms' && (
      <>
        <h2>{t.about.teachers}</h2>
        <p>
          {t.about.teachersText((text) => (
            <a href={`${SITE}/eduloop-scorm-1.2${language === 'es' ? '' : '-en'}.zip`}>{text}</a>
          ))}
        </p>
      </>
    )}
    <h2>{t.about.who}</h2>
    <p>{t.about.whoText}</p>
    <p>{t.about.code(linkTo(REPOSITORY), linkTo(`${REPOSITORY}/issues`))}</p>
    <p class="note">{t.about.fonts(__APP_VERSION__)}</p>
  </div>
);
