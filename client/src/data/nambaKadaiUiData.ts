export type AppLang = 'ta' | 'en';

export interface UiProduct {
  id: string;
  ta: string;
  en: string;
  weightTa: string;
  weightEn: string;
  price: number;
  mrp: number;
  emoji: string;
  imageUrl?: string;
  images?: string[];
  brand?: string;
  categorySlug?: string;
  inStock?: boolean;
  tagTa?: string;
  tagEn?: string;
}

export interface UiCategory {
  id: string;
  slug?: string;
  ta: string;
  en: string;
  emoji: string;
  imageUrl?: string;
  target: 'bestseller' | 'rice' | 'dairy' | 'masala' | 'vegfruits';
  bg: string;
}

export const UI_TRANSLATIONS: Record<AppLang, Record<string, string>> = {
  ta: {
    skipBtn: 'தொடரவும்',
    splashTagline: 'உங்கள் அருகிலுள்ள நம்பிக்கையான மளிகைக் கடை',
    loadingText: 'தயாராகிறது...',
    welcomeHeading: 'வணக்கம்! 🙏',
    welcomeSub: 'மொபைல் எண் மூலம் எளிதாக உள்நுழையவும்',
    signupHeaderHeading: 'புதிய பதிவு ✨',
    signupHeaderSub: 'அண்ணாச்சி கடையில் இணைந்து தினசரி சலுகைகளைப் பெறுங்கள்',
    loginBadge: 'உள்நுழைவு (LOGIN)',
    mobileTitle: 'உங்கள் மொபைல் எண்ணை உள்ளிடவும்',
    mobileDesc: 'சரிபார்ப்பிற்காக 4-இலக்க OTP குறியீடு அனுப்பப்படும்',
    mobileLabel: 'மொபைல் எண் (10 இலக்கங்கள்)',
    mobileErr: 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்',
    nextBtn: 'அடுத்து (Next)',
    newUserPrompt: 'புதிய பயனரா?',
    signUpLink: 'பதிவு செய்க (Sign Up)',
    signupBadge: 'புதிய கணக்கு (SIGN UP)',
    signupTitle: 'புதிய கணக்கை உருவாக்கவும்',
    signupDesc: 'உங்கள் பெயர் மற்றும் மொபைல் எண்ணை உள்ளிட்டு OTP பெறவும்',
    nameLabel: 'முழுப் பெயர் (Full Name)',
    nameErr: 'தயவுசெய்து உங்கள் முழுப் பெயரை உள்ளிடவும்',
    getOtpBtn: 'OTP பெறுக (Get OTP)',
    alreadyUserPrompt: 'ஏற்கனவே கணக்கு உள்ளதா?',
    loginLink: 'உள்நுழையவும் (Login)',
    editBackBtn: 'பின்செல் / மாற்று',
    otpTitle: '4-இலக்க OTP உள்ளிடவும்',
    otpSentTo: 'என்ற எண்ணிற்கு அனுப்பப்பட்ட குறியீட்டை உள்ளிடவும்',
    otpErr: 'தவறான OTP! (Demo-விற்கு 1234 என உள்ளிடவும்)',
    verifyLoginBtn: 'சரிபார்த்து உள்நுழை',
    verifySignupBtn: 'சரிபார்த்து பதிவு செய்',
    resendIn: 'மீண்டும் அனுப்ப:',
    resendNow: 'OTP மீண்டும் அனுப்பு',
    autoFillDemo: 'Auto-fill 1234',
    securityFooter: '100% பாதுகாப்பான OTP சரிபார்ப்பு • அண்ணாச்சி கடை',
    continueLangBtn: 'தொடரவும்',
    userAddress: 'பெருங்குடி, சென்னை',
    searchPrefix: 'தேடுக:',
    promoBadge: 'அண்ணாச்சி கடை சிறப்பு',
    promoTitle: 'பிரியாணி & மசாலா திருவிழா!',
    promoSub: 'சீரக சம்பா அரிசி & மசாலாக்களுக்கு 25% தள்ளுபடி',
    bestSellerTitle: 'அதிகம் விற்பனையாகும் பொருட்கள்',
    bestSellerSub: 'அண்ணாச்சி கடை வாடிக்கையாளர்களின் விருப்பம்',
    seeAll: 'அனைத்தும்',
    shopByCatTitle: 'அனைத்து பிரிவுகள்',
    dairyTitle: 'பால் & பால் பொருட்கள்',
    freshDailyBadge: 'தினசரி புதியது',
    masalaTitle: 'மசாலா & பொடிகள்',
    pureSpicesBadge: 'தரமான மசாலா',
    vegFruitsTitle: 'காய்கறிகள் & பழங்கள்',
    farmFreshBadge: 'பண்ணை புதியது',
    riceTitle: 'அரிசி வகைகள்',
    topQualityBadge: 'முதல் தரம்',
    navHome: 'முகப்பு',
    navCategories: 'பிரிவுகள்',
    navAnachiAi: 'அண்ணாச்சி AI',
    navOrders: 'ஆர்டர்கள்',
    navProfile: 'சுயவிவரம்',
    myOrdersHeader: 'எனது ஆர்டர்கள்',
    savedAddrLabel: 'சேமிக்கப்பட்ட முகவரி',
    recentOrderTitle: '📦 சமீபத்திய ஆர்டர் #NK1042',
    recentOrderDesc: 'சீரக சம்பா அரிசி, ஆவின் பால் • ₹345',
    prevOrderTitle: '📦 ஆர்டர் #NK1038',
    prevOrderDesc: 'ஆச்சி பிரியாணி மசாலா, நெய் • ₹210',
    deliveredBadge: 'வழங்கப்பட்டது',
    changeLangBtn: '🌐 மொழி மாற்றம்',
    logoutBtn: '🚪 வெளியேறு',
    searchInputPlaceholder: '10,000+ அண்ணாச்சி கடை பொருட்களைத் தேடுங்கள்...',
    searchEmptyBadge: 'அண்ணாச்சி கடை சமையலறை',
    searchEmptyTitle: 'இன்றைய சமையலுக்கு என்ன சுவை சேர்க்கப் போகிறீர்கள்? ✨',
    searchEmptySub:
      'மணமணக்கும் பிரியாணி அரிசி முதல் பண்ணை புதிய பால் & மசாலா வரை — தட்டச்சு செய்தால் நொடியில் உங்கள் முன்!',
    trendingSearchTitle: 'அதிகம் தேடப்படுபவை',
    popularPicksTitle: '🔥 அண்ணாச்சி கடை சிறப்புத் தேர்வுகள்',
    noMatchTitle: 'அடடா! அந்தப் பொருள் இப்போது இல்லை போலிருக்கே',
    noMatchSub: 'வேறு பெயரில் தேடிப் பாருங்கள் அல்லது அண்ணாச்சி AI-யிடம் கேளுங்கள்!',
    askAnachiBtn: '🎙️ அண்ணாச்சி AI-யிடம் கேள்',
  },
  en: {
    skipBtn: 'Continue',
    splashTagline: 'Your trusted neighborhood grocery store',
    loadingText: 'Getting ready...',
    welcomeHeading: 'Welcome! 🙏',
    welcomeSub: 'Sign in easily with your mobile number',
    signupHeaderHeading: 'Create Account ✨',
    signupHeaderSub: 'Join Anachi Kadai for daily fresh deals',
    loginBadge: 'LOGIN',
    mobileTitle: 'Enter your mobile number',
    mobileDesc: 'We will send a 4-digit OTP to verify your number',
    mobileLabel: 'Mobile Number (10 Digits)',
    mobileErr: 'Please enter a valid 10-digit mobile number',
    nextBtn: 'Next',
    newUserPrompt: 'New user?',
    signUpLink: 'Sign Up',
    signupBadge: 'SIGN UP',
    signupTitle: 'Register your account',
    signupDesc: 'Enter your full name and mobile number to get OTP',
    nameLabel: 'Full Name',
    nameErr: 'Please enter your full name',
    getOtpBtn: 'Get OTP',
    alreadyUserPrompt: 'Already have an account?',
    loginLink: 'Login',
    editBackBtn: 'Back / Edit',
    otpTitle: 'Enter 4-Digit OTP',
    otpSentTo: '— Enter the verification code sent to this number',
    otpErr: 'Invalid OTP! (Enter 1234 for Demo)',
    verifyLoginBtn: 'Verify & Login',
    verifySignupBtn: 'Verify & Complete Sign Up',
    resendIn: 'Resend in:',
    resendNow: 'Resend OTP',
    autoFillDemo: 'Auto-fill 1234',
    securityFooter: '100% Secure OTP Verification • Anachi Kadai',
    continueLangBtn: 'Continue',
    userAddress: 'Perungudi, Chennai',
    searchPrefix: 'Search:',
    promoBadge: 'ANACHI KADAI SPECIAL',
    promoTitle: 'Briyani & Masala Fest!',
    promoSub: 'Flat 25% OFF on Seeraga Samba & Spices',
    bestSellerTitle: 'Best Sellers',
    bestSellerSub: 'Most loved by Anachi Kadai shoppers',
    seeAll: 'See All',
    shopByCatTitle: 'All Categories',
    dairyTitle: 'Dairy Products',
    freshDailyBadge: 'Fresh Daily',
    masalaTitle: 'Masala & Spices',
    pureSpicesBadge: 'Pure Spices',
    vegFruitsTitle: 'Vegetables & Fruits',
    farmFreshBadge: 'Farm Fresh',
    riceTitle: 'Rice & Briyani Specials',
    topQualityBadge: 'Top Quality',
    navHome: 'Home',
    navCategories: 'Categories',
    navAnachiAi: 'Anachi AI',
    navOrders: 'Orders',
    navProfile: 'Profile',
    myOrdersHeader: 'My Orders',
    savedAddrLabel: 'Saved Delivery Address',
    recentOrderTitle: '📦 Recent Order #NK1042',
    recentOrderDesc: 'Seeraga Samba Rice, Aavin Milk • ₹345',
    prevOrderTitle: '📦 Order #NK1038',
    prevOrderDesc: 'Aachi Briyani Masala, Ghee • ₹210',
    deliveredBadge: 'Delivered',
    changeLangBtn: '🌐 Language',
    logoutBtn: '🚪 Logout',
    searchInputPlaceholder: 'Search for over 10,000 Anachi Kadai items...',
    searchEmptyBadge: 'ANACHI KADAI KITCHEN MAGIC',
    searchEmptyTitle: 'What delicious dish are you cooking today? ✨',
    searchEmptySub:
      'From aromatic Seeraga Samba rice to farm-fresh milk & spices — type above and find it in a snap!',
    trendingSearchTitle: 'Trending Searches',
    popularPicksTitle: '🔥 Anachi Kadai Popular Picks',
    noMatchTitle: "Oops! We couldn't find that item",
    noMatchSub: 'Try another keyword or ask Anachi AI Voice assistant!',
    askAnachiBtn: '🎙️ Ask Anachi AI',
  },
};

export const HOME_CATEGORIES: UiCategory[] = [
  { id: 'all', ta: 'அனைத்தும்', en: 'All', emoji: '🛍️', target: 'bestseller', bg: '#FFFBEB' },
  { id: 'rice', ta: 'பிரியாணி அரிசி', en: 'Briyani Rice', emoji: '🌾', target: 'rice', bg: '#FFF7ED' },
  { id: 'dairy', ta: 'பால் பொருட்கள்', en: 'Dairy', emoji: '🥛', target: 'dairy', bg: '#EFF6FF' },
  { id: 'masala', ta: 'மசாலா', en: 'Masala', emoji: '🌶️', target: 'masala', bg: '#FEF2F2' },
  { id: 'veg', ta: 'காய்கறிகள்', en: 'Veg & Fruits', emoji: '🥬', target: 'vegfruits', bg: '#F0FDF4' },
  { id: 'oil', ta: 'எண்ணெய் & நெய்', en: 'Oil & Ghee', emoji: '🫗', target: 'masala', bg: '#FEFCE8' },
  { id: 'snacks', ta: 'நொறுக்குத்தீனி', en: 'Snacks', emoji: '🥨', target: 'bestseller', bg: '#FAF5FF' },
  { id: 'drinks', ta: 'தேநீர் & காபி', en: 'Tea & Coffee', emoji: '☕', target: 'dairy', bg: '#FEF3C7' },
];
