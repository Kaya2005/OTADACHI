
import {
    supabase,
    isSupabaseConfigured
} from '../supabase.js';

// ==========================================
// OTADACHI — QUIZ ENGINE
// ==========================================

const $ = id => document.getElementById(id);

let selectedCategory = 'all';
let questions = [];
let answers = [];
let currentQuestion = 0;
let timer = null;
let seconds = 15;
let sessionId = null;
let isProcessing = false;
let quizStarted = false;

// ==========================================
// MESSAGES
// ==========================================

function showMessage(text, type = '') {

    let box = $('quizMessage');

    if (!box) {
        box = document.createElement('div');
        box.id = 'quizMessage';
        box.style.cssText =
            'margin-top:15px;padding:12px;border-radius:6px;font-size:12px;text-align:center;';
        document.querySelector('.quiz-card').appendChild(box);
    }

    box.textContent = text;

    box.style.background =
        type === 'error' ? '#431b25' : '#251539';

    box.style.color =
        type === 'error' ? '#ff9999' : '#d8baff';

}

// ==========================================
// CATÉGORIES
// ==========================================

function initializeCategories() {

    const categories = document.querySelectorAll('.category');

    categories.forEach(button => {

        button.addEventListener('click', () => {

            if (quizStarted) return;

            categories.forEach(item => {
                item.classList.remove('active');
            });

            button.classList.add('active');

            selectedCategory = button.dataset.category;

        });

    });

}

// ==========================================
// UTILITAIRES
// ==========================================

function stopTimer() {

    if (timer) {
        clearInterval(timer);
        timer = null;
    }

}

function createScreen() {

    const screen = document.createElement('section');

    screen.id = 'activeQuiz';

    screen.style.cssText = `
        background:#110c1f;
        border:1px solid #68448b;
        border-radius:10px;
        padding:20px 16px;
        margin-top:20px;
    `;

    document.querySelector('.container').appendChild(screen);

    return screen;

}

function createElement(tag, className, content) {

    const element = document.createElement(tag);

    if (className) element.className = className;

    if (content !== undefined) {
        element.textContent = content;
    }

    return element;

}

// ==========================================
// DÉMARRAGE
// ==========================================

async function startQuiz() {

    if (isProcessing || quizStarted) return;

    if (!isSupabaseConfigured || !supabase) {

        showMessage('Supabase n’est pas configuré.', 'error');
        return;

    }

    isProcessing = true;

    const startButton = $('startQuiz');

    startButton.disabled = true;
    startButton.textContent = 'INITIALISATION DU SYSTÈME...';

    try {

        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {

            window.location.href = 'login.html';
            return;

        }

        const { data, error } = await supabase.rpc(
            'start_quiz',
            {
                p_category: selectedCategory
            }
        );

        if (error) throw error;

        if (
            !data ||
            !data.session_id ||
            !Array.isArray(data.questions) ||
            data.questions.length !== 10
        ) {

            throw new Error(
                'Le serveur a retourné des données invalides.'
            );

        }

        sessionId = data.session_id;

        questions = data.questions;

        answers = [];

        currentQuestion = 0;

        quizStarted = true;

        $('intro')?.classList.add('hidden');

        const screen = createScreen();

        displayQuestion(screen);

    } catch (error) {

        console.error(error);

        showMessage(
            error.message || 'Impossible de lancer le quiz.',
            'error'
        );

    } finally {

        isProcessing = false;

        startButton.disabled = false;

        startButton.textContent = 'COMMENCER L’ÉPREUVE ⚔';

    }

}

// ==========================================
// AFFICHER UNE QUESTION
// ==========================================

function displayQuestion(screen) {

    stopTimer();

    screen.innerHTML = '';

    const question = questions[currentQuestion];

    if (
        !question ||
        !Array.isArray(question.options) ||
        question.options.length !== 4
    ) {

        finishQuiz();
        return;

    }

    const header = createElement(
        'div',
        '',
        `QUESTION ${currentQuestion + 1} / 10`
    );

    header.style.cssText =
        'color:#ff9b49;font-size:12px;letter-spacing:2px;';

    screen.appendChild(header);

    const timerText = createElement(
        'div',
        '',
        '15'
    );

    timerText.style.cssText =
        'text-align:right;font-size:25px;color:#ff9b49;font-weight:bold;margin:12px 0;';

    timerText.id = 'quizTimer';

    screen.appendChild(timerText);

    const progress = document.createElement('div');

    progress.style.cssText =
        'height:7px;background:#30213f;border-radius:20px;overflow:hidden;margin-bottom:20px;';

    const progressBar = document.createElement('div');

    progressBar.style.cssText = `
        height:100%;
        width:${currentQuestion * 10}%;
        background:linear-gradient(90deg,#7135d6,#c18aff);
        transition:width .3s;
    `;

    progress.appendChild(progressBar);

    screen.appendChild(progress);

    const title = createElement(
        'h2',
        '',
        question.question
    );

    title.style.cssText =
        'font-size:17px;line-height:1.6;margin:20px 0;color:white;';

    screen.appendChild(title);

    const optionsContainer = document.createElement('div');

    screen.appendChild(optionsContainer);

    question.options.forEach((option, index) => {

        const button = createElement(
            'button',
            '',
            `${String.fromCharCode(65 + index)}. ${option}`
        );

        button.style.cssText = `
            display:block;
            width:100%;
            padding:14px;
            margin:10px 0;
            background:#0b0815;
            border:1px solid #49325e;
            border-radius:6px;
            color:white;
            text-align:left;
            font-size:13px;
            cursor:pointer;
        `;

        button.addEventListener('click', () => {

            answerQuestion(index);

        });

        optionsContainer.appendChild(button);

    });

    seconds = 15;

    timerText.textContent = seconds;

    timer = setInterval(() => {

        seconds--;

        timerText.textContent = seconds;

        if (seconds <= 0) {

            answerQuestion(null);

        }

    }, 1000);

}

// ==========================================
// ENREGISTRER UNE RÉPONSE
// ==========================================

function answerQuestion(index) {

    if (isProcessing || !quizStarted) return;

    isProcessing = true;

    stopTimer();

    answers.push({

        question_id: questions[currentQuestion].id,

        selected_index: index

    });

    const screen = $('activeQuiz');

    if (screen) {

        screen.querySelectorAll('button').forEach(button => {

            button.disabled = true;

            button.style.opacity = '.5';

        });

    }

    currentQuestion++;

    setTimeout(() => {

        isProcessing = false;

        if (currentQuestion >= 10) {

            finishQuiz();

        } else {

            displayQuestion(screen);

        }

    }, 500);

}

// ==========================================
// TERMINER LE QUIZ
// ==========================================

async function finishQuiz() {

    stopTimer();

    isProcessing = true;

    const screen = $('activeQuiz');

    if (!screen) return;

    screen.innerHTML = `
        <div style="text-align:center;padding:20px 5px;">
            <div style="font-size:45px;">⚔️</div>

            <h2 style="color:#c18aff;">
                ÉPREUVE TERMINÉE
            </h2>

            <p style="color:#b9adc9;font-size:13px;">
                Le système analyse tes réponses...
            </p>

            <div style="font-size:12px;color:#ff9b49;margin-top:20px;">
                VÉRIFICATION EN COURS
            </div>
        </div>
    `;

    try {

        const { data, error } = await supabase.rpc(
            'submit_quiz',
            {
                p_session_id: sessionId,
                p_answers: answers
            }
        );

        if (error) throw error;

        if (!data || typeof data.score !== 'number') {

            throw new Error('Résultat invalide.');

        }

        screen.innerHTML = '';

        const result = createElement(
            'div',
            '',
            '🏆'
        );

        result.style.cssText =
            'text-align:center;font-size:45px;';

        screen.appendChild(result);

        const title = createElement(
            'h2',
            '',
            'RÉSULTAT DU CHASSEUR'
        );

        title.style.cssText =
            'text-align:center;color:#c18aff;font-size:19px;';

        screen.appendChild(title);

        const score = createElement(
            'div',
            '',
            `${data.score}/100`
        );

        score.style.cssText =
            'text-align:center;font-size:42px;font-weight:bold;color:#ff9b49;margin:25px 0;';

        screen.appendChild(score);

        const correct = Number(data.correct_answers || 0);

        const xp = Number(data.xp_gained || 0);

        const details = createElement(
            'p',
            '',
            `BONNES RÉPONSES : ${correct}/10`
        );

        details.style.cssText =
            'text-align:center;color:#ddd;font-size:13px;';

        screen.appendChild(details);

        const experience = createElement(
            'p',
            '',
            `EXPÉRIENCE GAGNÉE : +${xp} XP`
        );

        experience.style.cssText =
            'text-align:center;color:#c18aff;font-weight:bold;font-size:15px;';

        screen.appendChild(experience);

        const back = createElement(
            'a',
            '',
            'RETOURNER AU TABLEAU DE BORD'
        );

        back.href = 'dashboard.html';

        back.style.cssText = `
            display:block;
            margin-top:25px;
            padding:14px;
            background:linear-gradient(110deg,#7135d6,#a45dff);
            color:white;
            text-decoration:none;
            text-align:center;
            border-radius:6px;
            font-size:11px;
            font-weight:bold;
        `;

        screen.appendChild(back);

    } catch (error) {

        console.error(error);

        screen.innerHTML = `
            <h2 style="color:#ff8585;">ERREUR DE VÉRIFICATION</h2>
            <p style="color:#c5b5d5;font-size:13px;">
                ${escapeHTML(error.message)}
            </p>
            <p style="color:#ff9b49;font-size:12px;">
                Ne relance pas immédiatement cette partie.
                Vérifie d'abord son résultat dans Supabase.
            </p>
        `;

    } finally {

        isProcessing = false;

        quizStarted = false;

    }

}

// ==========================================
// SÉCURITÉ AFFICHAGE
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({

        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'

    })[char]);

}

// ==========================================
// INITIALISATION
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    initializeCategories();

    const button = $('startQuiz');

    if (button) {

        button.addEventListener('click', startQuiz);

    }

});
