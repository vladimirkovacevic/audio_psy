const translations = {
  sr: {
    // App
    appName: 'Audio Psy',
    appTagline: 'Transkripcija i psihoterapeutski sažetak',
    
    // Auth
    login: 'Prijava',
    logout: 'Odjava',
    username: 'Korisničko ime',
    password: 'Lozinka',
    signIn: 'Prijavi se',
    demoCredentials: 'Demo podaci: kat / Individuacij4',
    
    // Upload
    uploadAudio: 'Otpremi audio fajl',
    selectAudio: 'Izaberi audio fajl',
    supportedFormats: 'Podržani formati: MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (maks. 100 MB)',
    transcribeSummarize: 'Transkribiraj i sažmi',
    uploading: 'Otprema se...',
    processing: 'Obrađuje se...',
    done: 'Završeno',
    
    // Progress
    uploadingLabel: 'Otprema',
    transcribingLabel: 'Transkripcija i analiza',
    statusLabel: 'Status',
    elapsedTime: 'Proteklo vreme',
    
    // Results
    fullTranscript: 'Puna transkripcija',
    therapistSummary: 'Psihoterapeutski sažetak',
    copy: 'Kopiraj',
    
    // Session info
    sessionInfo: 'Informacije o sesiji',
    userLabel: 'Korisnik',
    statusLabel2: 'Status',
    statusCompleted: 'Završeno',
    dateLabel: 'Datum',
    nameLabel: 'Naziv',
    audioDuration: 'Trajanje audio',
    processingTime: 'Vreme obrade',
    wordCount: 'Broj reči',
    
    // History
    previousTranscripts: 'Prethodne transkripcije',
    searchTranscripts: 'Pretraži transkripcije...',
    noTranscripts: 'Još nemate transkripcija. Otpremite prvi audio fajl.',
    fileSizeMB: 'MB',
    rename: 'Preimenuj',
    delete: 'Izbriši',
    confirmDelete: 'Da li ste sigurni da želite da izbrišete ovaj transkript?',
    backToTranscripts: '← Nazad na transkripcije',
    
    // Notes
    personalNotes: 'Lične beleške',
    newNote: 'Nova beleška',
    noteTitle: 'Naslov beleške',
    writeNotes: 'Napišite svoje lične beleške ovde...',
    saveNote: 'Sačuvaj belešku',
    noNotes: 'Još nemate lične beleške. Kreirajte prvu iznad.',
    editNote: 'Izmeni',
    deleteNote: 'Izbriši',
    confirmDeleteNote: 'Da li ste sigurni da želite da izbrišete ovu belešku?',
    
    // Language
    language: 'Jezik',
    serbian: 'Српски',
    english: 'English',
    
    // Errors
    configError: 'Greška u konfiguraciji: VITE_BACKEND_URL nije postavljeno.',
    configErrorDetail: 'Dodajte ga u podešavanjima Vercel projekta i ponovo pokrenite deploy.',
    invalidCredentials: 'Neispravno korisničko ime ili lozinka',
    fileTooLarge: 'Fajl je prevelik. Maksimalna veličina je 100 MB.',
    uploadFailed: 'Otprema nije uspela',
    failedToLoad: 'Nije uspelo učitavanje',
    failedToCreateNote: 'Nije uspelo kreiranje beleške',
    failedToUpdateNote: 'Nije uspelo ažuriranje beleške',
    failedToDeleteNote: 'Nije uspelo brisanje beleške',
    failedToRename: 'Nije uspelo preimenovanje',
    failedToDelete: 'Nije uspelo brisanje',
    failedToLoadTranscript: 'Nije uspelo učitavanje transkripta',
    
    // Summary sections
    actionItems: 'Aktivnosti za sledeći put',
    top3: 'Top 3 stvari za zapamtiti - najvažnije',
    progressMade: 'Napredak',
  },
  
  en: {
    // App
    appName: 'Audio Psy',
    appTagline: 'Transcription & psychotherapist summary',
    
    // Auth
    login: 'Login',
    logout: 'Logout',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign in',
    demoCredentials: 'Demo credentials: kat / Individuacij4',
    
    // Upload
    uploadAudio: 'Upload audio file',
    selectAudio: 'Select audio file',
    supportedFormats: 'Supported formats: MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (max 100 MB)',
    transcribeSummarize: 'Transcribe & Summarize',
    uploading: 'Uploading...',
    processing: 'Processing...',
    done: 'Done',
    
    // Progress
    uploadingLabel: 'Uploading',
    transcribingLabel: 'Transcribing & analyzing',
    statusLabel: 'Status',
    elapsedTime: 'Elapsed time',
    
    // Results
    fullTranscript: 'Full transcript',
    therapistSummary: 'Psychotherapist summary',
    copy: 'Copy',
    
    // Session info
    sessionInfo: 'Session info',
    userLabel: 'User',
    statusLabel2: 'Status',
    statusCompleted: 'Completed',
    dateLabel: 'Date',
    nameLabel: 'Name',
    audioDuration: 'Audio duration',
    processingTime: 'Processing time',
    wordCount: 'Word count',
    
    // History
    previousTranscripts: 'Previous transcripts',
    searchTranscripts: 'Search transcripts...',
    noTranscripts: 'No transcripts yet. Upload your first audio file.',
    fileSizeMB: 'MB',
    rename: 'Rename',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this transcript?',
    backToTranscripts: '← Back to transcripts',
    
    // Notes
    personalNotes: 'Personal notes',
    newNote: 'New note',
    noteTitle: 'Note title',
    writeNotes: 'Write your personal notes here...',
    saveNote: 'Save note',
    noNotes: 'No personal notes yet. Create one above.',
    editNote: 'Edit',
    deleteNote: 'Delete',
    confirmDeleteNote: 'Are you sure you want to delete this note?',
    
    // Language
    language: 'Language',
    serbian: 'Српски',
    english: 'English',
    
    // Errors
    configError: 'Configuration error: VITE_BACKEND_URL is not set.',
    configErrorDetail: 'Add it in your Vercel project settings and redeploy.',
    invalidCredentials: 'Invalid username or password',
    fileTooLarge: 'File too large. Maximum size is 100 MB.',
    uploadFailed: 'Upload failed',
    failedToLoad: 'Failed to load',
    failedToCreateNote: 'Failed to create note',
    failedToUpdateNote: 'Failed to update note',
    failedToDeleteNote: 'Failed to delete note',
    failedToRename: 'Failed to rename',
    failedToDelete: 'Failed to delete',
    failedToLoadTranscript: 'Failed to load transcript',
    
    // Summary sections
    actionItems: 'Action items for next time',
    top3: 'Top 3 things to remember - most important',
    progressMade: 'Progress made',
  },
};

export function t(key, lang = 'sr') {
  return translations[lang]?.[key] || key;
}

export function getLanguageOptions() {
  return [
    { code: 'sr', name: 'Српски', flag: '🇷🇸' },
    { code: 'en', name: 'English', flag: '🇺🇸' },
  ];
}
