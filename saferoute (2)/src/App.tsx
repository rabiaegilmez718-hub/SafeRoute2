import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, 
  ArrowRight, 
  Map as MapIcon, 
  Route as RouteIcon, 
  User, 
  Bookmark, 
  Search, 
  Heart, 
  Plus, 
  MapPin as PinIcon, 
  AlertTriangle, 
  Phone, 
  Check, 
  Building, 
  Trash2, 
  Camera, 
  X, 
  Compass, 
  Home, 
  PhoneCall, 
  Volume2, 
  MessageSquare,
  AlertOctagon,
  School,
  LogOut,
  ChevronRight,
  BellRing,
  Award,
  Settings,
  Terminal,
  Cpu,
  Smartphone,
  CheckCircle2,
  FileCode,
  Layers,
  HelpCircle,
  ExternalLink,
  BookOpen,
  Info
} from 'lucide-react';
import { ScreenType, RouteItem, EmergencyContact } from './types';
import { INITIAL_ROUTES, INITIAL_CONTACTS } from './data';
import CanvasMap from './components/CanvasMap';

// FIREBASE INTEGRATION IMPORT SET
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInAnonymously, 
  onAuthStateChanged,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc,
  deleteDoc,
  collection, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from './firebase';

// CRITICAL CONSTRAINT: Test Firestore connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

// Roadmap checklist elements reference
interface RoadMapStep {
  id: string;
  label: string;
  desc: string;
  module: number;
}

const ROADMAP_STEPS: RoadMapStep[] = [
  { id: 'env-node', label: 'Node.js & Geliştirme Ortamı Hazırlığı', desc: 'Sisteminizde Node.js (v18+) kurulu olmalıdır. VS Code editörünüzü ve Terminal komut istemcinizi hazır hale getirin.', module: 1 },
  { id: 'env-android', label: 'Android Studio ve SDK Kurulumu', desc: 'Android SDK kurun, ANDROID_HOME çevre değişkenlerini tanımlayın ve komutların çalışabilirliğini doğrulayın.', module: 1 },
  { id: 'env-emulator', label: 'Öykünücü (AVD Emulator) Oluşturma', desc: 'Android Virtual Device Manager aracılığıyla testler için sanal bir telefon cihaz kalıbı (PIXEL / GALAXY) oluşturun.', module: 1 },
  { id: 'cap-install', label: 'Capacitor Bağımlılık paketlerinin Eklenmesi', desc: 'Kendi projenizi koruyarak yerel donanım sarmalayıcısı olan Capacitor core ve cli araçlarını kurun.', module: 2 },
  { id: 'cap-init', label: 'Projenin İlklendirilmesi (npx cap init)', desc: 'SafeRoute adına eşsiz bir uygulama kimliği (App ID: com.saferoute.app) tanımlayarak çıktı dizinini "dist" olarak ayarlayın.', module: 2 },
  { id: 'cap-platform', label: 'Android Platform SDK Bağlantısının Yapılması', desc: '"npx cap add android" komutu sayesinde React kodlarını tamamen native Gradle projesine dönüştürün.', module: 2 },
  { id: 'ui-viewport', label: 'Responsive Viewport ve Touch Target Kontrolü', desc: 'Sanal ekranda her dokunmatik butonun asgari 44px ebatında, metinlerin ise net ve ölçekli olduğunu kontrol edin.', module: 3 },
  { id: 'ui-safearea', label: 'Safe Area Notch ve Durum Çubuğu Uyumu', desc: 'Telefon kulakçıkları (notch) ve kavisli kenarların içerikleri örtmemesi için padding düzenlemelerini netleştirin.', module: 3 },
  { id: 'api-geolocation', label: 'Yerel Konum (GPS) İzinlerinin Alınması', desc: 'AndroidManifest.xml dosyasına ACCESS_FINE_LOCATION izinlerini vererek cihazın gerçek konum alıcısını aktifleştirin.', module: 4 },
  { id: 'api-sms', label: 'Acil Durum Yerel SMS Tetikleyicisi Entegrasyonu', desc: 'Cihazın kendi SMS yollama modüllerini çağırabilmek için Capacitor Community SMS eklentisini entegre edin.', module: 4 },
  { id: 'pub-playstore', label: 'Google Play Geliştirici Hesabı Kurulumu', desc: 'Google Play Console hesabı oluşturarak uygulamanızın mağaza detaylarını, logolarını ve gizlilik politikasını hazırlayın.', module: 5 },
  { id: 'pub-bundle', label: 'AAB / APK Çıktısının Alınması ve İmzalama', desc: 'Android Studio içinden "Generate Signed Bundle" menüsünü kullanarak güvenli sertifika anahtarı (.keystore) ile imzalama işlemini tamamlayın.', module: 5 }
];

export default function App() {
  // Road map active learning step state
  const [activeModule, setActiveModule] = useState<number>(1);
  const [completedSteps, setCompletedSteps] = useState<string[]>([
    'env-node', 'cap-install', 'ui-viewport'
  ]);
  const [devicePreset, setDevicePreset] = useState<'iphone-15' | 'galaxy-s24' | 'pixel-8'>('pixel-8');

  // ---------- REAL-TIME FIREBASE & STATE MANAGEMENT ----------
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseLoading, setIsFirebaseLoading] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState(false);
  const [authErrorAlert, setAuthErrorAlert] = useState<string | null>(null);

  const [currentScreen, setCurrentScreen] = useState<ScreenType>('login');
  const [routes, setRoutes] = useState<RouteItem[]>(INITIAL_ROUTES);
  const [contacts, setContacts] = useState<EmergencyContact[]>(INITIAL_CONTACTS);
  const [selectedRoute, setSelectedRoute] = useState<RouteItem>(INITIAL_ROUTES[0]);
  const [userQuery, setUserQuery] = useState('');
  
  // Login parameters
  const [loginTab, setLoginTab] = useState<'giris' | 'kayit'>('giris');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [userName, setUserName] = useState('Aslı Şen');
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);

  // Addresses in profile
  const [workAddress, setWorkAddress] = useState('Ofis - Kadıköy Moda Ofisleri No:12');
  const [schoolAddress, setSchoolAddress] = useState('Marmara Üniversitesi Göztepe Kampüsü');
  const [homeAddress, setHomeAddress] = useState('Moda, Şair Nefi Sk. Kadıköy / İstanbul');

  // Rich Profile Information Contents
  const [userAge, setUserAge] = useState('22');
  const [userBloodType, setUserBloodType] = useState('A Rh+');
  const [userMedicalNotes, setUserMedicalNotes] = useState('Astım duyarlılığı mevcut.');
  const [customSosMessage, setCustomSosMessage] = useState('Acil Durum! Güvenli seyahat takip sisteminden bu mesaj gönderildi. Konumumda acil yardıma ihtiyacım var! Canlı harita takip linkim: https://saferoute.map/track/9248');
  const [autoSmsToggle, setAutoSmsToggle] = useState(true);
  const [defaultSosTimer, setDefaultSosTimer] = useState(5);
  const [sirenOnSos, setSirenOnSos] = useState(true);
  const [shareBatteryPct, setShareBatteryPct] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [selectedAvatarEmoji, setSelectedAvatarEmoji] = useState('👩‍💼');

  // Refs to bypass stale closure inside onAuthStateChanged or other async events
  const userNameRef = React.useRef(userName);
  const phoneNumberRef = React.useRef(phoneNumber);
  const loginTabRef = React.useRef(loginTab);
  const isGuestModeRef = React.useRef(isGuestMode);
  const userAgeRef = React.useRef(userAge);
  const userBloodTypeRef = React.useRef(userBloodType);
  const userMedicalNotesRef = React.useRef(userMedicalNotes);
  const customSosMessageRef = React.useRef(customSosMessage);
  const autoSmsToggleRef = React.useRef(autoSmsToggle);
  const defaultSosTimerRef = React.useRef(defaultSosTimer);
  const sirenOnSosRef = React.useRef(sirenOnSos);
  const shareBatteryPctRef = React.useRef(shareBatteryPct);
  const privacyModeRef = React.useRef(privacyMode);
  const selectedAvatarEmojiRef = React.useRef(selectedAvatarEmoji);
  const homeAddressRef = React.useRef(homeAddress);
  const workAddressRef = React.useRef(workAddress);
  const schoolAddressRef = React.useRef(schoolAddress);

  useEffect(() => { userNameRef.current = userName; }, [userName]);
  useEffect(() => { phoneNumberRef.current = phoneNumber; }, [phoneNumber]);
  useEffect(() => { loginTabRef.current = loginTab; }, [loginTab]);
  useEffect(() => { isGuestModeRef.current = isGuestMode; }, [isGuestMode]);
  useEffect(() => { userAgeRef.current = userAge; }, [userAge]);
  useEffect(() => { userBloodTypeRef.current = userBloodType; }, [userBloodType]);
  useEffect(() => { userMedicalNotesRef.current = userMedicalNotes; }, [userMedicalNotes]);
  useEffect(() => { customSosMessageRef.current = customSosMessage; }, [customSosMessage]);
  useEffect(() => { autoSmsToggleRef.current = autoSmsToggle; }, [autoSmsToggle]);
  useEffect(() => { defaultSosTimerRef.current = defaultSosTimer; }, [defaultSosTimer]);
  useEffect(() => { sirenOnSosRef.current = sirenOnSos; }, [sirenOnSos]);
  useEffect(() => { shareBatteryPctRef.current = shareBatteryPct; }, [shareBatteryPct]);
  useEffect(() => { privacyModeRef.current = privacyMode; }, [privacyMode]);
  useEffect(() => { selectedAvatarEmojiRef.current = selectedAvatarEmoji; }, [selectedAvatarEmoji]);
  useEffect(() => { homeAddressRef.current = homeAddress; }, [homeAddress]);
  useEffect(() => { workAddressRef.current = workAddress; }, [workAddress]);
  useEffect(() => { schoolAddressRef.current = schoolAddress; }, [schoolAddress]);

  // Interactive details screen choices
  const [selectedChips, setSelectedChips] = useState<string[]>(['☀️ İyi Aydınlatılmış', '👥 Kalabalık Yol']);

  // Dynamic state helpers
  const [showAddRouteForm, setShowAddRouteForm] = useState(false);
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteDesc, setNewRouteDesc] = useState('');

  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);

  // Active navigation / Walk simulation progress
  const [isNavigating, setIsNavigating] = useState(false);
  const [navigationProgress, setNavigationProgress] = useState(0);

  // Emergency SOS triggers
  const [isSosActive, setIsSosActive] = useState(false);
  const [sosCountdown, setSosCountdown] = useState(5);
  const [isFakeCallActive, setIsFakeCallActive] = useState(false);

  // Real-time dynamic clock
  const [currentTimeStr, setCurrentTimeStr] = useState('12:22');

  // Setup Firebase Auth subscription and cloud state synchronizer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setIsFirebaseLoading(false);
      
      if (user) {
        setIsGuestMode(false); // Cloud connection made, override guest mode
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists() && loginTabRef.current === 'giris') {
            const data = snap.data();
            if (data.name) setUserName(data.name);
            if (data.phoneNumber) setPhoneNumber(data.phoneNumber);
            if (data.age) setUserAge(data.age);
            if (data.bloodType) setUserBloodType(data.bloodType);
            if (data.medicalNotes) setUserMedicalNotes(data.medicalNotes);
            if (data.customSosMessage) setCustomSosMessage(data.customSosMessage);
            if (data.autoSmsToggle !== undefined) setAutoSmsToggle(data.autoSmsToggle);
            if (data.defaultSosTimer !== undefined) setDefaultSosTimer(data.defaultSosTimer);
            if (data.sirenOnSos !== undefined) setSirenOnSos(data.sirenOnSos);
            if (data.shareBatteryPct !== undefined) setShareBatteryPct(data.shareBatteryPct);
            if (data.privacyMode !== undefined) setPrivacyMode(data.privacyMode);
            if (data.selectedAvatarEmoji !== undefined) setSelectedAvatarEmoji(data.selectedAvatarEmoji);
            if (data.homeAddress !== undefined) setHomeAddress(data.homeAddress);
            if (data.workAddress !== undefined) setWorkAddress(data.workAddress);
            if (data.schoolAddress !== undefined) setSchoolAddress(data.schoolAddress);
          } else {
            // First install/login seeding OR explicit registration (loginTab == 'kayit')
            const initialProfile = {
              name: userNameRef.current || 'Aslı Şen',
              phoneNumber: phoneNumberRef.current || '5321234567',
              age: userAgeRef.current || '22',
              bloodType: userBloodTypeRef.current || 'A Rh+',
              medicalNotes: userMedicalNotesRef.current || 'Astım duyarlılığı mevcut.',
              customSosMessage: customSosMessageRef.current || 'Acil Durum! Güvenli seyahat takip sisteminden bu mesaj gönderildi. Konumumda acil yardıma ihtiyacım var! Canlı harita takip linkim: https://saferoute.map/track/9248',
              autoSmsToggle: autoSmsToggleRef.current,
              defaultSosTimer: defaultSosTimerRef.current,
              sirenOnSos: sirenOnSosRef.current,
              shareBatteryPct: shareBatteryPctRef.current,
              privacyMode: privacyModeRef.current,
              selectedAvatarEmoji: selectedAvatarEmojiRef.current,
              homeAddress: homeAddressRef.current,
              workAddress: workAddressRef.current,
              schoolAddress: schoolAddressRef.current,
              updatedAt: new Date().toISOString()
            };
            await setDoc(userRef, initialProfile, { merge: true });

            // Seed default contacts to Firestore
            for (const contact of INITIAL_CONTACTS) {
              await setDoc(doc(db, 'users', user.uid, 'contacts', contact.id), {
                name: contact.name,
                relation: contact.relation,
                phone: contact.phone,
                status: contact.status,
                createdAt: new Date().toISOString()
              });
            }

            // Seed default routes to Firestore
            for (const r of INITIAL_ROUTES) {
              await setDoc(doc(db, 'users', user.uid, 'routes', r.id), {
                id: r.id,
                name: r.name,
                desc: r.desc,
                time: r.time,
                distance: r.distance,
                icon: r.icon,
                color: r.color,
                illuminationScore: r.illuminationScore,
                crowdScore: r.crowdScore,
                isBookmarked: r.isBookmarked || false,
                createdAt: new Date().toISOString()
              });
            }
          }
        } catch (error) {
          console.warn("Firestore initialization/seeding failed, using local offline defaults safely:", error);
        }

        // Setup live real-time subcollection listeners with safe error bypasses
        let contactsUnsub = () => {};
        try {
          contactsUnsub = onSnapshot(collection(db, 'users', user.uid, 'contacts'), (snapshot) => {
            const list: EmergencyContact[] = [];
            snapshot.forEach(d => {
              const data = d.data();
              list.push({
                id: d.id,
                name: data.name || '',
                relation: data.relation || 'Yakını',
                phone: data.phone || '',
                status: data.status === 'Pasif' ? 'Pasif' : 'SMS Aktif'
              });
            });
            setContacts(list);
          }, (error) => {
            console.warn("Firestore contacts dynamic sync failed, utilizing local active contacts:", error);
          });
        } catch (err) {
          console.warn("Could not bind contacts real-time listener:", err);
        }

        let routesUnsub = () => {};
        try {
          routesUnsub = onSnapshot(collection(db, 'users', user.uid, 'routes'), (snapshot) => {
            const list: RouteItem[] = [];
            snapshot.forEach(d => {
              const data = d.data();
              list.push({
                id: d.id,
                name: data.name || '',
                desc: data.desc || '',
                time: data.time || '15 dk',
                distance: data.distance || '1km',
                icon: data.icon || 'route',
                color: data.color || 'slate',
                keywords: `${(data.name || '').toLowerCase()} ${(data.desc || '').toLowerCase()} güvenli`,
                illuminationScore: data.illuminationScore || 8.0,
                crowdScore: data.crowdScore || 7.5,
                lightFrequencies: data.lightFrequencies || 80,
                lightIntensity: data.lightIntensity || 70,
                isBookmarked: data.isBookmarked || false,
              });
            });
            if (list.length > 0) {
              setRoutes(list);
            }
          }, (error) => {
            console.warn("Firestore routes dynamic sync failed, utilizing local active routes:", error);
          });
        } catch (err) {
          console.warn("Could not bind routes real-time listener:", err);
        }

        setCurrentScreen('map');

        return () => {
          contactsUnsub();
          routesUnsub();
        };
      } else {
        // Logged out
        if (!isGuestModeRef.current) {
          setCurrentScreen('login');
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Update dynamic clock
  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      const hrs = d.getHours().toString().padStart(2, '0');
      const mins = d.getMinutes().toString().padStart(2, '0');
      setCurrentTimeStr(`${hrs}:${mins}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Emergency ticks
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSosActive && sosCountdown > 0) {
      interval = setInterval(() => {
        setSosCountdown(prev => prev - 1);
      }, 1000);
    } else if (isSosActive && sosCountdown === 0) {
      setIsSosActive(false);
      setIsFakeCallActive(true);
    }
    return () => clearInterval(interval);
  }, [isSosActive, sosCountdown]);

  // Handle GPS simulation ticks
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isNavigating) {
      interval = setInterval(() => {
        setNavigationProgress(prev => {
          if (prev >= 100) {
            setIsNavigating(false);
            alert('Hedefinize güvenle ulaştınız! 👍');
            return 0;
          }
          return prev + 10;
        });
      }, 3000);
    } else {
      setNavigationProgress(0);
    }
    return () => clearInterval(interval);
  }, [isNavigating]);

  // Auth Operations
  const handleLoginSubmit = async () => {
    const digitsOnly = phoneNumber.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      alert('Lütfen geçerli bir 10 haneli telefon numarası girin (örn: 532 123 4567).');
      return;
    }

    if (loginTab === 'kayit' && !userName.trim()) {
      alert('Lütfen kayıt için geçerli bir Ad Soyad girin.');
      return;
    }

    setAuthErrorAlert(null);

    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
      await signInAnonymously(auth);
    } catch (error: any) {
      console.error("Giriş yaparken hata:", error);
      let details = 'Lütfen internet bağlantınızı ve Firebase Console ayarlarınızı kontrol edin.';
      if (error && (error.code === 'auth/operation-not-allowed' || error.message?.includes('operation-not-allowed'))) {
        details = 'Firebase projenizde "Anonim Giriş" (Anonymous Auth) aktif edilmemiş olabilir. Firebase Console > Build > Authentication > Sign-in method kısmından Anonim Giriş özelliğini açmalısınız.';
      }
      setAuthErrorAlert(details);
    }
  };

  const handleStartSimulatedGuestMode = () => {
    setIsGuestMode(true);
    setFirebaseUser({
      uid: 'guest-' + (phoneNumber.replace(/\D/g, '') || 'simulation'),
      displayName: userName || 'Aslı Şen',
      phoneNumber: phoneNumber || '5321234567',
      isAnonymous: true
    } as any);
    
    setUserName(userName || 'Aslı Şen');
    setPhoneNumber(phoneNumber || '5321234567');
    
    setContacts(INITIAL_CONTACTS);
    setRoutes(INITIAL_ROUTES);
    
    setCurrentScreen('map');
  };

  const handleSignOut = async () => {
    setIsGuestMode(false);
    setFirebaseUser(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Sign out error:", err);
    }
    setCurrentScreen('login');
  };

  const handleThirdPartySignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Google Popup Auth error, falling back to anonymous session:", error);
      try {
        await signInAnonymously(auth);
      } catch (anonErr: any) {
        console.error("Anonymous fallback error: ", anonErr);
        let details = 'Google Giriş ve Anonim Giriş hatası oluştu. Lütfen bağlantınızı kontrol edin.';
        if (anonErr && (anonErr.code === 'auth/operation-not-allowed' || anonErr.message?.includes('operation-not-allowed'))) {
          details = 'Google Popup engellenmiş olabilir veya Firebase "Anonim Giriş" (Anonymous Auth) aktif edilmemiş. Firebase Console > Build > Authentication kısmından Anonim Giriş özelliğini aktifleştirebilirsiniz.';
        }
        setAuthErrorAlert(details);
      }
    }
  };

  // Profile data save to cloud operation
  const handleSaveUserProfile = async () => {
    if (isGuestMode) {
      alert('Simülasyon Modu: Profil bilgileriniz yerel olarak (LocalStorage) başarıyla kaydedildi! 💾');
      return;
    }
    if (!auth.currentUser) {
      alert('Lütfen önce sisteme giriş yapın.');
      return;
    }
    const userRef = doc(db, 'users', auth.currentUser.uid);
    try {
      await setDoc(userRef, {
        name: userName,
        phoneNumber: phoneNumber,
        age: userAge,
        bloodType: userBloodType,
        medicalNotes: userMedicalNotes,
        customSosMessage: customSosMessage,
        autoSmsToggle: autoSmsToggle,
        defaultSosTimer: defaultSosTimer,
        sirenOnSos: sirenOnSos,
        shareBatteryPct: shareBatteryPct,
        privacyMode: privacyMode,
        selectedAvatarEmoji: selectedAvatarEmoji,
        homeAddress: homeAddress,
        workAddress: workAddress,
        schoolAddress: schoolAddress,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      alert('Profil bilgileriniz başarıyla Firebase Firestore Bulut Veritabanı ile eşitlendi! ☁️🔒');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
      alert('Veriler kaydedilirken bir Firebase yetki hatası oluştu.');
    }
  };

  // DB Sync custom route save
  const handleSaveCustomRoute = async () => {
    if (!newRouteName.trim()) {
      alert('Lütfen rotanıza bir isim verin.');
      return;
    }
    const id = `route-${Date.now()}`;
    const newRoute: RouteItem = {
      id,
      name: newRouteName.trim(),
      desc: newRouteDesc.trim() || 'Kullanıcı tarafından kaydedilen güvenli hat',
      time: '15 dk',
      distance: '940m',
      icon: 'route',
      color: 'slate',
      keywords: `${newRouteName.toLowerCase()} ${newRouteDesc.toLowerCase()} güvenli`,
      illuminationScore: 8.5,
      crowdScore: 7.9,
      lightFrequencies: 88,
      lightIntensity: 75,
      isBookmarked: true,
    };

    if (firebaseUser && !isGuestMode) {
      const routeRef = doc(db, 'users', firebaseUser.uid, 'routes', id);
      try {
        await setDoc(routeRef, {
          id: newRoute.id,
          name: newRoute.name,
          desc: newRoute.desc,
          time: newRoute.time,
          distance: newRoute.distance,
          icon: newRoute.icon,
          color: newRoute.color,
          illuminationScore: newRoute.illuminationScore,
          crowdScore: newRoute.crowdScore,
          isBookmarked: newRoute.isBookmarked,
          createdAt: new Date().toISOString()
        });
        setNewRouteName('');
        setNewRouteDesc('');
        setShowAddRouteForm(false);
        alert('Yeni özel konum rotası Firebase Bulut Veritabanına kaydedildi! 🗺️');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${firebaseUser.uid}/routes/${id}`);
      }
    } else {
      setRoutes(prev => [newRoute, ...prev]);
      setSelectedRoute(newRoute);
      setNewRouteName('');
      setNewRouteDesc('');
      setShowAddRouteForm(false);
      alert('Rota başarıyla yerel olarak kaydedildi!');
    }
  };

  // DB Sync bookmark toggler
  const handleToggleBookmarkInDetails = async () => {
    const updated = { ...selectedRoute, isBookmarked: !selectedRoute.isBookmarked };
    setSelectedRoute(updated);

    if (firebaseUser && !isGuestMode) {
      const routeRef = doc(db, 'users', firebaseUser.uid, 'routes', selectedRoute.id);
      try {
        await setDoc(routeRef, {
          id: updated.id,
          name: updated.name,
          desc: updated.desc,
          time: updated.time,
          distance: updated.distance,
          icon: updated.icon,
          color: updated.color,
          illuminationScore: updated.illuminationScore,
          crowdScore: updated.crowdScore,
          isBookmarked: updated.isBookmarked,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        alert(updated.isBookmarked ? 'Rota favorilerinize eklendi! ✨' : 'Rota favorilerden çıkarıldı.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}/routes/${selectedRoute.id}`);
      }
    } else {
      setRoutes(prev => prev.map(r => r.id === selectedRoute.id ? updated : r));
      alert(updated.isBookmarked ? 'Rota favorilerinize kaydedildi.' : 'Rota favorilerden çıkarıldı.');
    }
  };

  const handleChipToggle = (chip: string) => {
    setSelectedChips(prev => 
      prev.includes(chip) ? prev.filter(c => c !== chip) : [...prev, chip]
    );
  };

  const handleDeleteContact = async (id: string) => {
    if (firebaseUser && !isGuestMode) {
      const contactRef = doc(db, 'users', firebaseUser.uid, 'contacts', id);
      try {
        await deleteDoc(contactRef);
        alert('Güvenilir kişi silindi.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${firebaseUser.uid}/contacts/${id}`);
      }
    } else {
      setContacts(prev => prev.filter(c => c.id !== id));
      alert('Kişi silindi.');
    }
  };

  const handleAddContactSubmit = async () => {
    if (!newContactName.trim() || !newContactPhone.trim()) {
      alert('Lütfen isim ve geçerli telefon numarası girin.');
      return;
    }
    const contactId = `contact-${Date.now()}`;
    const newContact: Omit<EmergencyContact, 'id'> = {
      name: newContactName.trim(),
      relation: 'Yakını',
      phone: newContactPhone.trim(),
      status: 'SMS Aktif'
    };

    if (firebaseUser && !isGuestMode) {
      const contactRef = doc(db, 'users', firebaseUser.uid, 'contacts', contactId);
      try {
        await setDoc(contactRef, {
          ...newContact,
          createdAt: new Date().toISOString()
        });
        setNewContactName('');
        setNewContactPhone('');
        setShowAddContact(false);
        alert('Kişi başarıyla buluta kaydedildi!');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${firebaseUser.uid}/contacts/${contactId}`);
      }
    } else {
      const localContact: EmergencyContact = {
        id: contactId,
        ...newContact
      };
      setContacts(prev => [...prev, localContact]);
      setNewContactName('');
      setNewContactPhone('');
      setShowAddContact(false);
      alert('Kişi yerel listeye kaydedildi!');
    }
  };

  const playSOSSystems = () => {
    setSosCountdown(defaultSosTimer);
    setIsSosActive(true);
  };

  const cancelSOS = () => {
    setIsSosActive(false);
    alert('Acil durum çağrısı iptal edildi.');
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setUserAvatarUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const normalizedQuery = userQuery.trim().toLowerCase()
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');

  const filteredRoutes = routes.filter(r => {
    if (!normalizedQuery) return true;
    const normName = r.name.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
    const normDesc = r.desc.toLowerCase().replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c');
    const normKeywords = r.keywords.toLowerCase();
    return normName.includes(normalizedQuery) || normDesc.includes(normalizedQuery) || normKeywords.includes(normalizedQuery);
  });

  // ---------- PROGRESS & ROADMAP LOGIC ----------
  const toggleStep = (id: string) => {
    setCompletedSteps(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const progressPercent = Math.round((completedSteps.length / ROADMAP_STEPS.length) * 100);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 flex flex-col font-sans overflow-hidden">
      
      {/* 1. HEADER (Sleek Theme Layout) */}
      <header className="h-16 border-b border-slate-800 flex items-center px-6 sm:px-8 justify-between bg-slate-950/80 backdrop-blur-md z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-bold text-slate-900 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <Shield size={16} className="text-white" />
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
            SafeRoute <span className="text-cyan-400 font-normal">/</span> 
            <span className="text-slate-400 text-xs sm:text-sm font-normal">Mobil Gelişim Yol Haritası (DevPath)</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end gap-0.5">
            <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest">İlerleme Durumu</span>
            <div className="flex items-center gap-3">
              <div className="w-40 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 shadow-[0_0_12px_rgba(6,182,212,0.6)] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-400">{progressPercent}%</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. MAIN LAYOUT WORKSPACE */}
      <main className="flex-1 grid grid-cols-12 overflow-hidden bg-slate-950/20">
        
        {/* LEFT COLUMN: Educational Modules Sidebar (col-span-3) */}
        <aside className="col-span-12 md:col-span-3 border-r border-slate-850 p-4 lg:p-6 flex flex-col gap-3 bg-slate-950/50 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold mb-1 px-1">GELİŞİM MODÜLLERİ</div>
          
          <div className="space-y-1.5">
            {[
              { num: '01', title: 'Ortam Hazırlığı', desc: 'Android Studio & Node kurulumu', id: 1 },
              { num: '02', title: 'Capacitor Entegrasyonu', desc: 'Hazır web kodunu native sarmalama', id: 2 },
              { num: '03', title: 'UI/UX Mobil Uyum', desc: 'Touch target, safe-area & notch', id: 3 },
              { num: '04', title: 'Yerel Donanım & API', desc: 'GPS konum ve SMS sistemleri', id: 4 },
              { num: '05', title: 'Derleme & Google Play', desc: 'APK anahtar imzalama ve yayınlama', id: 5 }
            ].map((mod) => {
              const isActive = activeModule === mod.id;
              const moduleSteps = ROADMAP_STEPS.filter(s => s.module === mod.id);
              const completedInModule = moduleSteps.filter(s => completedSteps.includes(s.id)).length;
              const isAllDone = completedInModule === moduleSteps.length;

              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod.id)}
                  className={`w-full text-left p-3.5 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border ${isActive ? 'step-active border-cyan-500/20 shadow-md shadow-cyan-950/10' : 'border-transparent hover:bg-slate-900/40 opacity-70 hover:opacity-95'}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[10px] font-black tracking-widest ${isActive ? 'text-cyan-400' : 'text-slate-400'}`}>
                      MODÜL {mod.num}
                    </span>
                    {isAllDone && (
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 rounded">Tümü Yapıldı</span>
                     )}
                  </div>
                  <span className="font-bold text-xs sm:text-sm text-white tracking-tight">{mod.title}</span>
                  <span className="text-[10px] text-slate-400 font-medium line-clamp-1">{mod.desc}</span>
                  
                  {/* Miniature progress line */}
                  <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                    <div 
                      className="bg-cyan-500 h-full" 
                      style={{ width: `${(completedInModule / (moduleSteps.length || 1)) * 100}%` }}
                    ></div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-900 hidden md:block">
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800">
              <span className="text-[9px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-1.5 py-0.5 rounded font-black tracking-wide block w-max uppercase mb-1">
                Önemli İpucu
              </span>
              <p className="text-[10px] text-slate-400 leading-normal font-medium">
                Kendi kodlarınızı mobil cihaza bağlarken <b>CapacitorJS</b> kullanmak, bir web projesini 10 dakikada native APK'ya dönüştürmenin en pratik ve güvenli yoludur.
              </p>
            </div>
          </div>
        </aside>

        {/* MIDDLE COLUMN: Roadmap Detailed Instructions & Tasks (col-span-5) */}
        <section className="col-span-12 md:col-span-5 p-4 lg:p-8 overflow-y-auto flex flex-col bg-slate-950/40 border-r border-slate-900">
          
          {/* Animated Header of active module */}
          <div className="flex-1">
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-xs uppercase font-extrabold text-cyan-400 font-mono tracking-widest">
                GÖREV LİSTESİ VE DÖKÜMANTASYON
              </span>
              <span className="text-[10px] text-slate-500">• Modül {activeModule}</span>
            </div>

            {activeModule === 1 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mb-2">
                  Geliştirme Ortamı & Öykünücü Hazırlıkları
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Mobil uygulama derlemek için bilgisayarınızda yerel Android derleme zincirlerinin kurulması gerekir. Bu sayede simüle edilmiş kodlarınızı direkt fiziksel cihazda veya sanal emülatörde çalıştırabilirsiniz.
                </p>

                {/* Sub-steps checkboxes */}
                <div className="space-y-3 mb-6">
                  {ROADMAP_STEPS.filter(step => step.module === 1).map(step => (
                    <div 
                      key={step.id}
                      onClick={() => toggleStep(step.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex gap-3 ${completedSteps.includes(step.id) ? 'bg-slate-900/60 border-emerald-500/20' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'}`}
                    >
                      <div className="mt-0.5">
                        {completedSteps.includes(step.id) ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <Check size={12} className="stroke-[3.5px]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center"></div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${completedSteps.includes(step.id) ? 'text-slate-350 line-through' : 'text-white'}`}>
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Developer Command Line Workspace Code examples */}
                <div className="glass p-4 rounded-xl border border-slate-800 font-mono text-[11px] mb-6">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-3.5 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                    <span className="flex items-center gap-1.5"><Terminal size={12} className="text-cyan-400" /> Yerel Çevre Değişkenleri (BASH/ZSH)</span>
                    <span>macOS / Linux / Windows</span>
                  </div>
                  <pre className="text-cyan-400 overflow-x-auto p-1 leading-relaxed">
{`# .bashrc veya .zshrc dosyanıza ekleyin:
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/platform-tools

# Değişiklikleri etkinleştirin
source ~/.zshrc`}
                  </pre>
                </div>
              </motion.div>
            )}

            {activeModule === 2 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mb-2">
                  React Web Projesini Capacitor İle Mobil Sarmalama
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Bu yöntem sayesinde, mevcut SafeRoute kodunuzun tek bir satırını bile değiştirmeden; kamerayı, GPS'i ve yerel hızı tam uyumlu olarak Android (.apk) projesine entegre edebilirsiniz.
                </p>

                <div className="space-y-3 mb-6">
                  {ROADMAP_STEPS.filter(step => step.module === 2).map(step => (
                    <div 
                      key={step.id}
                      onClick={() => toggleStep(step.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex gap-3 ${completedSteps.includes(step.id) ? 'bg-slate-900/60 border-emerald-500/20' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'}`}
                    >
                      <div className="mt-0.5">
                        {completedSteps.includes(step.id) ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <Check size={12} className="stroke-[3.5px]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center"></div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${completedSteps.includes(step.id) ? 'text-slate-350 line-through' : 'text-white'}`}>
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="glass p-4 rounded-xl border border-slate-800 font-mono text-[11px] mb-6">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-3.5 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                    <span className="flex items-center gap-1.5"><Terminal size={12} className="text-cyan-400" /> Capacitor Entegrasyon Komutları</span>
                    <span>npm / npx</span>
                  </div>
                  <pre className="text-cyan-400 overflow-x-auto p-1 leading-relaxed">
{`# 1. Bağımlılıkları ve Android paketini kurun
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Capacitor yapılandırmasını ilklendirin
npx cap init SafeRoute com.saferoute.app --web-dir=dist

# 3. React projesini build edip Android klasörü oluşturun
npm run build
npx cap add android

# 4. Projeyi Android Studio ile derleyip emülatörde açın
npx cap open android`}
                  </pre>
                </div>
              </motion.div>
            )}

            {activeModule === 3 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mb-2">
                  UI/UX Mobil Adaptasyon & Touch Target Standartları
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Mobil ekrandaki kullanım deneyimi web tarayıcısından farklıdır. Kullanıcıların parmak ucuyla butonlara basma zorluğunu gidermek için dokunma alanı (touch targets), durum çubuğu taşma payı (notch) ve esnek layout standartları ayarlanmalıdır.
                </p>

                <div className="space-y-3 mb-6">
                  {ROADMAP_STEPS.filter(step => step.module === 3).map(step => (
                    <div 
                      key={step.id}
                      onClick={() => toggleStep(step.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex gap-3 ${completedSteps.includes(step.id) ? 'bg-slate-900/60 border-emerald-500/20' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'}`}
                    >
                      <div className="mt-0.5">
                        {completedSteps.includes(step.id) ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <Check size={12} className="stroke-[3.5px]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center"></div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${completedSteps.includes(step.id) ? 'text-slate-350 line-through' : 'text-white'}`}>
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-850 space-y-2.5">
                  <h5 className="text-xs font-bold text-white flex items-center gap-1.5"><Info size={12} className="text-cyan-400" /> Kritik Mobil Kurallar:</h5>
                  <ul className="text-[10.5px] text-slate-400 space-y-1.5 list-disc pl-4 font-medium">
                    <li><strong className="text-slate-250">Minimum 44px kuralı:</strong> Her tıklanabilir butonun mobil dokunma alanı 44px x 44px ebatından ufak olmamalıdır.</li>
                    <li><strong className="text-slate-250">Aşırı Sıkışıklık:</strong> Yan yana duran butonlar arasına 8px-12px boşluk konulmalıdır.</li>
                    <li><strong className="text-slate-250">Notch / Safe Area:</strong> Kavisli modern ekranlarda içeriklerin en üstten taşmaması için <code className="bg-slate-800 px-1 py-0.5 rounded text-cyan-400">pt-10</code> veya yerel güvenli bar boşlukları bırakılmalıdır. (Haritadaki simülatörde bu boşluk otomatik verilmiştir).</li>
                  </ul>
                </div>
              </motion.div>
            )}

            {activeModule === 4 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mb-2">
                  Mobil Yerel Donanım ve GPS API Entegrasyonu
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Uygulamanın çalıştırılması mobil cihazda gerçek bir deneyime dönüşürken; cihaz donanım özellikleri (GPS Alıcısı, Bildirim Motorları, Yerel Telefon Çeviricisi ve Kişiler Listesi) sarmalanıp kodlanır.
                </p>

                <div className="space-y-3 mb-6">
                  {ROADMAP_STEPS.filter(step => step.module === 4).map(step => (
                    <div 
                      key={step.id}
                      onClick={() => toggleStep(step.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex gap-3 ${completedSteps.includes(step.id) ? 'bg-slate-900/60 border-emerald-500/20' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'}`}
                    >
                      <div className="mt-0.5">
                        {completedSteps.includes(step.id) ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <Check size={12} className="stroke-[3.5px]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center"></div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${completedSteps.includes(step.id) ? 'text-slate-350 line-through' : 'text-white'}`}>
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="glass p-4 rounded-xl border border-slate-800 font-mono text-[11px] mb-6">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-3.5 text-slate-400 font-bold uppercase tracking-wider text-[9px]">
                    <span className="flex items-center gap-1.5"><FileCode size={12} className="text-cyan-400" /> AndroidManifest.xml Konum Yetkilendirmeleri</span>
                    <span>Android XML</span>
                  </div>
                  <pre className="text-cyan-400 overflow-x-auto p-1 leading-relaxed">
{`<!-- android/app/src/main/AndroidManifest.xml içerisine ekleyin -->
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-feature android:name="android.hardware.location.gps" />

<!-- Acil durum SMS atma yetkilendirmesi -->
<uses-permission android:name="android.permission.SEND_SMS" />`}
                  </pre>
                </div>
              </motion.div>
            )}

            {activeModule === 5 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display mb-2">
                  Derleme, Sürüm İmzası & Google Play\'de Yayınlama
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed mb-6">
                  Süreç sonunda imzalayarak dışa aktaracağınız .aab (Android App Bundle) dosyası Google Play Mağazasında yayınlamak için resmi üründür.
                </p>

                <div className="space-y-3 mb-6">
                  {ROADMAP_STEPS.filter(step => step.module === 5).map(step => (
                    <div 
                      key={step.id}
                      onClick={() => toggleStep(step.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex gap-3 ${completedSteps.includes(step.id) ? 'bg-slate-900/60 border-emerald-500/20' : 'bg-slate-900/20 border-slate-900 hover:border-slate-800'}`}
                    >
                      <div className="mt-0.5">
                        {completedSteps.includes(step.id) ? (
                          <div className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                            <Check size={12} className="stroke-[3.5px]" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center"></div>
                        )}
                      </div>
                      <div>
                        <h4 className={`text-xs font-bold ${completedSteps.includes(step.id) ? 'text-slate-350 line-through' : 'text-white'}`}>
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-850">
                  <h5 className="text-xs font-bold text-white mb-2 flex items-center gap-1.5"><Award size={12} className="text-cyan-400" /> Tebrikler Uygulama Yayına Hazır!</h5>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                    Capacitor projenizi tamamladıktan sonra Android Studio menüsünden <strong>Build &gt; Generate Signed Bundle / APK...</strong> adımını takip ederek "Release" (Yayılım) tipinde bir dışa aktarma alın. İmzalı anahtar dosyasını (.jks) hiçbir zaman kaybetmeyin, sonraki güncellemeleriniz için de aynı anahtar şifresi gerekecektir!
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          <div className="mt-8 pt-4 border-t border-slate-900 flex justify-between items-center bg-slate-950/20">
            <div className="text-[11px] text-slate-400 font-bold">
              Tamamlanan Gorev: {completedSteps.length} / {ROADMAP_STEPS.length}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setActiveModule(prev => Math.max(1, prev - 1))}
                disabled={activeModule === 1}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Geri
              </button>
              <button 
                onClick={() => setActiveModule(prev => Math.min(5, prev + 1))}
                disabled={activeModule === 5}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black rounded-xl transition-all cursor-pointer"
              >
                İleri Modül
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Interactive Smartphone Live Simulator with SafeRoute App Inside (col-span-4) */}
        <aside className="col-span-12 md:col-span-4 p-4 lg:p-6 bg-slate-900/10 flex flex-col items-center justify-start overflow-y-auto">
          
          <div className="text-[10px] uppercase tracking-widest text-slate-400 font-extrabold mb-3">CANLI SİMÜLATÖR YAPISI</div>

          {/* Smartphone Hardware Frame Chassis */}
          <div className="relative w-full max-w-[320px] h-[640px] bg-slate-950 rounded-[44px] border-[6px] border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden phone-shell-container">
            
            {/* Simulation device status notification bar */}
            <div className="absolute top-0 inset-x-0 h-9 bg-slate-950/40 backdrop-blur-md z-40 flex items-center justify-between px-5 text-[9px] font-semibold text-slate-400 pointer-events-none select-none">
              <span>{currentTimeStr}</span>
              {/* Dynamic speaker ear notch */}
              <div className="w-18 h-4.5 bg-slate-950 rounded-b-xl mx-auto absolute top-0 left-1/2 -translate-x-1/2 flex items-center justify-center">
                <span className="w-6 h-0.5 bg-zinc-800 rounded-full"></span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-mono text-[8px]">%98</span>
                <span className="text-[8px]">LTE</span>
              </div>
            </div>

            {/* Simulated Live Viewport Area */}
            <div className="flex-1 flex flex-col pt-8 relative bg-[#f8fafc] text-slate-950 overflow-hidden select-none">
              <AnimatePresence mode="wait">
                
                {/* 1. LOGIN SCREEN SIMULATED */}
                {currentScreen === 'login' && (
                  <motion.div 
                    key="sim-login"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, x: -30 }}
                    className="flex-1 flex flex-col justify-between p-4 bg-gradient-to-b from-[#f3f6fa] to-[#e4ebf5]"
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-6 mt-1 text-slate-900">
                        <Shield size={16} className="text-[#0b419c] fill-[#0b419c]/10" />
                        <span className="text-sm font-black tracking-tight text-[#0b419c]">SafeRoute</span>
                      </div>

                      <div className="text-center mb-6">
                        <h2 className="text-base font-black text-slate-800 tracking-tight">Hoş Geldiniz</h2>
                        <p className="text-[9px] text-slate-400 mt-0.5">Güvenli seyahatin akıllı rehber haritası.</p>
                      </div>

                      <div className="bg-white/80 border border-white rounded-2xl p-4 shadow-sm backdrop-blur-sm">
                        <div className="flex bg-slate-100 p-0.5 rounded-full mb-4">
                          <button 
                            onClick={() => setLoginTab('giris')}
                            className={`flex-1 py-1.5 text-[10px] font-bold rounded-full transition-all cursor-pointer ${loginTab === 'giris' ? 'bg-[#0b419c] text-white shadow-xs' : 'text-slate-500'}`}
                          >
                            Giriş Yap
                          </button>
                          <button 
                            onClick={() => setLoginTab('kayit')}
                            className={`flex-1 py-1.5 text-[10px] font-bold rounded-full transition-all cursor-pointer ${loginTab === 'kayit' ? 'bg-[#0b419c] text-white shadow-xs' : 'text-slate-500'}`}
                          >
                            Kayıt Ol
                          </button>
                        </div>

                        {loginTab === 'kayit' && (
                          <div className="relative border border-slate-200 focus-within:border-[#0b419c] rounded-lg px-2.5 py-1 bg-white/80 transition-all mb-3">
                            <label className="absolute -top-1.5 left-2 bg-white px-1 text-[8px] font-bold text-[#0b419c] tracking-wide rounded">Ad Soyad</label>
                            <input 
                              type="text" 
                              value={userName} 
                              onChange={(e) => setUserName(e.target.value)}
                              placeholder="Aslı Şen" 
                              className="w-full bg-transparent text-[11px] text-slate-800 focus:outline-none pt-0.5"
                            />
                          </div>
                        )}

                        <div className="relative border border-slate-200 focus-within:border-[#0b419c] rounded-lg px-2.5 py-1.5 bg-white/80 transition-all">
                          <label className="absolute -top-1.5 left-2 bg-white px-1 text-[8px] font-bold text-[#0b419c] tracking-wide rounded">Telefon Numarası</label>
                          <div className="flex items-center mt-0.5">
                            <span className="text-slate-700 font-bold text-[11px] pr-1 border-r border-slate-200 mr-1.5">+90</span>
                            <input 
                              type="tel" 
                              maxLength={10} 
                              value={phoneNumber}
                              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                              placeholder="532 123 4567" 
                              className="w-full bg-transparent text-[11px] text-slate-850 tracking-wider placeholder-slate-400 focus:outline-none"
                            />
                          </div>
                        </div>

                        {authErrorAlert && (
                          <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[9px] text-amber-900 leading-normal space-y-1.5 shadow-xs">
                            <div className="font-bold flex items-center gap-1 text-amber-950 text-left">
                              <AlertOctagon size={11} className="text-amber-700 inline-block align-middle" />
                              <span>Firebase Erişim Hatası</span>
                            </div>
                            <p className="text-left">{authErrorAlert}</p>
                            <button
                              onClick={handleStartSimulatedGuestMode}
                              className="w-full mt-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-1.5 px-2 rounded-lg text-[9px] cursor-pointer shadow-xs active:scale-[0.98] transition-all"
                            >
                              ⚡ Simülasyon / Misafir Modu ile Devam Et
                            </button>
                          </div>
                        )}

                        <button 
                          onClick={handleLoginSubmit}
                          className="w-full mt-4 bg-[#0b419c] hover:bg-[#09357d] text-white py-2.5 rounded-full font-bold text-[10.5px] flex items-center justify-center gap-1 shadow-sm transition-all cursor-pointer"
                        >
                          Devam Et <ArrowRight size={12} />
                        </button>
                      </div>
                    </div>

                    <div className="text-center mt-2.5">
                      <button 
                        onClick={handleThirdPartySignIn}
                        className="text-[9px] text-[#0b419c] font-black underline cursor-pointer"
                      >
                        Hızlı Keşif (Google ile Giriş)
                      </button>
                      <p className="text-[8px] text-slate-400 mt-1 max-w-[200px] mx-auto leading-normal">
                        Simülasyon durumunu test etmek için hemen Giriş yapabilirsiniz.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* 2. MAP SIMULATOR SCREEN */}
                {currentScreen === 'map' && (
                  <motion.div 
                    key="sim-map"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col justify-between overflow-hidden relative"
                  >
                    {/* Header top bar */}
                    <div className="absolute top-2.5 inset-x-2.5 flex justify-between items-center z-30">
                      <button 
                        onClick={handleSignOut}
                        className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow text-slate-700 cursor-pointer"
                      >
                        <LogOut size={13} />
                      </button>
                      <div className="flex items-center gap-1 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full shadow text-[10px] font-bold text-slate-800 border border-slate-100">
                        <Shield size={11} className="text-[#0b419c]" /> SafeRoute
                      </div>
                      <button 
                        onClick={() => setCurrentScreen('profile')}
                        className="w-8 h-8 bg-[#0b419c]/10 text-slate-900 border border-[#0b419c]/20 shadow-md rounded-full flex items-center justify-center text-sm font-bold cursor-pointer transition-all hover:scale-105"
                      >
                        {selectedAvatarEmoji}
                      </button>
                    </div>

                    {/* Simulation Map Stage Grid Canvas */}
                    <div className="relative w-full h-[45%] flex-shrink-0 bg-slate-200">
                      <CanvasMap 
                        selectedRouteId={selectedRoute.id} 
                        routes={routes} 
                        userQuery={userQuery} 
                        onSelectDestination={(label, rId) => {
                          setUserQuery(label);
                          if (rId) {
                            const found = routes.find(r => r.id === rId);
                            if (found) {
                              setSelectedRoute(found);
                            }
                          }
                        }}
                      />
                    </div>

                    {/* Walk simulation alert in viewport */}
                    {isNavigating && (
                      <div className="bg-emerald-600 text-white px-3 py-1 flex items-center justify-between text-[9px] font-semibold animate-pulse z-20">
                        <span className="flex items-center gap-1 leading-none">
                          <span className="inline-block w-1.5 h-1.5 bg-white rounded-full animate-bounce"></span>
                          GPS Takibi: %{navigationProgress}
                        </span>
                        <span className="font-mono bg-emerald-800/60 px-1 py-0.2 rounded">Canlı</span>
                      </div>
                    )}

                    {/* Action Card Base */}
                    <div className="bg-white rounded-t-3xl p-3.5 flex-1 flex flex-col justify-between z-20 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] border-t border-slate-100 overflow-hidden">
                      <div className="flex flex-col flex-1 overflow-hidden">
                        
                        {/* Interactive dynamic searching input */}
                        <div className="relative mb-2 flex-shrink-0">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={11} />
                          <input 
                            type="text" 
                            value={userQuery}
                            onChange={(e) => setUserQuery(e.target.value)}
                            placeholder="Gidilecek konum? (Örn: Okul, Sahil)" 
                            className="w-full bg-slate-100 text-[10px] pl-8 pr-8 py-2 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0b419c]/20 font-bold text-slate-800 transition-all placeholder:text-slate-400"
                          />
                          {userQuery && (
                            <button onClick={() => setUserQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer font-bold">
                              <X size={11} />
                            </button>
                          )}
                        </div>

                        {/* Hızlı Konum Seçenekleri */}
                        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2 scrollbar-none flex-shrink-0">
                          {[
                            { label: 'Sahil', query: 'Moda Sahili', icon: '🌊', routeId: 'route-1' },
                            { label: 'Okul', query: 'Okul', icon: '🏫', routeId: 'route-2' },
                            { label: 'Ev', query: 'Ev', icon: '🏠', routeId: 'route-2' },
                            { label: 'Ofis', query: 'Ofis', icon: '🏢', routeId: 'route-3' },
                            { label: 'Hastane', query: 'Hastane', icon: '🏥', routeId: 'route-3' }
                          ].map(chip => {
                            const isQueryActive = userQuery.toLowerCase().includes(chip.label.toLowerCase());
                            return (
                              <button
                                key={chip.label}
                                onClick={() => {
                                  setUserQuery(chip.query);
                                  const r = routes.find(rt => rt.id === chip.routeId);
                                  if (r) {
                                    setSelectedRoute(r);
                                  }
                                }}
                                className={`px-2 py-0.5 text-[9px] font-bold rounded-lg border transition-all flex items-center gap-1 cursor-pointer flex-shrink-0 ${
                                  isQueryActive
                                    ? 'bg-blue-100 border-blue-300 text-[#0b419c] shadow-3xs'
                                    : 'bg-slate-100 border-slate-200 text-slate-650 hover:bg-slate-200/65'
                                }`}
                              >
                                <span>{chip.icon}</span>
                                <span>{chip.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Routes simulated list container */}
                        <div className="space-y-1.5 flex-1 overflow-y-auto pr-0.5">
                          {filteredRoutes.length > 0 ? (
                            filteredRoutes.map(rt => {
                              const isSel = selectedRoute.id === rt.id;
                              return (
                                <div
                                  key={rt.id}
                                  onClick={() => {
                                    setSelectedRoute(rt);
                                    setCurrentScreen('details');
                                  }}
                                  className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${isSel ? 'bg-blue-50 border-blue-200 shadow-3xs' : 'bg-slate-50 border-slate-100 hover:bg-slate-100/50'}`}
                                >
                                  <div>
                                    <h4 className="text-[10px] font-black text-slate-800 leading-normal">{rt.name}</h4>
                                    <p className="text-[8px] text-slate-400 line-clamp-1 mt-0.5">{rt.desc}</p>
                                  </div>
                                  <span className="text-[10px] font-black text-slate-700 pl-1">{rt.time}</span>
                                </div>
                              );
                            })
                          ) : (
                            <div className="p-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl my-2">
                              <p className="text-[10px] text-slate-500 font-bold">🔍 Eşleşen güvenli rota bulunamadı.</p>
                              <p className="text-[8px] text-slate-400 mt-1">Haritadaki simgelere dokunabilir veya yukarıdaki Hızlı Konum butonlarını deneyebilirsiniz.</p>
                              <button 
                                onClick={() => setUserQuery('')}
                                className="mt-2.5 px-3 py-1 bg-[#0b419c] text-white text-[8px] font-extrabold rounded-full cursor-pointer hover:bg-blue-800 transition-all font-sans"
                              >
                                Aramayı Temizle
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Simulator Bottom Menu Bar */}
                      <div className="flex justify-between items-center border-t border-slate-100 pt-2 text-center mt-1.5 flex-shrink-0">
                        <button onClick={() => setCurrentScreen('map')} className="flex-1 text-[#0b419c] flex flex-col items-center gap-0.5 cursor-pointer">
                          <MapIcon size={14} className="stroke-[2.5]" />
                          <span className="text-[8px] font-black">Harita</span>
                        </button>
                        <button onClick={() => setCurrentScreen('routesList')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                          <RouteIcon size={14} />
                          <span className="text-[8px] font-bold">Rotalar</span>
                        </button>
                        <button onClick={playSOSSystems} className="flex-1 text-red-500 hover:text-red-650 flex flex-col items-center gap-0.5 cursor-pointer animate-pulse">
                          <AlertOctagon size={14} className="stroke-[2.5]" />
                          <span className="text-[8px] font-black uppercase">ACİL S.O.S</span>
                        </button>
                        <button onClick={() => setCurrentScreen('profile')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                          <User size={14} />
                          <span className="text-[8px] font-bold">Profil</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* 3. SIMULATED ROUTE DETAILS SCREEN */}
                {currentScreen === 'details' && (
                  <motion.div 
                    key="sim-details"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    className="flex-1 flex flex-col justify-between p-4 bg-gradient-to-b from-[#f3f6fa] to-[#e4ebf5]"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3 text-slate-800">
                        <button onClick={() => setCurrentScreen('map')} className="p-1.5 bg-white rounded-full shadow-3xs cursor-pointer">
                          <X size={12} />
                        </button>
                        <span className="text-[10px] font-black text-slate-800 flex items-center gap-1">
                          <Shield size={11} className="text-[#0b419c]" /> Puan Kartı
                        </span>
                        <button onClick={handleToggleBookmarkInDetails} className="p-1.5 bg-white rounded-full shadow-3xs cursor-pointer text-amber-500">
                          <Bookmark size={12} className={selectedRoute.isBookmarked ? 'fill-amber-500' : ''} />
                        </button>
                      </div>

                      {/* Card layout metrics */}
                      <div className="bg-slate-900 rounded-2xl p-3 text-white shadow-md relative overflow-hidden mb-3">
                        <div className="absolute inset-0 bg-gradient-to-tr from-[#0b419c] to-indigo-950/40 z-0"></div>
                        <div className="relative z-10 flex justify-between items-center mb-1">
                          <span className="text-[8px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded-full uppercase">
                            %{selectedRoute.lightFrequencies} Aydınlık
                          </span>
                          <span className="text-[9px] font-black text-blue-200 font-mono">{selectedRoute.distance}</span>
                        </div>
                        <h4 className="relative z-10 text-xs font-black tracking-tight leading-tight mb-1">{selectedRoute.name}</h4>
                        <p className="relative z-10 text-[8px] text-slate-300 leading-normal line-clamp-2">{selectedRoute.desc}</p>
                      </div>

                      {/* Ratings checklist bars */}
                      <div className="bg-white/80 border border-white rounded-xl p-3 shadow-3xs mb-2.5">
                        <div className="flex justify-between text-[9px] font-bold text-slate-700 mb-1">
                          <span>Aydınlık Puanı</span>
                          <span>{selectedRoute.illuminationScore} / 10</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full" style={{ width: `${selectedRoute.illuminationScore * 10}%` }}></div>
                        </div>

                        <div className="flex justify-between text-[9px] font-bold text-slate-700 mt-2.5 mb-11">
                          <span>Yoğunluk (Kalabalık)</span>
                          <span>{selectedRoute.crowdScore} / 10</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                          <div className="bg-[#0b419c] h-full" style={{ width: `${selectedRoute.crowdScore * 10}%` }}></div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mb-3">
                        {['☀️ Aydınlatmalı', '👥 Kalabalık', '📹 Mobesalı'].map(ch => (
                          <span key={ch} className="text-[8px] font-bold bg-white text-slate-600 px-2 py-0.5 rounded border border-slate-200">{ch}</span>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 items-center">
                      <button 
                        onClick={() => {
                          setIsNavigating(!isNavigating);
                          setCurrentScreen('map');
                        }}
                        className={`flex-1 py-2.5 rounded-xl font-bold text-[10px] flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer ${isNavigating ? 'bg-red-650 text-white' : 'bg-[#0b419c] text-white hover:bg-[#09357d]'}`}
                      >
                        <Compass size={12} className={isNavigating ? 'animate-spin' : ''} />
                        <span>{isNavigating ? 'Takibi Bitir' : 'Takibi Başlat'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* 4. SAVED ROUTES LIST SIMULATED */}
                {currentScreen === 'routesList' && (
                  <motion.div 
                    key="sim-routes"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    className="flex-1 flex flex-col justify-between bg-slate-50 p-4 pt-10 overflow-y-auto"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs font-black text-slate-800 flex items-center gap-1.5"><RouteIcon size={14} className="text-[#0b419c]" /> Rotalarım</span>
                        <button 
                          onClick={() => setShowAddRouteForm(!showAddRouteForm)}
                          className="text-[8px] bg-[#0b419c] text-white px-2 py-1 rounded font-bold cursor-pointer"
                        >
                          + Ekle
                        </button>
                      </div>

                      {showAddRouteForm && (
                        <div className="mb-3 p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                          <input 
                            type="text" 
                            value={newRouteName}
                            onChange={(e) => setNewRouteName(e.target.value)}
                            placeholder="Örn: Ev - Ofis Yolu" 
                            className="w-full bg-slate-50 text-[10px] p-2 rounded-lg focus:outline-none border border-slate-100 font-bold"
                          />
                          <button 
                            onClick={handleSaveCustomRoute}
                            className="w-full bg-emerald-600 text-white text-[9px] py-1.5 rounded-lg font-bold cursor-pointer"
                          >
                            Kaydet
                          </button>
                        </div>
                      )}

                      <div className="space-y-2">
                        {routes.map(r => (
                          <div 
                            key={r.id}
                            onClick={() => {
                              setSelectedRoute(r);
                              setCurrentScreen('details');
                            }}
                            className="p-3 bg-white border border-slate-100 rounded-xl shadow-3xs cursor-pointer flex justify-between items-center hover:bg-slate-50 transition-colors"
                          >
                            <div className="max-w-[190px]">
                              <span className="text-[10px] font-black text-slate-800 block line-clamp-1">{r.name}</span>
                              <span className="text-[8px] text-slate-400 block line-clamp-1 mt-0.5">{r.desc}</span>
                            </div>
                            <ChevronRight size={12} className="text-slate-300" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-100 pt-2 text-center mt-3 flex-shrink-0">
                      <button onClick={() => setCurrentScreen('map')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                        <MapIcon size={14} />
                        <span className="text-[8px] font-bold">Harita</span>
                      </button>
                      <button onClick={() => setCurrentScreen('routesList')} className="flex-1 text-[#0b419c] flex flex-col items-center gap-0.5 cursor-pointer">
                        <RouteIcon size={14} className="stroke-[2.5]" />
                        <span className="text-[8px] font-black">Rotalar</span>
                      </button>
                      <button onClick={playSOSSystems} className="flex-1 text-red-500 flex flex-col items-center gap-0.5 cursor-pointer">
                        <AlertOctagon size={14} />
                        <span className="text-[8px] font-bold uppercase">SOS</span>
                      </button>
                      <button onClick={() => setCurrentScreen('profile')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                        <User size={14} />
                        <span className="text-[8px] font-bold">Profil</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* 5. USER PROFILE SCREEN SIMULATED */}
                {currentScreen === 'profile' && (
                  <motion.div 
                    key="sim-profile"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    className="flex-1 flex flex-col justify-between bg-slate-50 p-3.5 pt-9 overflow-y-auto scrollbar-thin"
                  >
                    <div className="space-y-3 pb-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5"><User size={13} className="text-[#0b419c]" /> Profil Ayarları</h3>
                        <span className="text-[8px] bg-blue-100 text-[#0b419c] font-black px-1.5 py-0.5 rounded-md uppercase">V2.8 Aktif</span>
                      </div>

                      {/* Prominent Firebase Save / Cloud Synchronize Button */}
                      <button 
                        onClick={handleSaveUserProfile}
                        className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-650 text-white text-[9px] font-black py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
                      >
                        <CheckCircle2 size={11} className="text-white" />
                        Değişiklikleri Buluta Kaydet (Firestore) ☁️
                      </button>
                      
                      {/* Avatar & Name Info Panel */}
                      <div className="bg-white p-3 rounded-2xl text-center shadow-3xs border border-slate-100/80">
                        <div className="w-14 h-14 bg-gradient-to-tr from-[#0b419c]/10 to-indigo-600/15 text-white rounded-full flex items-center justify-center text-2xl mx-auto mb-2 border-2 border-blue-150 shadow-2xs relative">
                          <span>{selectedAvatarEmoji}</span>
                          <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[8px] rounded-full flex items-center justify-center font-black border-2 border-white shadow-3xs">✓</span>
                        </div>

                        <div className="mb-2">
                          <label className="text-[7.5px] uppercase font-bold text-slate-400 block mb-0.5">Kullanıcı Adı</label>
                          <input 
                            type="text" 
                            value={userName} 
                            onChange={(e) => setUserName(e.target.value)}
                            className="text-center font-black text-slate-800 text-[11px] w-full bg-slate-50 py-1 px-2 rounded-lg border border-transparent focus:border-slate-250 focus:bg-white focus:outline-none transition-all"
                          />
                        </div>

                        {/* Avatar Gallery Selector Carousel */}
                        <div className="mt-1.5 border-t border-slate-100 pt-2">
                          <label className="text-[7.5px] uppercase font-black text-slate-400 block mb-1">Avatar Simgesi Değiştir</label>
                          <div className="flex gap-1 justify-center py-1 flex-wrap">
                            {['👩‍💼', '🙋‍♀️', '🙋‍♂️', '👤', '🛡️', '🐕', '🦖', '⚡'].map(av => (
                              <button
                                key={av}
                                onClick={() => setSelectedAvatarEmoji(av)}
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] transition-all border ${selectedAvatarEmoji === av ? 'bg-[#0b419c]/10 border-[#0b419c] scale-110 shadow-3xs' : 'bg-slate-50 border-slate-150 hover:bg-slate-100'}`}
                              >
                                {av}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Emergency Responder Medical Card */}
                      <div className="bg-gradient-to-br from-red-50 to-pink-50/50 p-3 rounded-2xl shadow-3xs border border-red-100 space-y-2">
                        <h4 className="text-[9px] font-black text-red-700 uppercase tracking-wider flex items-center gap-1">🚨 İlkyardım & Tıbbi Kimlik</h4>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[7.5px] text-slate-400 font-bold block">Yaş</label>
                            <input 
                              type="number" 
                              value={userAge} 
                              onChange={(e) => setUserAge(e.target.value)}
                              className="w-full bg-white border border-red-150 px-2 py-1 rounded-lg text-[10px] font-extrabold text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-400" 
                            />
                          </div>
                          <div>
                            <label className="text-[7.5px] text-slate-400 font-bold block">Kan Grubu</label>
                            <select 
                              value={userBloodType} 
                              onChange={(e) => setUserBloodType(e.target.value)}
                              className="w-full bg-white border border-red-150 px-1 py-1 rounded-lg text-[10px] font-extrabold text-slate-800 focus:outline-none"
                            >
                              {['A Rh+', 'A Rh-', 'B Rh+', 'B Rh-', 'AB Rh+', 'AB Rh-', '0 Rh+', '0 Rh-'].map(bt => (
                                <option key={bt} value={bt}>{bt}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="text-[7.5px] text-slate-400 font-bold block">Kronik Rahatsızlıklar / Notlar</label>
                          <input 
                            type="text" 
                            value={userMedicalNotes} 
                            onChange={(e) => setUserMedicalNotes(e.target.value)}
                            className="w-full bg-white border border-red-150 px-2 py-1 rounded-lg text-[9px] font-semibold text-slate-800 focus:outline-none" 
                            placeholder="Alerjiler, astım vb."
                          />
                        </div>
                        <p className="text-[7px] text-red-500 font-bold mt-1 leading-normal">
                          * Bu bilgiler olası acil kurtarma ve ambulans ekiplerine kilit ekranında gösterilecektir.
                        </p>
                      </div>

                      {/* Saved Places Addresses card */}
                      <div className="bg-white p-3 rounded-2xl shadow-3xs border border-slate-100 space-y-2">
                        <h4 className="text-[9px] font-black text-slate-650 uppercase tracking-wider flex items-center gap-1"><Home size={11} className="text-[#0b419c]" /> Kayıtlı Sabit Konumlarım</h4>
                        
                        <div className="space-y-1.5 text-left">
                          <div>
                            <label className="text-[7.5px] font-bold text-slate-400 block">🏠 Ev Adresi</label>
                            <input 
                              type="text" 
                              value={homeAddress} 
                              onChange={(e) => setHomeAddress(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-150 p-1.5 rounded-lg text-[9px] font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-[#0b419c]/40 transition-all" 
                            />
                          </div>
                          
                          <div>
                            <label className="text-[7.5px] font-bold text-slate-400 block">🏢 İş / Ofis Adresi</label>
                            <input 
                              type="text" 
                              value={workAddress} 
                              onChange={(e) => setWorkAddress(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-150 p-1.5 rounded-lg text-[9px] font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-[#0b419c]/40 transition-all" 
                            />
                          </div>

                          <div>
                            <label className="text-[7.5px] font-bold text-slate-400 block">🏫 Okul / Kampüs Adresi</label>
                            <input 
                              type="text" 
                              value={schoolAddress} 
                              onChange={(e) => setSchoolAddress(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-150 p-1.5 rounded-lg text-[9px] font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-[#0b419c]/40 transition-all" 
                            />
                          </div>
                        </div>
                      </div>

                      {/* Customized SOS Message Template Card */}
                      <div className="bg-white p-3 rounded-2xl shadow-3xs border border-slate-100 space-y-2">
                        <div className="flex justify-between items-center">
                          <h4 className="text-[9px] font-black text-slate-650 uppercase tracking-wider flex items-center gap-1"><MessageSquare size={11} className="text-red-500" /> Acil Durum SMS Şablonu</h4>
                          <span className="text-[7.5px] text-slate-400 font-bold">{customSosMessage.length} Karakter</span>
                        </div>
                        <textarea 
                          rows={3}
                          value={customSosMessage} 
                          onChange={(e) => setCustomSosMessage(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-150 p-2 rounded-lg text-[9px] font-bold text-slate-755 focus:outline-none focus:bg-white focus:border-red-300 transition-all resize-none leading-relaxed" 
                        />
                        <p className="text-[7px] text-slate-400 leading-normal font-medium">
                          * SOS butonu tetiklendiğinde yukarıdaki mesaj listelenen tüm güvenilir kişilerin telefonlarına SMS olarak otomatik yollanır.
                        </p>
                      </div>

                      {/* Device hardware and general preferences options toggles */}
                      <div className="bg-white p-3 rounded-2xl shadow-3xs border border-slate-100 space-y-2.5">
                        <h4 className="text-[9px] font-black text-slate-650 uppercase tracking-wider flex items-center gap-1"><Settings size={11} className="text-cyan-500" /> Donanım & Güvenlik Tercihleri</h4>
                        
                        {/* Countdown selector step */}
                        <div className="flex justify-between items-center bg-slate-50 p-1.5 rounded-xl border border-slate-100">
                          <span className="text-[9px] font-bold text-slate-700">⏱️ SOS Başlama Gecikmesi</span>
                          <div className="flex gap-1">
                            {[3, 5, 10].map(sec => (
                              <button
                                key={sec}
                                onClick={() => setDefaultSosTimer(sec)}
                                className={`px-2 py-0.5 text-[8.5px] font-black rounded ${defaultSosTimer === sec ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-650 hover:bg-slate-300'}`}
                              >
                                {sec}sn
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Siren Toggle Switch */}
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-[9px] font-bold text-slate-755">🔊 SOS Sırasında Siren Sesi Çal</span>
                          <button 
                            onClick={() => setSirenOnSos(!sirenOnSos)}
                            className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${sirenOnSos ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                          >
                            <span className="w-3.5 h-3.5 bg-white rounded-full shadow-3xs"></span>
                          </button>
                        </div>

                        {/* Battery status Toggle Switch */}
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-[9px] font-bold text-slate-755">🔋 Pil Seviyesini Konuma Ekle</span>
                          <button 
                            onClick={() => setShareBatteryPct(!shareBatteryPct)}
                            className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${shareBatteryPct ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                          >
                            <span className="w-3.5 h-3.5 bg-white rounded-full shadow-3xs"></span>
                          </button>
                        </div>

                        {/* Privacy Toggle Switch */}
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-[9px] font-bold text-slate-755">🔒 Gizli Mod (Konumu Sadece Haritaya Ver)</span>
                          <button 
                            onClick={() => setPrivacyMode(!privacyMode)}
                            className={`w-8 h-4.5 rounded-full flex items-center p-0.5 transition-colors ${privacyMode ? 'bg-[#0b419c] justify-end' : 'bg-slate-300 justify-start'}`}
                          >
                            <span className="w-3.5 h-3.5 bg-white rounded-full shadow-3xs"></span>
                          </button>
                        </div>
                      </div>

                      {/* Sticky preferences cloud sync check */}
                      <button 
                        onClick={handleSaveUserProfile}
                        className="w-full bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-650 text-white text-[9px] font-black py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
                      >
                        <CheckCircle2 size={11} className="text-white" />
                        Tercihleri Buluta Kaydet (Firestore) ☁️
                      </button>

                      {/* Dynamic emergency contacts manager inside Profile */}
                      <div className="bg-white p-3 rounded-2xl shadow-3xs border border-slate-100 space-y-2">
                        <div className="flex justify-between items-center">
                          <h4 className="text-[9px] font-black text-slate-650 uppercase tracking-wider flex items-center gap-1">👥 Güvenilir Kişileri Yönet ({contacts.length})</h4>
                          <button 
                            onClick={() => setShowAddContact(!showAddContact)}
                            className="bg-slate-100 text-[#0b419c] hover:bg-slate-200 border border-slate-250 px-1.5 py-0.5 text-[8px] font-bold rounded-lg transition-colors"
                          >
                            {showAddContact ? 'Formu Kapat' : '+ Yeni Ekle'}
                          </button>
                        </div>

                        {/* Inline Contact Insertion Form */}
                        {showAddContact && (
                          <div className="p-2.5 bg-slate-50 border border-slate-205 rounded-xl space-y-1.5 text-left mb-2.5">
                            <div>
                              <label className="text-[7.5px] font-black text-slate-400 block">Kişi Adı Soyadı</label>
                              <input 
                                type="text" 
                                value={newContactName}
                                onChange={(e) => setNewContactName(e.target.value)}
                                placeholder="Örn: Mehmet Şen (Babam)" 
                                className="w-full bg-white text-[9.5px] p-1.5 rounded border border-slate-200 font-bold focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[7.5px] font-black text-slate-400 block">Telefon Numarası</label>
                              <input 
                                type="tel" 
                                value={newContactPhone}
                                onChange={(e) => setNewContactPhone(e.target.value)}
                                placeholder="Örn: 0532 999 8877" 
                                className="w-full bg-white text-[9.5px] p-1.5 rounded border border-slate-200 font-mono tracking-wider focus:outline-none"
                              />
                            </div>
                            <button 
                              onClick={handleAddContactSubmit}
                              className="w-full bg-[#0b419c] text-white text-[8.5px] py-1 rounded font-black cursor-pointer shadow-3xs"
                            >
                              Kişiyi Kaydet ve Aktivasyon SMS Gönder
                            </button>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          {contacts.map(c => (
                            <div key={c.id} className="flex justify-between items-center p-2 bg-slate-50 border border-slate-100 rounded-xl text-[9px] font-semibold text-slate-700">
                              <div className="flex flex-col text-left">
                                <span className="font-bold text-slate-800 text-[9.5px]">{c.name}</span>
                                <span className="text-[8px] text-slate-400 font-mono font-medium">{c.phone}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[7.5px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-1 rounded-md font-bold text-center">{c.status}</span>
                                <button 
                                  onClick={() => handleDeleteContact(c.id)}
                                  className="text-red-500 hover:text-red-700 p-1 bg-white hover:bg-red-50 rounded-lg border border-slate-100 shadow-3xs cursor-pointer transition-colors"
                                  title="Kişiyi Sil"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-100 pt-2 text-center mt-3 flex-shrink-0">
                      <button onClick={() => setCurrentScreen('map')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                        <MapIcon size={14} />
                        <span className="text-[8px] font-bold">Harita</span>
                      </button>
                      <button onClick={() => setCurrentScreen('routesList')} className="flex-1 text-slate-400 flex flex-col items-center gap-0.5 cursor-pointer">
                        <RouteIcon size={14} />
                        <span className="text-[8px] font-bold">Rotalar</span>
                      </button>
                      <button onClick={playSOSSystems} className="flex-1 text-red-500 flex flex-col items-center gap-0.5 cursor-pointer">
                        <AlertOctagon size={14} />
                        <span className="text-[8px] font-bold uppercase">SOS</span>
                      </button>
                      <button onClick={() => setCurrentScreen('profile')} className="flex-1 text-[#0b419c] flex flex-col items-center gap-0.5 cursor-pointer">
                        <User size={14} className="stroke-[2.5]" />
                        <span className="text-[8px] font-black">Profil</span>
                      </button>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>

              {/* SIMULATED SOS ACTION SCREEN */}
              {isSosActive && (
                <div className="absolute inset-0 bg-slate-950/95 z-55 flex flex-col justify-between items-center p-6 animate-fade-in text-white text-center">
                  <div className="mt-8">
                    <div className="w-12 h-12 bg-red-600/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-3 animate-ping">
                      <AlertTriangle size={24} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-wider font-display text-white">S.O.S Tetiklendi</h3>
                    <p className="text-[9px] text-slate-400 mt-1.5 px-2 leading-relaxed">Güvenilir yakınlarınıza ve asayiş ekiplerine canlı GPS takibi iletiliyor.</p>
                  </div>

                  <div className="w-24 h-24 rounded-full border border-red-500/30 flex items-center justify-center relative">
                    <span className="text-4xl font-black font-display text-white">{sosCountdown}</span>
                  </div>

                  <button 
                    onClick={cancelSOS}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] py-3 rounded-full cursor-pointer uppercase tracking-wider"
                  >
                    Yanlışlıkla Bastım (İptal)
                  </button>
                </div>
              )}

              {/* SIMULATED FAKE ASSISTANT RING SCREEN */}
              {isFakeCallActive && (
                <div className="absolute inset-0 bg-gradient-to-b from-slate-900 to-slate-950 z-55 flex flex-col justify-between items-center p-6 text-white text-center">
                  <div className="mt-12">
                    <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow animate-bounce">
                      <Shield size={22} />
                    </div>
                    <h4 className="text-xs font-black font-display text-white">SafeRoute Güvenlik</h4>
                    <p className="text-[9px] text-emerald-400 font-bold animate-pulse mt-1">Geri Arama Yapılıyor...</p>
                  </div>

                  <div className="bg-slate-800/45 p-2.5 rounded-xl border border-slate-750 text-[8px] leading-relaxed max-w-[220px] text-slate-300">
                    <p className="font-bold text-cyan-400 mb-1">Giden SMS ({contacts[0]?.name || 'Yakınım'}):</p>
                    <p className="italic">"{customSosMessage}"</p>
                    {sirenOnSos && <p className="text-red-400 font-bold mt-1">⚠️ Yerel caydırıcı siren sesi (%100) çalınıyor!</p>}
                    {shareBatteryPct && <p className="text-slate-400 text-[7px] mt-0.5">* Pil seviyesi bilgisi (%98) mesaja iliştirildi.</p>}
                  </div>

                  <div className="flex gap-6 w-full justify-center mb-8">
                    <button 
                      onClick={() => setIsFakeCallActive(false)}
                      className="w-12 h-12 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow active:scale-90 transition-all"
                    >
                      <Phone size={18} className="rotate-[135deg]" />
                    </button>
                    <button 
                      onClick={() => {
                        alert('Destek merkezi bağlandı!');
                        setIsFakeCallActive(false);
                      }}
                      className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow active:scale-90 transition-all animate-pulse"
                    >
                      <Phone size={18} />
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Smartphone Simulated Rounded Home Bottom Bar Indicator */}
            <div className="absolute bottom-1 right-0 left-0 h-3 flex justify-center items-center pointer-events-none z-40">
              <span className="w-20 h-0.5 bg-slate-800 rounded-full"></span>
            </div>

          </div>

          {/* SIMULATOR QUICK PANEL CONTROLLERS FOR REALISTIC DEPLOYMENT STUDY */}
          <div className="w-full max-w-[320px] bg-slate-900/60 rounded-2xl border border-slate-800 p-4 mt-5 space-y-3.5">
            <h5 className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-2">
              <Cpu size={12} className="text-cyan-400" /> SİMLATÖR YÖNETİM PANELİ
            </h5>

            <div className="space-y-2">
              <div>
                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Cihaz Tipi Seçimi:</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'iphone-15', label: 'iPhone 15' },
                    { id: 'galaxy-s24', label: 'Galaxy S24' },
                    { id: 'pixel-8', label: 'Pixel 8 (Active)' }
                  ].map(dev => (
                    <button
                      key={dev.id}
                      onClick={() => setDevicePreset(dev.id as any)}
                      className={`text-[9px] py-1 bg-slate-950 rounded-lg font-bold border transition-all cursor-pointer ${devicePreset === dev.id ? 'text-cyan-400 border-cyan-500/60 shadow-xs' : 'text-slate-400 border-slate-800 hover:border-slate-750'}`}
                    >
                      {dev.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1.5 flex gap-2">
                <button 
                  onClick={() => {
                    setCurrentScreen('login');
                    setIsNavigating(false);
                    setIsSosActive(false);
                    setIsFakeCallActive(false);
                    alert('Simüle edilmiş cihaz işletim sistemi sıfırlandı. (Hot Reload Complete)');
                  }}
                  className="flex-1 py-2 bg-slate-950 text-[9px] font-bold uppercase rounded-lg tracking-wider border border-slate-800 text-slate-350 hover:bg-slate-900 transition-all cursor-pointer"
                >
                  Yeniden Başlat
                </button>
                <button 
                  onClick={() => alert(`Cihaz Log Kataloğu:\n- GPS Coordinates locked: 40.9904, 29.0249\n- Platform API Level: Android 14 (API 34)\n- Mobile Gateway Connection: SafeRoute Secure TLS 1.3 v4`)}
                  className="flex-1 py-2 bg-cyan-600/10 hover:bg-cyan-600/15 border border-cyan-500/20 text-cyan-400 text-[9px] font-black uppercase rounded-lg tracking-wider transition-all cursor-pointer"
                >
                  Cihaz Logu Oku
                </button>
              </div>
            </div>
          </div>
        </aside>

      </main>

      {/* 3. FOOTER bar */}
      <footer className="h-10 border-t border-slate-900 flex items-center px-6 lg:px-8 text-[10px] text-slate-500 justify-between bg-slate-950/80 z-30 flex-shrink-0">
        <div className="flex items-center gap-4">
          <span>© 2026 SAFEROUTE ACADEMY CO. DEVPATH</span>
          <span className="w-1 h-1 bg-slate-800 rounded-full"></span>
          <span>v2.8.2 Derleme</span>
        </div>
        <div className="flex gap-4 font-bold uppercase tracking-wider text-[9px] text-slate-400">
          <span className="hover:text-cyan-400 cursor-pointer transition-colors" onClick={() => alert('SafeRoute mobil kılavuzu çok yakında hazır!')}>Dokümanlar</span>
          <span>•</span>
          <span className="hover:text-cyan-400 cursor-pointer transition-colors" onClick={() => alert('Destek ekibi ile bağlantıya geçildi.')}>Canlı Destek</span>
        </div>
      </footer>

    </div>
  );
}
