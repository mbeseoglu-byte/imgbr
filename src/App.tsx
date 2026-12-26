import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Language, SITE_CONTENT, SUPPORTED_LANGUAGES } from './data/content';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { AboutAndProcess } from './components/AboutAndProcess';
import { ServicesExplorer } from './components/ServicesExplorer';
import { ConsultationSection } from './components/ConsultationSection';
import { HomeOfficeFeed } from './components/HomeOfficeFeed';
import { Footer } from './components/Footer';
import { ConsultationModal } from './components/ConsultationModal';
import { LegalDocType, LegalModal } from './components/LegalModal';

export type ThemeMode = 'light' | 'dark';

const SITE_ORIGIN = 'https://imgbr.co.uk';
const OG_LOCALE_MAP: Record<Language, string> = {
  en: 'en_GB',
  tr: 'tr_TR',
  it: 'it_IT',
  fr: 'fr_FR',
  ru: 'ru_RU',
};
const SECTION_ROUTE_MAP: Record<string, string> = {
  about: 'about',
  contact: 'contacts',
  contacts: 'contacts',
  services: 'services',
  process: 'process',
};
const LEGAL_ROUTE_MAP: Record<string, Exclude<LegalDocType, null>> = {
  privacy: 'privacy',
  terms: 'terms',
};

interface ParsedRoute {
  language: Language;
  hasLangInPath: boolean;
  section: string | null;
  legal: LegalDocType;
  subPath: string | null;
  shouldNormalize: boolean;
}

function isSupportedLanguage(value: string | null): value is Language {
  return Boolean(value && SUPPORTED_LANGUAGES.some((item) => item.code === value));
}

function parseRoute(pathname: string, search: string): ParsedRoute {
  const params = new URLSearchParams(search);
  const rawQueryLang = params.get('lang')?.toLowerCase() ?? null;
  const queryLang = rawQueryLang === 'rus' ? 'ru' : isSupportedLanguage(rawQueryLang) ? rawQueryLang : null;

  const segments = pathname
    .split('/')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  let language: Language = queryLang ?? 'en';
  let hasLangInPath = false;
  let shouldNormalize = Boolean(rawQueryLang);
  let rest = segments;

  if (segments.length > 0) {
    const first = segments[0];
    if (first === 'rus') {
      language = 'ru';
      hasLangInPath = true;
      shouldNormalize = true;
      rest = segments.slice(1);
    } else if (isSupportedLanguage(first)) {
      language = first;
      hasLangInPath = true;
      rest = segments.slice(1);
    }
  }

  let section: string | null = null;
  let legal: LegalDocType = null;
  let subPath: string | null = null;

  if (rest.length > 0) {
    const seg = rest[0];
    if (seg in SECTION_ROUTE_MAP) {
      section = SECTION_ROUTE_MAP[seg];
      subPath = seg === 'contacts' ? 'contact' : seg;
      if (seg === 'contacts' || rest.length > 1) shouldNormalize = true;
    } else if (seg in LEGAL_ROUTE_MAP) {
      legal = LEGAL_ROUTE_MAP[seg];
      subPath = seg;
      if (rest.length > 1) shouldNormalize = true;
    } else {
      // Unknown SPA path falls back cleanly to the active language root
      shouldNormalize = true;
    }
  }

  if (rawQueryLang && !hasLangInPath && language !== 'en') {
    hasLangInPath = true;
  }

  return { language, hasLangInPath, section, legal, subPath, shouldNormalize };
}

function buildCanonicalPath(language: Language, hasLangInPath: boolean, subPath: string | null): string {
  const parts: string[] = [];
  if (hasLangInPath || language !== 'en') {
    parts.push(language);
  }
  if (subPath) {
    parts.push(subPath);
  }
  return parts.length > 0 ? `/${parts.join('/')}` : '/';
}

function setMetaTag(attr: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonicalLink(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function getInitialTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function App() {
  const initialRoute =
    typeof window !== 'undefined'
      ? parseRoute(window.location.pathname, window.location.search)
      : { language: 'en' as Language, hasLangInPath: false, section: null, legal: null, subPath: null, shouldNormalize: false };

  const [language, setLanguage] = useState<Language>(initialRoute.language);
  const [hasLangInPath, setHasLangInPath] = useState<boolean>(initialRoute.hasLangInPath);
  const [routeSubPath, setRouteSubPath] = useState<string | null>(initialRoute.subPath);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeSection, setActiveSection] = useState(initialRoute.section ?? 'services');
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [modalEmail, setModalEmail] = useState('');
  const [modalService, setModalService] = useState('');
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(initialRoute.legal);

  const content = SITE_CONTENT[language];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('imgbr-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    if (initialRoute.shouldNormalize) {
      const normalized = buildCanonicalPath(initialRoute.language, initialRoute.hasLangInPath, initialRoute.subPath);
      window.history.replaceState({}, '', `${normalized}${window.location.hash}`);
    }
    if (initialRoute.section) {
      const targetId = initialRoute.section;
      window.requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname, window.location.search);
      setLanguage(parsed.language);
      setHasLangInPath(parsed.hasLangInPath);
      setRouteSubPath(parsed.subPath);
      setLegalDoc(parsed.legal);
      if (parsed.section) {
        setActiveSection(parsed.section);
        window.requestAnimationFrame(() => {
          document.getElementById(parsed.section!)?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const canonicalPath = buildCanonicalPath(language, hasLangInPath, routeSubPath);
    const canonicalUrl = `${SITE_ORIGIN}${canonicalPath}`;

    document.documentElement.lang = language;
    document.title = content.meta.title;
    setMetaTag('name', 'description', content.meta.description);
    setCanonicalLink(canonicalUrl);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:title', content.meta.title);
    setMetaTag('property', 'og:description', content.meta.description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:locale', OG_LOCALE_MAP[language]);
    setMetaTag('name', 'twitter:title', content.meta.title);
    setMetaTag('name', 'twitter:description', content.meta.description);
  }, [language, hasLangInPath, routeSubPath, content.meta.title, content.meta.description]);

  const handleChangeLanguage = (nextLang: Language) => {
    const nextHasLangInPath = true;
    const nextPath = buildCanonicalPath(nextLang, nextHasLangInPath, routeSubPath);
    setLanguage(nextLang);
    setHasLangInPath(nextHasLangInPath);
    window.history.replaceState({}, '', `${nextPath}${window.location.hash}`);
  };

  const handleOpenLegal = (doc: LegalDocType) => {
    setLegalDoc(doc);
    if (doc) {
      setRouteSubPath(doc);
      const nextPath = buildCanonicalPath(language, hasLangInPath, doc);
      window.history.pushState({}, '', nextPath);
    }
  };

  const handleCloseLegal = () => {
    setLegalDoc(null);
    if (routeSubPath === 'privacy' || routeSubPath === 'terms') {
      setRouteSubPath(null);
      const nextPath = buildCanonicalPath(language, hasLangInPath, null);
      window.history.replaceState({}, '', nextPath);
    }
  };

  useEffect(() => {
    const sectionIds = ['services', 'process', 'about', 'contacts'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) {
          visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.3, 0.6] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const openConsultationModal = (prefilledEmail = '', selectedService = '') => {
    setModalEmail(prefilledEmail);
    setModalService(selectedService);
    setConsultationOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white dark:bg-[#060B17] text-[#0A1329] dark:text-slate-100">
        <Header
          language={language}
          theme={theme}
          content={content}
          activeSection={activeSection}
          onChangeLanguage={handleChangeLanguage}
          onToggleTheme={toggleTheme}
          onOpenConsultation={() => openConsultationModal('', '')}
        />

        <main className="flex-1">
          <Hero
            content={content}
            onStartConsultation={(email) => openConsultationModal(email, '')}
            onSelectMarqueeRoute={(routeTitle) => openConsultationModal('', routeTitle)}
          />
          <ServicesExplorer
            content={content}
            onSelectService={(serviceTitle) => openConsultationModal('', serviceTitle)}
          />
          <AboutAndProcess content={content} />
          <ConsultationSection language={language} content={content} />
          <HomeOfficeFeed language={language} content={content} />
        </main>

        <Footer
          language={language}
          theme={theme}
          content={content}
          onChangeLanguage={handleChangeLanguage}
          onToggleTheme={toggleTheme}
          onOpenLegal={handleOpenLegal}
        />

        <ConsultationModal
          open={consultationOpen}
          language={language}
          content={content}
          initialEmail={modalEmail}
          initialService={modalService}
          onClose={() => setConsultationOpen(false)}
        />

        <LegalModal docType={legalDoc} content={content} onClose={handleCloseLegal} />
      </div>
    </MotionConfig>
  );
}

export default App;
