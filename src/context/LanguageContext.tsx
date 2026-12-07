'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type SupportedLang = 'en' | 'te' | 'hi';

const TRANSLATIONS: Record<SupportedLang, Record<string, string>> = {
  en: {
    'nav.home': 'Home',
    'nav.explore': 'Explore',
    'nav.discover': 'Discover',
    'nav.shops': 'Shops',
    'nav.products': 'Products',
    'nav.services': 'Services',
    'nav.reels': 'Reels',
    'nav.events': 'Events',
    'nav.forBusinesses': 'For businesses',
    'nav.help': 'Help & support',
    'nav.neighbourhood': 'YOUR NEIGHBOURHOOD',
    'nav.signIn': 'Sign in',
    'nav.signOut': 'Sign out',
    'nav.yourAccount': 'Your account',
    'nav.saved': 'Saved favourites',
    'nav.orders': 'Orders & bookings',
    'profile.back': 'Back to Customer Profile',
    'profile.title': 'Customer Profile',
    'profile.editTitle': 'Edit Profile',
    'profile.editSubtitle': 'Update your name, contact mobile number, city, language, and operating state.',
    'profile.mobile': 'Mobile Number',
    'profile.fullName': 'Full Name',
    'profile.email': 'Account Email',
    'profile.city': 'City (optional)',
    'profile.state': 'State',
    'profile.language': 'Preferred Language',
    'profile.save': 'Save Changes',
    'profile.saved': 'Profile details saved cleanly.',
    'lang.title': 'Choose Language',
    'lang.subtitle': 'Save your preferred language across Needora.',
    'lang.saved': 'Language preference saved cleanly.',
    'hero.eyebrow': 'EVERYDAY FINDS. EXTRAORDINARY LOCALS.',
    'hero.titleLead': 'Discover the',
    'hero.titleEm': 'good nearby.',
    'hero.desc': 'The little shops. The trusted experts. The things you didn’t know you’d love. Your neighbourhood has it all.',
    'hero.searchPlaceholder': 'What are you looking for today?',
    'hero.partners': 'Approved local partners',
    'hero.partnerBtn': 'Become a local partner',
    'cat.eyebrow': 'A WORLD AROUND THE CORNER',
    'cat.title': 'Explore your everyday.',
    'cat.all': 'All categories',
  },
  te: {
    'nav.home': 'హోమ్',
    'nav.explore': 'అన్వేషించండి',
    'nav.discover': 'కనుగొనండి',
    'nav.shops': 'దుకాణాలు',
    'nav.products': 'ఉత్పత్తులు',
    'nav.services': 'సేవలు',
    'nav.reels': 'రీల్స్',
    'nav.events': 'కార్యక్రమాలు',
    'nav.forBusinesses': 'వ్యాపారాల కోసం',
    'nav.help': 'సహాయం & మద్దతు',
    'nav.neighbourhood': 'మీ ప్రాంతం',
    'nav.signIn': 'సైన్ ఇన్',
    'nav.signOut': 'సైన్ అవుట్',
    'nav.yourAccount': 'మీ ఖాతా',
    'nav.saved': 'సేవ్ చేసినవి',
    'nav.orders': 'ఆర్డర్లు & బుకింగ్స్',
    'profile.back': 'కస్టమర్ ప్రొఫైల్‌కు తిరిగి వెళ్ళండి',
    'profile.title': 'కస్టమర్ ప్రొఫైల్',
    'profile.editTitle': 'ప్రొఫైల్ సవరించండి',
    'profile.editSubtitle': 'మీ పేరు, మొబైల్ నంబర్, నగరం, భాష మరియు రాష్ట్రాన్ని అప్‌డేట్ చేయండి.',
    'profile.mobile': 'మొబైల్ నంబర్',
    'profile.fullName': 'పూర్తి పేరు',
    'profile.email': 'ఖాతా ఇమెయిల్',
    'profile.city': 'నగరం (ఐచ్ఛికం)',
    'profile.state': 'రాష్ట్రం',
    'profile.language': 'ప్రాధాన్య భాష',
    'profile.save': 'మార్పులను సేవ్ చేయండి',
    'profile.saved': 'ప్రొఫైల్ వివరాలు విజయవంతంగా సేవ్ చేయబడ్డాయి.',
    'lang.title': 'భాషను ఎంచుకోండి',
    'lang.subtitle': 'మీ Needora అనుభవం కోసం ప్రాధాన్య భాషను సేవ్ చేయండి.',
    'lang.saved': 'భాష ప్రాధాన్యత విజయవంతంగా సేవ్ చేయబడింది.',
    'hero.eyebrow': 'ప్రతిరోజు అవసరాలు. మీ చుట్టుపక్కల ఉత్తమ సేవలు.',
    'hero.titleLead': 'మీ సమీపంలోని',
    'hero.titleEm': 'మంచి దుకాణాలు కనుగొనండి.',
    'hero.desc': 'నమ్మకమైన స్థానిక దుకాణాలు, ఉత్పత్తులు మరియు సేవా నిపుణులను నేరుగా కనుగొనండి.',
    'hero.searchPlaceholder': 'ఈరోజు మీరు ఏమి వెతుకుతున్నారు?',
    'hero.partners': 'ఆమోదించబడిన స్థానిక భాగస్వాములు',
    'hero.partnerBtn': 'వ్యాపార భాగస్వామిగా మారండి',
    'cat.eyebrow': 'మీ చుట్టుపక్కల ప్రపంచం',
    'cat.title': 'ప్రతిరోజూ అవసరమైనవి అన్వేషించండి.',
    'cat.all': 'అన్ని వర్గాలు',
  },
  hi: {
    'nav.home': 'होम',
    'nav.explore': 'एक्सप्लोर',
    'nav.discover': 'खोजें',
    'nav.shops': 'दुकानें',
    'nav.products': 'उत्पाद',
    'nav.services': 'सेवाएं',
    'nav.reels': 'रील्स',
    'nav.events': 'कार्यक्रम',
    'nav.forBusinesses': 'व्यवसायों के लिए',
    'nav.help': 'सहायता और समर्थन',
    'nav.neighbourhood': 'आपका इलाका',
    'nav.signIn': 'साइन इन',
    'nav.signOut': 'साइन आउट',
    'nav.yourAccount': 'आपका खाता',
    'nav.saved': 'सहेजे गए पसंदीदा',
    'nav.orders': 'ऑर्डर और बुकिंग',
    'profile.back': 'ग्राहक प्रोफ़ाइल पर वापस जाएं',
    'profile.title': 'ग्राहक प्रोफ़ाइल',
    'profile.editTitle': 'प्रोफ़ाइल संपादित करें',
    'profile.editSubtitle': 'अपना नाम, मोबाइल नंबर, शहर, भाषा और राज्य अपडेट करें।',
    'profile.mobile': 'मोबाइल नंबर',
    'profile.fullName': 'पूरा नाम',
    'profile.email': 'खाता ईमेल',
    'profile.city': 'शहर (वैकल्पिक)',
    'profile.state': 'राज्य',
    'profile.language': 'पसंदीदा भाषा',
    'profile.save': 'बदलाव सहेजें',
    'profile.saved': 'प्रोफ़ाइल विवरण सफलतापूर्वक सहेजे गए।',
    'lang.title': 'भाषा चुनें',
    'lang.subtitle': 'Needora के लिए अपनी पसंदीदा भाषा सहेजें।',
    'lang.saved': 'भाषा प्राथमिकता सफलतापूर्वक सहेजी गई।',
    'hero.eyebrow': 'रोज़मर्रा की ज़रूरतें। भरोसेमंद स्थानीय दुकानें।',
    'hero.titleLead': 'अपने आस-पास की',
    'hero.titleEm': 'बेहतर सेवाएं खोजें।',
    'hero.desc': 'सत्यापित स्थानीय दुकानें, उत्पाद और भरोसेमंद सेवा विशेषज्ञ अब आपके पास।',
    'hero.searchPlaceholder': 'आज आप क्या ढूंढ रहे हैं?',
    'hero.partners': 'सत्यापित स्थानीय साझेदार',
    'hero.partnerBtn': 'स्थानीय पार्टनर बनें',
    'cat.eyebrow': 'आपके आस-पास की दुनिया',
    'cat.title': 'रोज़मर्रा की श्रेणियां देखें।',
    'cat.all': 'सभी श्रेणियां',
  },
};

interface LanguageContextValue {
  lang: SupportedLang;
  setLanguage: (next: SupportedLang) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLanguage: () => {},
  t: (k, f) => TRANSLATIONS.en[k] || f || k,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<SupportedLang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('needora_lang_v35');
      if (saved === 'en' || saved === 'te' || saved === 'hi') {
        setLang(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors
    }

    fetch('/api/auth/profile', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const dbLang = data?.profile?.preferred_language;
        if (dbLang === 'en' || dbLang === 'te' || dbLang === 'hi') {
          setLang(dbLang);
          document.documentElement.lang = dbLang;
          try {
            localStorage.setItem('needora_lang_v35', dbLang);
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {});

    const onLangEvent = (e: Event) => {
      const code = (e as CustomEvent<SupportedLang>).detail;
      if (code === 'en' || code === 'te' || code === 'hi') {
        setLang(code);
        document.documentElement.lang = code;
      }
    };
    window.addEventListener('needora_language_change', onLangEvent);
    return () => window.removeEventListener('needora_language_change', onLangEvent);
  }, []);

  const setLanguage = useCallback((next: SupportedLang) => {
    setLang(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    try {
      localStorage.setItem('needora_lang_v35', next);
    } catch {
      // Ignore
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('needora_language_change', { detail: next }));
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key,
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
