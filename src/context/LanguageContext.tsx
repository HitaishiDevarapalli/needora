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
    'nav.signIn': 'Sign In',
    'nav.signOut': 'Sign Out',
    'nav.yourAccount': 'Customer Profile',
    'nav.saved': 'Saved favourites',
    'nav.orders': 'My Orders',
    'nav.partnerPrograms': 'Partner Programs',
    'nav.becomeRetailer': 'Become a Retailer Partner',
    'nav.becomeService': 'Become a Service Partner',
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
    'profile.saving': 'Saving...',
    'profile.saved': 'Profile details saved cleanly.',
    'lang.title': 'Choose Language',
    'lang.subtitle': 'Applies across Needora navigation, discovery, and your saved profile.',
    'lang.saved': 'Language preference saved cleanly.',
    'hero.badge': 'Verified Local Shops, Products & Service Experts',
    'hero.titleLead': 'Discover Verified Local',
    'hero.titleEm': 'Shops, Products & Services',
    'hero.desc': 'Browse verified neighborhood retailers, order products in stock nearby, or connect directly with certified local service professionals.',
    'hero.searchPlaceholder': 'Search shops, products, services, or ask Dora AI...',
    'hero.searchBtn': 'Search',
    'hero.popular': 'Popular:',
    'hero.detect': 'Detect',
    'hero.detecting': 'GPS...',
    'hero.openMap': 'Open Map',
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
    'nav.yourAccount': 'కస్టమర్ ప్రొఫైల్',
    'nav.saved': 'సేవ్ చేసినవి',
    'nav.orders': 'నా ఆర్డర్లు',
    'nav.partnerPrograms': 'భాగస్వామి కార్యక్రమాలు',
    'nav.becomeRetailer': 'రిటైలర్ భాగస్వామిగా మారండి',
    'nav.becomeService': 'సేవా భాగస్వామిగా మారండి',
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
    'profile.saving': 'సేవ్ అవుతోంది...',
    'profile.saved': 'ప్రొఫైల్ వివరాలు విజయవంతంగా సేవ్ చేయబడ్డాయి.',
    'lang.title': 'భాషను ఎంచుకోండి',
    'lang.subtitle': 'Needora వెబ్‌సైట్ నావిగేషన్ మరియు ప్రొఫైల్‌లో వెంటనే వర్తిస్తుంది.',
    'lang.saved': 'భాష ప్రాధాన్యత విజయవంతంగా సేవ్ చేయబడింది.',
    'hero.badge': 'ధృవీకరించబడిన స్థానిక దుకాణాలు, ఉత్పత్తులు & సేవా నిపుణులు',
    'hero.titleLead': 'ధృవీకరించబడిన స్థానిక',
    'hero.titleEm': 'దుకాణాలు, ఉత్పత్తులు & సేవలను కనుగొనండి',
    'hero.desc': 'మీ సమీపంలోని నమ్మకమైన స్థానిక దుకాణాలను చూడండి, ఉత్పత్తులను ఆర్డర్ చేయండి లేదా నిపుణులను బుక్ చేయండి.',
    'hero.searchPlaceholder': 'దుకాణాలు, ఉత్పత్తులు, సేవలు వెతకండి లేదా Dora AI ని అడగండి...',
    'hero.searchBtn': 'వెతకండి',
    'hero.popular': 'ప్రజాదరణ:',
    'hero.detect': 'గుర్తించండి',
    'hero.detecting': 'GPS...',
    'hero.openMap': 'మ్యాప్ చూడండి',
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
    'nav.yourAccount': 'ग्राहक प्रोफ़ाइल',
    'nav.saved': 'सहेजे गए पसंदीदा',
    'nav.orders': 'मेरे ऑर्डर',
    'nav.partnerPrograms': 'पार्टनर प्रोग्राम',
    'nav.becomeRetailer': 'रिटेलर पार्टनर बनें',
    'nav.becomeService': 'सर्विस पार्टनर बनें',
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
    'profile.saving': 'सहेजा जा रहा है...',
    'profile.saved': 'प्रोफ़ाइल विवरण सफलतापूर्वक सहेजे गए।',
    'lang.title': 'भाषा चुनें',
    'lang.subtitle': 'Needora वेबसाइट नेविगेशन और आपकी प्रोफ़ाइल में तुरंत लागू होता है।',
    'lang.saved': 'भाषा प्राथमिकता सफलतापूर्वक सहेजी गई।',
    'hero.badge': 'सत्यापित स्थानीय दुकानें, उत्पाद और सेवा विशेषज्ञ',
    'hero.titleLead': 'सत्यापित स्थानीय',
    'hero.titleEm': 'दुकानें, उत्पाद और सेवाएं खोजें',
    'hero.desc': 'अपने आस-पास की सत्यापित दुकानों से खरीदारी करें, स्टॉक में उत्पाद ऑर्डर करें या प्रमाणित सेवा विशेषज्ञों से जुड़ें।',
    'hero.searchPlaceholder': 'दुकानें, उत्पाद, सेवाएं खोजें या Dora AI से पूछें...',
    'hero.searchBtn': 'खोजें',
    'hero.popular': 'लोकप्रिय:',
    'hero.detect': 'लोकेशन',
    'hero.detecting': 'GPS...',
    'hero.openMap': 'मैप खोलें',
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
