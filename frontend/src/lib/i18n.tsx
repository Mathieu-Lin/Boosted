"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Locale = "en" | "fr";

type Dictionary = Record<string, string>;

const TRANSLATIONS: Record<Locale, Dictionary> = {
  en: {
    // Global / TopBar
    "app.name": "Boosted",
    "app.tagline": "FSRS Spaced Repetition, Match, Write & Quiz in solo mode.",
    "nav.decks": "Decks",
    "nav.books": "Lesson Books",
    "nav.export": "Export",
    "nav.import": "Import",
    "nav.exporting": "Exporting...",
    "nav.importing": "Importing...",
    "nav.help": "Help & Guide",
    "nav.backToDecks": "← Back to decks",
    "nav.backToBooks": "← Back to lesson books",
    "nav.home": "Home",
    "nav.dashboard": "Dashboard",
    "toast.exportSuccess": "Backup file downloaded!",
    "toast.exportError": "Failed to export data.",
    "toast.importSuccess": "Imported {folders} folder(s), {decks} deck(s), {cards} card(s), {books} book(s), {lessons} lesson(s).",
    "toast.importError": "Invalid backup file or import error.",
    "transfer.exportFolder": "Export folder",
    "transfer.importFolder": "Import into folder",
    "transfer.exportCategory": 'Export "{name}"',
    "transfer.importCategory": 'Import into "{name}"',
    "transfer.exportDeck": "Export deck",
    "transfer.importCards": "Import cards",
    "transfer.exportBook": "Export book",
    "transfer.importLessons": "Import lessons",
    "transfer.exportBooks": "Export books",
    "transfer.importBooks": "Import books",
    "transfer.cardsImported": "Imported {count} card(s) into this deck!",
    "transfer.lessonsImported": "Imported {count} lesson(s) into this book!",


    // Dashboard
    "dashboard.newDeckBtn": "+ New Deck",
    "dashboard.closeForm": "Close",
    "dashboard.folders": "Folders",
    "dashboard.newFolderBtn": "+ Folder",
    "dashboard.cancel": "Cancel",
    "dashboard.searchFolder": "Search folders...",
    "dashboard.folderNamePlaceholder": "Folder name...",
    "dashboard.create": "Create",
    "dashboard.allDecks": "All decks",
    "dashboard.unassigned": "No folder",
    "dashboard.noFoldersFound": "No folders found.",
    "dashboard.noFoldersCreated": "No folders yet.",
    "dashboard.deleteFolderConfirm": 'Delete folder "{name}"? Decks inside will not be deleted.',
    "dashboard.newDeckTitle": "New Deck",
    "dashboard.deckTitlePlaceholder": "Title (e.g., Japanese Vocabulary / 日本語)",
    "dashboard.categoryPlaceholder": "Category (e.g., Languages, Code, History)",
    "dashboard.descriptionPlaceholder": "Description (optional)",
    "dashboard.folderOption": "Folder: {name}",
    "dashboard.createDeck": "Create deck",
    "dashboard.creating": "Creating...",
    "dashboard.searchInFolder": 'Search in "{name}"...',
    "dashboard.searchDecks": "Search decks or categories...",
    "dashboard.allCategories": "All categories",
    "dashboard.loadingDecks": "Loading decks...",
    "dashboard.noDecksMatch": "No decks match your current filters.",
    "dashboard.delete": "Delete",
    "dashboard.deleteDeckConfirm": 'Permanently delete "{title}" and its {count} card(s)?',
    "dashboard.cardSingular": "{count} card",
    "dashboard.cardPlural": "{count} cards",
    "dashboard.dueCount": "{count} due",
    "dashboard.upToDate": "Up to date",
    "dashboard.modeStudy": "Study (FSRS)",
    "dashboard.modeMatch": "Match",
    "dashboard.modeWrite": "Write",
    "dashboard.modeQuiz": "Quiz",
    "dashboard.modeCards": "Cards",

    // Deck Manage Page
    "deck.loading": "Loading deck...",
    "deck.notFound": "Deck not found.",
    "deck.backHome": "Back to home",
    "deck.titleLabel": "Title",
    "deck.descriptionLabel": "Description",
    "deck.editDeck": "Edit deck details",
    "book.editBook": "Edit book",
    "book.editBookTitle": "Edit Lesson Book",
    "dashboard.editFolder": "Edit folder",
    "deck.folderLabel": "Folder",
    "deck.categoryLabel": "Category",
    "deck.saveMeta": "Update",
    "deck.saving": "Saving...",
    "deck.addCardTitle": "Add a card",
    "deck.shortcutHint": "Shortcut: Ctrl + Enter",
    "deck.frontLabel": "Front (Question)",
    "deck.backLabel": "Back (Answer)",
    "deck.frontPlaceholder": "e.g., こんにちは / Which command creates an Alembic migration?",
    "deck.backPlaceholder": "e.g., Hello / alembic revision --autogenerate",
    "deck.addCardBtn": "Add card",
    "deck.adding": "Adding...",
    "deck.cardsListTitle": "Deck cards ({count})",
    "deck.emptyCards": "This deck has no cards yet.",
    "deck.front": "Front",
    "deck.back": "Back",
    "deck.edit": "Edit",
    "deck.save": "Save",
    "deck.deleteCardConfirm": "Permanently delete this card?",

    // Study Page (FSRS)
    "study.loading": "Loading session...",
    "study.practiceBadge": "Free practice (off-FSRS)",
    "study.cardProgress": "Card {current} / {total}",
    "study.emptyTitle": "Empty deck",
    "study.emptyDesc": "This deck does not contain any cards yet.",
    "study.addCards": "Add cards",
    "study.doneTitle": "Session complete!",
    "study.doneDesc": "All due cards for this deck have been reviewed.",
    "study.practiceAll": "Practice all cards (random)",
    "study.backDashboard": "Back to dashboard",
    "study.question": "Question",
    "study.answer": "Answer",
    "study.flipHint": "Click or press [Space] to flip",
    "study.showAnswer": "Show answer",
    "study.rateAgain": "Again",
    "study.rateHard": "Hard",
    "study.rateGood": "Good",
    "study.rateEasy": "Easy",
    "study.keyHint": "Key {key}",

    // Match Page
    "match.loading": "Preparing Match game...",
    "match.minCards": "You need at least 2 cards in this deck to play Match.",
    "match.title": "Match: {title}",
    "match.best": "Best: {time}",
    "match.bravo": "Well done!",
    "match.allMatched": "All pairs matched",
    "match.noMistakes": "Flawless run! Zero mistakes.",
    "match.mistakes": "{count} mistake(s) (+{count} s penalty)",
    "match.playAgain": "Play again (new pairs)",
    "match.instructions": "Match each question with its answer as fast as possible. Each mistake adds +1.0 s.",

    // Write Page
    "write.loading": "Loading Write mode...",
    "write.empty": "This deck has no cards yet.",
    "write.title": "Write: {title}",
    "write.doneTitle": "Round complete!",
    "write.accuracy": "({pct}% accuracy)",
    "write.reviewMistakes": "Review {count} mistake(s)",
    "write.restartAll": "Restart full deck",
    "write.placeholder": "Type your answer...",
    "write.check": "Check",
    "write.correct": "Correct!",
    "write.next": "Next →",
    "write.expected": "Expected answer:",
    "write.override": "I was right (override)",
    "write.continue": "Continue →",

    // Quiz Page
    "quiz.loading": "Generating quiz...",
    "quiz.quit": "← Quit quiz",
    "quiz.score": "Score: {score} / {total}",
    "quiz.doneTitle": "Quiz complete!",
    "quiz.restart": "Start new quiz",
    "quiz.questionProgress": "Question {current} of {total}",
    "quiz.seeResults": "See results",
    "quiz.nextQuestion": "Next question →",

    // Books & Lessons Pages
    "books.title": "Lesson Books",
    "books.subtitle": "Structured books containing lessons and hands-on exercises (UTF-8 ready for 日本語, 中文, 한국어, etc.).",
    "books.newBookBtn": "+ New Book",
    "books.newBookTitle": "Create a Lesson Book",
    "books.bookTitlePlaceholder": "Book title (e.g., Japanese Grammar N5 — 日本語)",
    "books.languagePlaceholder": "Language (e.g., Japanese, Chinese, English, French)",
    "books.categoryPlaceholder": "Category (e.g., Grammar, Vocabulary, Programming)",
    "books.descPlaceholder": "Description (optional)",
    "books.createBook": "Create book",
    "books.searchBooks": "Search lesson books, languages, or categories...",
    "books.allLanguages": "All languages",
    "books.loading": "Loading lesson books...",
    "books.empty": "No lesson books yet. Create your first book above!",
    "books.lessonsCount": "{completed} / {total} lessons completed",
    "books.openBook": "Open book",
    "books.deleteBookConfirm": 'Permanently delete "{title}" and all its lessons?',

    "book.loading": "Loading book...",
    "book.notFound": "Lesson book not found.",
    "book.lessonsSidebar": "Lessons ({count})",
    "book.newLessonBtn": "+ Add Lesson",
    "book.noLessons": "No lessons in this book yet. Click '+ Add Lesson' to write your first one.",
    "book.addLessonTitle": "New Lesson & Exercise",
    "book.lessonTitleLabel": "Lesson Title",
    "book.lessonTitlePlaceholder": "e.g., Lesson 1 — Particles は and が",
    "book.lessonContentLabel": "Lesson Content (Notes, Grammar, Examples)",
    "book.lessonContentPlaceholder": "Write your lesson explanation, vocabulary, kanji, or examples here...",
    "book.exercisePromptLabel": "Exercise (Instructions / Questions)",
    "book.exercisePromptPlaceholder": "Write practice questions or translation tasks for this lesson...",
    "book.exerciseSolutionLabel": "Exercise Solution (Answer Key)",
    "book.exerciseSolutionPlaceholder": "Write the expected answer or correction...",
    "book.createLessonBtn": "Save lesson",
    "book.lessonTab": "Lesson",
    "book.exerciseTab": "Exercise",
    "book.markCompleted": "Mark completed",
    "book.completedBadge": "Completed ✓",
    "book.editLesson": "Edit lesson",
    "book.deleteLesson": "Delete lesson",
    "book.deleteLessonConfirm": "Permanently delete this lesson?",
    "book.noContent": "No lesson notes written yet.",
    "book.noExercise": "No exercise defined for this lesson yet.",
    "book.yourAttemptLabel": "Your Practice Answer (scratchpad)",
    "book.yourAttemptPlaceholder": "Type your answer here to practice (Japanese, Chinese, English, French...)...",
    "book.showSolution": "Show Solution",
    "book.hideSolution": "Hide Solution",
    "book.solutionTitle": "Solution / Answer Key",

    // Help Modal
    "help.title": "How Boosted Works",
    "help.subtitle": "Your personal solo learning studio combining Anki's FSRS algorithm, Quizlet's modes, and structured Lesson Books.",
    "help.foldersTitle": "1. Folders, Categories & Search",
    "help.foldersBody": "Group your decks into color-coded folders and tag them with categories. Search folders in the sidebar and filter decks inside the active folder or globally. Deleting a folder never deletes your decks.",
    "help.booksTitle": "2. Lesson Books & Foreign Languages (UTF-8)",
    "help.booksBody": "Open 'Lesson Books' in the top bar to organize structured courses. Each book holds ordered lessons, and each lesson includes both study notes and an interactive exercise with a scratchpad and revealable solution. PostgreSQL is configured in UTF-8/C.UTF-8 for full Japanese (日本語), Chinese (中文), Korean (한국어), and multilingual support.",
    "help.studyTitle": "3. Study Mode (FSRS Spaced Repetition)",
    "help.studyBody": "Cards are scheduled automatically using FSRS based on your rating: [1] Again, [2] Hard, [3] Good, [4] Easy. Press [Space] for a 3D flip. Once due cards are done, use 'Practice all cards (random)' without altering your FSRS schedule.",
    "help.matchTitle": "4. Match, Write & Quiz Modes",
    "help.matchBody": "Match pairs questions and answers against the clock (+1.0 s penalty per mistake, personal best saved). Write tests active recall with accent/CJK-friendly checking and error review. Quiz generates 4-choice MCQs.",
    "help.backupTitle": "5. Export & Import Data",
    "help.backupBody": "Click 'Export' in the top bar to download a UTF-8 JSON backup of all your folders, decks, cards, FSRS states, books, and lessons. Click 'Import' anytime to merge a backup back in.",
    "help.shortcutsTitle": "Keyboard Shortcuts",
    "help.shortcutFlip": "Flip card (Study mode)",
    "help.shortcutRate": "Rate recall 1–4 (Study mode)",
    "help.shortcutAdd": "Quick-add card (Deck manager)",
    "help.gotIt": "Got it!",
  },
  fr: {
    // Global / TopBar
    "app.name": "Boosted",
    "app.tagline": "Répétition espacée FSRS, Match, Mode Écrire & Quiz en solo.",
    "nav.decks": "Paquets",
    "nav.books": "Livres de leçons",
    "nav.export": "Exporter",
    "nav.import": "Importer",
    "nav.exporting": "Export...",
    "nav.importing": "Import...",
    "nav.help": "Aide & Guide",
    "nav.backToDecks": "← Retour aux paquets",
    "nav.backToBooks": "← Retour aux livres",
    "nav.home": "Accueil",
    "nav.dashboard": "Tableau de bord",
    "toast.exportSuccess": "Fichier de sauvegarde téléchargé !",
    "toast.exportError": "Erreur lors de l'export des données.",
    "toast.importSuccess": "Import réussi : {folders} dossier(s), {decks} paquet(s), {cards} carte(s), {books} livre(s), {lessons} leçon(s).",
    "toast.importError": "Fichier invalide ou erreur lors de l'import.",
    "transfer.exportFolder": "Exporter le dossier",
    "transfer.importFolder": "Importer dans le dossier",
    "transfer.exportCategory": "Exporter « {name} »",
    "transfer.importCategory": "Importer dans « {name} »",
    "transfer.exportDeck": "Exporter le paquet",
    "transfer.importCards": "Importer des cartes",
    "transfer.exportBook": "Exporter le livre",
    "transfer.importLessons": "Importer des leçons",
    "transfer.exportBooks": "Exporter les livres",
    "transfer.importBooks": "Importer des livres",
    "transfer.cardsImported": "{count} carte(s) importée(s) dans ce paquet !",
    "transfer.lessonsImported": "{count} leçon(s) importée(s) dans ce livre !",


    // Dashboard
    "dashboard.newDeckBtn": "+ Nouveau paquet",
    "dashboard.closeForm": "Fermer",
    "dashboard.folders": "Dossiers",
    "dashboard.newFolderBtn": "+ Dossier",
    "dashboard.cancel": "Annuler",
    "dashboard.searchFolder": "Rechercher un dossier...",
    "dashboard.folderNamePlaceholder": "Nom du dossier...",
    "dashboard.create": "Créer",
    "dashboard.allDecks": "Tous les paquets",
    "dashboard.unassigned": "Sans dossier",
    "dashboard.noFoldersFound": "Aucun dossier trouvé.",
    "dashboard.noFoldersCreated": "Aucun dossier créé.",
    "dashboard.deleteFolderConfirm": "Supprimer le dossier « {name} » ? Les paquets à l'intérieur ne seront pas supprimés.",
    "dashboard.newDeckTitle": "Nouveau paquet",
    "dashboard.deckTitlePlaceholder": "Titre (ex : Vocabulaire Japonais / 日本語)",
    "dashboard.categoryPlaceholder": "Catégorie (ex : Langues, Code, Histoire)",
    "dashboard.descriptionPlaceholder": "Description (optionnel)",
    "dashboard.folderOption": "Dossier : {name}",
    "dashboard.createDeck": "Créer le paquet",
    "dashboard.creating": "Création...",
    "dashboard.searchInFolder": "Rechercher dans « {name} »...",
    "dashboard.searchDecks": "Rechercher un paquet ou une catégorie...",
    "dashboard.allCategories": "Toutes les catégories",
    "dashboard.loadingDecks": "Chargement des paquets...",
    "dashboard.noDecksMatch": "Aucun paquet ne correspond à ces critères.",
    "dashboard.delete": "Supprimer",
    "dashboard.deleteDeckConfirm": "Supprimer définitivement « {title} » et ses {count} carte(s) ?",
    "dashboard.cardSingular": "{count} carte",
    "dashboard.cardPlural": "{count} cartes",
    "dashboard.dueCount": "{count} à réviser",
    "dashboard.upToDate": "À jour",
    "dashboard.modeStudy": "Réviser (FSRS)",
    "dashboard.modeMatch": "Match",
    "dashboard.modeWrite": "Écrire",
    "dashboard.modeQuiz": "Quiz",
    "dashboard.modeCards": "Cartes",

    // Deck Manage Page
    "deck.loading": "Chargement du paquet...",
    "deck.notFound": "Paquet introuvable.",
    "deck.backHome": "Retour à l'accueil",
    "deck.titleLabel": "Titre",
    "deck.descriptionLabel": "Description",
    "deck.editDeck": "Modifier le paquet",
    "book.editBook": "Modifier le livre",
    "book.editBookTitle": "Modifier le livre de leçons",
    "dashboard.editFolder": "Modifier le dossier",
    "deck.folderLabel": "Dossier",
    "deck.categoryLabel": "Catégorie",
    "deck.saveMeta": "Mettre à jour",
    "deck.saving": "Enregistrement...",
    "deck.addCardTitle": "Ajouter une carte",
    "deck.shortcutHint": "Raccourci : Ctrl + Entrée",
    "deck.frontLabel": "Recto (Question)",
    "deck.backLabel": "Verso (Réponse)",
    "deck.frontPlaceholder": "Ex : こんにちは / Quelle commande crée une migration Alembic ?",
    "deck.backPlaceholder": "Ex : Bonjour / alembic revision --autogenerate",
    "deck.addCardBtn": "Ajouter la carte",
    "deck.adding": "Ajout...",
    "deck.cardsListTitle": "Cartes du paquet ({count})",
    "deck.emptyCards": "Ce paquet ne contient encore aucune carte.",
    "deck.front": "Recto",
    "deck.back": "Verso",
    "deck.edit": "Modifier",
    "deck.save": "Enregistrer",
    "deck.deleteCardConfirm": "Supprimer définitivement cette carte ?",

    // Study Page (FSRS)
    "study.loading": "Chargement de la session...",
    "study.practiceBadge": "Révision libre (hors FSRS)",
    "study.cardProgress": "Carte {current} / {total}",
    "study.emptyTitle": "Paquet vide",
    "study.emptyDesc": "Ce paquet ne contient encore aucune carte.",
    "study.addCards": "Ajouter des cartes",
    "study.doneTitle": "Session terminée !",
    "study.doneDesc": "Toutes les cartes dues pour ce paquet ont été révisées.",
    "study.practiceAll": "Réviser toutes les cartes (aléatoire)",
    "study.backDashboard": "Retourner au tableau de bord",
    "study.question": "Question",
    "study.answer": "Réponse",
    "study.flipHint": "Cliquez ou appuyez sur [Espace] pour retourner",
    "study.showAnswer": "Afficher la réponse",
    "study.rateAgain": "À revoir",
    "study.rateHard": "Difficile",
    "study.rateGood": "Bien",
    "study.rateEasy": "Facile",
    "study.keyHint": "Touche {key}",

    // Match Page
    "match.loading": "Préparation du jeu Match...",
    "match.minCards": "Il faut au moins 2 cartes dans ce paquet pour jouer au mode Match.",
    "match.title": "Match : {title}",
    "match.best": "Record : {time}",
    "match.bravo": "Bravo !",
    "match.allMatched": "Toutes les paires associées",
    "match.noMistakes": "Sans faute ! Aucune erreur.",
    "match.mistakes": "{count} erreur(s) (+{count} s de pénalité)",
    "match.playAgain": "Rejouer (nouvelles paires)",
    "match.instructions": "Associez chaque question à sa réponse le plus vite possible. Chaque erreur ajoute +1.0 s.",

    // Write Page
    "write.loading": "Chargement du mode Écrire...",
    "write.empty": "Ce paquet ne contient encore aucune carte.",
    "write.title": "Écrire : {title}",
    "write.doneTitle": "Série terminée !",
    "write.accuracy": "({pct}% de réussite)",
    "write.reviewMistakes": "Revoir les {count} erreur(s)",
    "write.restartAll": "Recommencer tout le paquet",
    "write.placeholder": "Tapez votre réponse...",
    "write.check": "Vérifier",
    "write.correct": "Bonne réponse !",
    "write.next": "Suivant →",
    "write.expected": "Réponse attendue :",
    "write.override": "J'avais raison (ignorer)",
    "write.continue": "Continuer →",

    // Quiz Page
    "quiz.loading": "Génération du quiz...",
    "quiz.quit": "← Quitter le quiz",
    "quiz.score": "Score : {score} / {total}",
    "quiz.doneTitle": "Quiz terminé !",
    "quiz.restart": "Recommencer un quiz",
    "quiz.questionProgress": "Question {current} sur {total}",
    "quiz.seeResults": "Voir les résultats",
    "quiz.nextQuestion": "Question suivante →",

    // Books & Lessons Pages
    "books.title": "Livres de leçons",
    "books.subtitle": "Livres structurés contenant des leçons et des exercices pratiques (compatible UTF-8 : 日本語, 中文, 한국어, etc.).",
    "books.newBookBtn": "+ Nouveau livre",
    "books.newBookTitle": "Créer un livre de leçons",
    "books.bookTitlePlaceholder": "Titre du livre (ex : Grammaire Japonaise N5 — 日本語)",
    "books.languagePlaceholder": "Langue (ex : Japonais, Chinois, Anglais, Français)",
    "books.categoryPlaceholder": "Catégorie (ex : Grammaire, Vocabulaire, Code)",
    "books.descPlaceholder": "Description (optionnel)",
    "books.createBook": "Créer le livre",
    "books.searchBooks": "Rechercher un livre, une langue ou une catégorie...",
    "books.allLanguages": "Toutes les langues",
    "books.loading": "Chargement des livres...",
    "books.empty": "Aucun livre de leçons pour le moment. Créez votre premier livre ci-dessus !",
    "books.lessonsCount": "{completed} / {total} leçons terminées",
    "books.openBook": "Ouvrir le livre",
    "books.deleteBookConfirm": "Supprimer définitivement « {title} » et toutes ses leçons ?",

    "book.loading": "Chargement du livre...",
    "book.notFound": "Livre de leçons introuvable.",
    "book.lessonsSidebar": "Leçons ({count})",
    "book.newLessonBtn": "+ Ajouter une leçon",
    "book.noLessons": "Aucune leçon dans ce livre. Cliquez sur « + Ajouter une leçon » pour commencer.",
    "book.addLessonTitle": "Nouvelle leçon & Exercice",
    "book.lessonTitleLabel": "Titre de la leçon",
    "book.lessonTitlePlaceholder": "Ex : Leçon 1 — Les particules は et が",
    "book.lessonContentLabel": "Contenu de la leçon (Cours, Grammaire, Exemples)",
    "book.lessonContentPlaceholder": "Rédigez le cours, le vocabulaire, les kanjis ou les exemples ici...",
    "book.exercisePromptLabel": "Exercice (Consigne / Questions)",
    "book.exercisePromptPlaceholder": "Écrivez l'énoncé de l'exercice ou les phrases à traduire...",
    "book.exerciseSolutionLabel": "Corrigé de l'exercice",
    "book.exerciseSolutionPlaceholder": "Écrivez la réponse attendue ou la correction...",
    "book.createLessonBtn": "Enregistrer la leçon",
    "book.lessonTab": "Leçon",
    "book.exerciseTab": "Exercice",
    "book.markCompleted": "Marquer terminée",
    "book.completedBadge": "Terminée ✓",
    "book.editLesson": "Modifier",
    "book.deleteLesson": "Supprimer",
    "book.deleteLessonConfirm": "Supprimer définitivement cette leçon ?",
    "book.noContent": "Aucun contenu de cours rédigé pour le moment.",
    "book.noExercise": "Aucun exercice défini pour cette leçon.",
    "book.yourAttemptLabel": "Votre réponse d'entraînement (brouillon)",
    "book.yourAttemptPlaceholder": "Rédigez votre réponse ici pour vous entraîner (japonais, chinois, anglais, français...)...",
    "book.showSolution": "Afficher le corrigé",
    "book.hideSolution": "Masquer le corrigé",
    "book.solutionTitle": "Corrigé / Solution",

    // Help Modal
    "help.title": "Comment fonctionne Boosted",
    "help.subtitle": "Votre studio de révision solo combinant FSRS (Anki), les modes Quizlet et des Livres de leçons structurés.",
    "help.foldersTitle": "1. Dossiers, Catégories & Recherche",
    "help.foldersBody": "Regroupez vos paquets dans des dossiers colorés et ajoutez des catégories. Recherchez un dossier dans la barre latérale et filtrez les paquets dans le dossier actif ou globalement. Supprimer un dossier ne supprime jamais vos paquets.",
    "help.booksTitle": "2. Livres de leçons & Langues étrangères (UTF-8)",
    "help.booksBody": "Ouvrez « Livres de leçons » dans la barre supérieure pour créer des cours structurés. Chaque livre contient des leçons ordonnées avec un cours complet et un exercice pratique (zone de brouillon + corrigé masquable). PostgreSQL est configuré en UTF-8/C.UTF-8 pour supporter nativement le japonais (日本語), le chinois (中文), le coréen (한국어), etc.",
    "help.studyTitle": "3. Mode Réviser (Répétition espacée FSRS)",
    "help.studyBody": "L'algorithme FSRS planifie vos révisions selon votre note : [1] À revoir, [2] Difficile, [3] Bien, [4] Facile. Appuyez sur [Espace] pour retourner la carte en 3D. Une fois à jour, utilisez « Réviser toutes les cartes (aléatoire) » sans perturber FSRS.",
    "help.matchTitle": "4. Modes Match, Écrire & Quiz",
    "help.matchBody": "Match associe questions et réponses contre la montre (+1.0 s de pénalité par erreur, record sauvegardé). Écrire vérifie vos réponses au clavier (compatible accents/CJK) avec rattrapage. Quiz génère des QCM à 4 choix.",
    "help.backupTitle": "5. Exporter & Importer vos données",
    "help.backupBody": "Cliquez sur « Exporter » pour télécharger une sauvegarde JSON UTF-8 complète (dossiers, paquets, cartes, états FSRS, livres et leçons). Cliquez sur « Importer » pour recharger vos données à tout moment.",
    "help.shortcutsTitle": "Raccourcis clavier",
    "help.shortcutFlip": "Retourner la carte (Révision)",
    "help.shortcutRate": "Noter la carte 1 à 4 (Révision)",
    "help.shortcutAdd": "Ajout rapide de carte (Gestion)",
    "help.gotIt": "Compris !",
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (lang: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("boosted_locale");
    if (saved === "en" || saved === "fr") {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    } else {
      document.documentElement.lang = "en";
    }
  }, []);

  const setLocale = (lang: Locale) => {
    setLocaleState(lang);
    window.localStorage.setItem("boosted_locale", lang);
    document.documentElement.lang = lang;
  };

  const t = (key: string, vars?: Record<string, string | number>): string => {
    const dict = TRANSLATIONS[locale] || TRANSLATIONS.en;
    let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        text = text.replaceAll(`{${k}}`, String(v));
      });
    }
    return text;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within LanguageProvider");
  }
  return ctx;
}
