import { LayoutGroup, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';

import { AboutSection } from '@/components/about-section';
import { BadgeToast } from '@/components/badge-toast';
import { Catalog } from '@/components/catalog';
import { CompareDialog, CompareTray } from '@/components/compare';
import { FigureSheet } from '@/components/figure-sheet';
import { Hero } from '@/components/hero';
import { Market } from '@/components/market';
import { PriceQuiz } from '@/components/price-quiz';
import { ScanSection } from '@/components/scan-section';
import { ShelfDrawer } from '@/components/shelf-drawer';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { scrollToSection, useSmoothScroll } from '@/hooks/use-smooth-scroll';
import { getFigure } from '@/lib/figures';
import { rememberViewed } from '@/lib/shelf';

/** The open figure lives in the address (?figure=mr-gold), so a figure can be shared and Back closes it. */
function figureFromUrl(): string | null {
  const id = new URLSearchParams(window.location.search).get('figure');
  return id && getFigure(id) ? id : null;
}

export default function App() {
  const [openId, setOpenId] = useState<string | null>(figureFromUrl);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const lenis = useSmoothScroll(openId !== null || shelfOpen || compareOpen);

  // A link to a section (like …/#scan in a code email) jumps there once the page has drawn.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const t = window.setTimeout(() => {
      if (lenis) scrollToSection(lenis, el, true);
      else el.scrollIntoView();
    }, 60);
    return () => window.clearTimeout(t);
    // Only on the first load (and once smooth scrolling is ready).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lenis]);

  useEffect(() => {
    const onPop = () => setOpenId(figureFromUrl());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (openId) rememberViewed(openId);
  }, [openId]);

  const open = useCallback((id: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('figure', id);
    url.hash = '';
    // Opening one figure from another replaces it, so Back always returns to the page.
    if (figureFromUrl()) window.history.replaceState({ legara: true }, '', url);
    else window.history.pushState({ legara: true }, '', url);
    setOpenId(id);
  }, []);

  const close = useCallback(() => {
    if ((window.history.state as { legara?: boolean } | null)?.legara) {
      window.history.back(); // popstate then clears openId
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('figure');
    window.history.replaceState(null, '', url);
    setOpenId(null);
  }, []);

  const openFromShelf = useCallback(
    (id: string) => {
      setShelfOpen(false);
      open(id);
    },
    [open],
  );

  const figure = openId ? (getFigure(openId) ?? null) : null;

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <SiteHeader onOpenShelf={() => setShelfOpen(true)} />
        <main>
          <Hero />
          <ScanSection onOpen={open} />
          <Market onOpen={open} />
          <PriceQuiz onOpen={open} />
          <Catalog />
          <AboutSection />
        </main>
        <SiteFooter />
        <FigureSheet figure={figure} onClose={close} onOpen={open} />
        <ShelfDrawer open={shelfOpen} onOpenChange={setShelfOpen} onOpenFigure={openFromShelf} />
        <CompareTray onCompare={() => setCompareOpen(true)} hidden={openId !== null || shelfOpen || compareOpen} />
        <CompareDialog
          open={compareOpen}
          onOpenChange={setCompareOpen}
          onOpenFigure={(id) => {
            setCompareOpen(false);
            open(id);
          }}
        />
        <BadgeToast />
      </LayoutGroup>
    </MotionConfig>
  );
}
