import { t } from '../i18n/language.ts';
import { Title } from '../components/basics.tsx';

export const NotFound = () => (
  <div class="page">
    <Title tab={t.notFound.tab}>{t.notFound.title}</Title>
    <p class="lead">{t.notFound.text}</p>
    <a class="button" href="#/">
      {t.notFound.back}
    </a>
  </div>
);
