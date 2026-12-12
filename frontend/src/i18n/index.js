const translations = {
  sr: {
    // App
    appName: 'TerapAI',
    appTagline: 'Transkripcija i psihoterapeutski sažetak',
    
    // Auth
    login: 'Prijava',
    logout: 'Odjava',
    username: 'Korisničko ime',
    password: 'Lozinka',
    signIn: 'Prijavi se',
    loginServerError: 'Server nije dostupan. Pokušajte ponovo.',
    
    // Upload
    selectAudio: 'Izaberi audio fajl',
    supportedFormats: 'MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (maks. 100 MB)',
    transcribeSummarize: 'Transkribuj i sumiraj',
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
    generateSummaryOption: 'Generiši sažetak (traje duže)',
    transcribingOnlyLabel: 'Transkripcija',
    noSummaryYet: 'Sažetak nije generisan za ovaj snimak.',
    generateSummary: 'Generiši sažetak',
    generatingSummary: 'Generišem...',
    newSummary: 'Novi',
    confirmRegenerateSummary: 'Zameniti postojeći sažetak novim?',
    summaryFailed: 'Generisanje sažetka nije uspelo. Pokušajte ponovo.',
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
    exportAll: 'Izvezi sve',
    labels: 'Etikete',
    labelName: 'Naziv etikete',
    labelColor: 'Boja',
    addLabel: 'Dodaj etiketu',
    noLabelsOnTranscript: 'Nema etiketa',
    noLabelsAvailable: 'Nema dostupnih etiketa',
    deleteLabel: 'Obriši etiketu',
    confirmDeleteLabel: 'Obrisati etiketu „{name}“ sa svih transkripata i beleški? Ovo se ne može poništiti.',
    labelMenuHint: 'Klikni etiketu da je dodeliš ili ukloniš. 🗑️ je trajno briše sa svih transkripata i beleški.',
    existingLabels: 'Postojeće etikete',
    newLabel: 'Nova etiketa',
    createAndAddLabel: 'Kreiraj i dodaj',
    removeLabel: 'Ukloni etiketu',
    close: 'Zatvori',
    labelActionFailed: 'Promena etikete nije uspela',
    manageLabels: 'Upravljaj etiketama',
    filterByLabel: 'Filtriraj po etiketi',
    notesForTranscript: 'Beleske za ovaj transkript',
    addNoteToTranscript: 'Dodaj belešku za ovaj transkript',
    linkedToTranscript: 'Povezano sa transkriptom',
    labelColorPlaceholder: 'Izaberi boju',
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

    // Settings
    settings: 'Podešavanja',
    summaryFormat: 'Format sažetka',
    summaryFormatLabel: 'Izaberite format sažetka:',
    customSections: 'Prilagođene podsekcije',
    sectionTitle: 'Naslov sekcije',
    sectionDescription: 'Opis što treba sadržati',
    addSection: 'Dodaj sekciju',
    removeSection: 'Ukloni sekciju',
    saveSettings: 'Sačuvaj podešavanja',
    resetToDefault: 'Vrati na podrazumevano',
    useCustom: 'Koristi prilagođene podsekcije',
    formatNarrative: 'Narrative',
    formatSOAP: 'SOAP',
    formatDAP: 'DAP',
    formatBIRP: 'BIRP',
    formatGIRP: 'GIRP',
    formatATP: 'ATP',
    descriptionNarrative: 'Najjednostavniji format, pisano u obliku paragrafa.',
    descriptionSOAP: 'Zapisa u formatu Subjektivno, Objektivno, Ocenjivanje, Plan.',
    descriptionDAP: 'Zapisa u formatu Podaci, Ocenjivanje, Plan.',
    descriptionBIRP: 'Zapisa u formatu Ponašanje, Intervencija, Odgovor, Plan.',
    descriptionGIRP: 'Ciljevi, Intervencija, Odgovor, Plan (podrazumevano).',
    descriptionATP: 'Akcioni stavovi za sledeći put / Top 3 stvari za zapamtiti (najvažnije) / Napredak (sa podsekcijama).',
  },
  
  en: {
    // App
    appName: 'TherapyAI',
    appTagline: 'Transcription & psychotherapist summary',
    
    // Auth
    login: 'Login',
    logout: 'Logout',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign in',
    loginServerError: 'Server unavailable. Please try again.',
    
    // Upload
    selectAudio: 'Select audio file',
    supportedFormats: 'MP3, WAV, OGG, MP4, M4A, WebM, FLAC, AAC (max 100 MB)',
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
    generateSummaryOption: 'Generate summary (takes longer)',
    transcribingOnlyLabel: 'Transcribing',
    noSummaryYet: 'No summary was generated for this recording.',
    generateSummary: 'Generate summary',
    generatingSummary: 'Generating...',
    newSummary: 'New',
    confirmRegenerateSummary: 'Replace the existing summary with a new one?',
    summaryFailed: 'Summary generation failed. Please try again.',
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
    exportAll: 'Export all',
    labels: 'Labels',
    labelName: 'Label name',
    labelColor: 'Color',
    addLabel: 'Add label',
    noLabelsOnTranscript: 'No labels',
    noLabelsAvailable: 'No labels available',
    deleteLabel: 'Delete label',
    confirmDeleteLabel: 'Delete the label "{name}" from all transcripts and notes? This cannot be undone.',
    labelMenuHint: 'Click a label to assign or remove it. 🗑️ permanently deletes it from all transcripts and notes.',
    existingLabels: 'Existing labels',
    newLabel: 'New label',
    createAndAddLabel: 'Create and add',
    removeLabel: 'Remove label',
    close: 'Close',
    labelActionFailed: 'Label change failed',
    manageLabels: 'Manage labels',
    filterByLabel: 'Filter by label',
    notesForTranscript: 'Notes for this transcript',
    addNoteToTranscript: 'Add note to this transcript',
    linkedToTranscript: 'Linked to transcript',
    labelColorPlaceholder: 'Choose color',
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

    // Settings
    settings: 'Settings',
    summaryFormat: 'Summary Format',
    summaryFormatLabel: 'Choose summary format:',
    customSections: 'Custom Subsections',
    sectionTitle: 'Section Title',
    sectionDescription: 'Description of what to include',
    addSection: 'Add Section',
    removeSection: 'Remove Section',
    saveSettings: 'Save Settings',
    resetToDefault: 'Reset to Default',
    useCustom: 'Use custom subsections',
    formatNarrative: 'Narrative',
    formatSOAP: 'SOAP',
    formatDAP: 'DAP',
    formatBIRP: 'BIRP',
    formatGIRP: 'GIRP',
    formatATP: 'ATP',
    descriptionNarrative: 'The simplest form of summary, written in paragraph format.',
    descriptionSOAP: 'Note in Subjective, Objective, Assessment, Plan format.',
    descriptionDAP: 'Note in Data, Assessment, Plan format.',
    descriptionBIRP: 'Note in Behavior, Intervention, Response, Plan format.',
    descriptionGIRP: 'Goals, Intervention, Response, Plan (default).',
    descriptionATP: 'Action items for next time / Top 3 things to remember (most important) / Progress made (with subsections).',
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
