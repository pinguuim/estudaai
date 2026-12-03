        // Configuração PDF.js
        if (window.pdfjsLib) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }

        // Estado Global da Aplicação
        const appState = {
            subject: 'Geografia',
            examDate: '',
            notesText: '',
            uploadedFiles: [], // { name, type, textContent, base64Data, mimeType }
            studyData: null,   // { roadmap, summary, flashcards, practice, exam }
            currentFlashcardIndex: 0,
            flashcardMastered: {}, // index -> boolean
            examAnswers: {},
            examSubmitted: false,
            examTimerInterval: null,
            examSecondsLeft: 45 * 60,
            chatHistory: []
        };

        // Inicialização
        document.addEventListener('DOMContentLoaded', () => {
            lucide.createIcons();
            initDefaultDate();
            setupDragAndDrop();
            setupMobileMenu();
        });

        function initDefaultDate() {
            const today = new Date();
            const nextWeek = new Date(today);
            nextWeek.setDate(today.getDate() + 7);
            const yyyy = nextWeek.getFullYear();
            const mm = String(nextWeek.getMonth() + 1).padStart(2, '0');
            const dd = String(nextWeek.getDate()).padStart(2, '0');
            const dateInput = document.getElementById('input-exam-date');
            dateInput.value = `${yyyy}-${mm}-${dd}`;
            appState.examDate = dateInput.value;
            updateDaysPreview();

            dateInput.addEventListener('change', (e) => {
                appState.examDate = e.target.value;
                updateDaysPreview();
            });
        }

        function calculateDaysLeft(dateStr) {
            if (!dateStr) return 7;
            const target = new Date(dateStr + 'T00:00:00');
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
            return Math.max(1, diff);
        }

        function updateDaysPreview() {
            const days = calculateDaysLeft(appState.examDate);
            document.getElementById('setup-days-preview').textContent = `${days} ${days === 1 ? 'dia' : 'dias'}`;
        }

        function setSubject(name) {
            appState.subject = name;
            document.getElementById('input-subject').value = name;
            document.querySelectorAll('.subject-chip').forEach(btn => {
                if (btn.textContent.trim() === name) {
                    btn.className = 'subject-chip px-2.5 py-1 rounded-md text-xs bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 transition';
                } else {
                    btn.className = 'subject-chip px-2.5 py-1 rounded-md text-xs bg-[#09090b] text-zinc-400 hover:text-zinc-200 border border-[#27272a] transition';
                }
            });
        }

        // Navegação Mobile
        function setupMobileMenu() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            const openBtn = document.getElementById('mobile-menu-btn');
            const closeBtn = document.getElementById('close-sidebar-btn');

            const toggle = (show) => {
                if (show) {
                    sidebar.classList.remove('-translate-x-full');
                    overlay.classList.remove('hidden');
                } else {
                    sidebar.classList.add('-translate-x-full');
                    overlay.classList.add('hidden');
                }
            };

            openBtn.addEventListener('click', () => toggle(true));
            closeBtn.addEventListener('click', () => toggle(false));
            overlay.addEventListener('click', () => toggle(false));
        }

        // Troca de Separadores
        function switchTab(tabId) {
            document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
            const target = document.getElementById(`view-${tabId}`);
            if (target) target.classList.remove('hidden');

            document.querySelectorAll('.nav-item').forEach(btn => {
                const isTarget = btn.dataset.tab === tabId;
                const isDisabled = btn.disabled;
                if (isTarget) {
                    btn.className = 'nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition text-white bg-indigo-500/15 border border-indigo-500/30';
                } else {
                    btn.className = `nav-item requires-data w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 transition ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`;
                }
            });

            // Fechar menu mobile ao selecionar
            document.getElementById('sidebar').classList.add('-translate-x-full');
            document.getElementById('sidebar-overlay').classList.add('hidden');
        }

        function enableAllTabs() {
            document.querySelectorAll('.requires-data').forEach(btn => {
                btn.disabled = false;
                btn.classList.remove('opacity-50', 'cursor-not-allowed');
            });
        }

        // Notificações Toast
        function showToast(message, type = 'info') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            const colors = type === 'error'
                ? 'bg-red-950/90 border-red-500/40 text-red-200'
                : type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
                : 'bg-[#18181c] border-[#27272a] text-zinc-200';

            toast.className = `px-4 py-3 rounded-xl border text-xs font-medium shadow-xl backdrop-blur-md animate-fade-in ${colors}`;
            toast.textContent = message;
            container.appendChild(toast);

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.3s';
                setTimeout(() => toast.remove(), 300);
            }, 3500);
        }

        // Upload de Ficheiros (PDF, TXT, MD, Imagens)
        function loadGeographyDemo() {
            setSubject('Geografia');
            const demoNotes = `MATRIZ DE GEOGRAFIA — 8.º ANO

1. DISTRIBUIÇÃO MUNDIAL DA POPULAÇÃO E EM PORTUGAL:
- A população mundial distribui-se de forma irregular.
- Principais focos populacionais (áreas atrativas): Ásia Oriental, Ásia Meridional, Europa Ocidental e Central, Nordeste dos EUA.
- Principais vazios humanos (áreas repulsivas): Regiões polares/subpolares, desertos quentes (grandes amplitudes térmicas diurnas, falta de água, solos pobres), florestas equatoriais (temperaturas e humidade elevadas, doenças), grandes altitudes.
- Fatores naturais (clima, relevo, solos, recursos hídricos) e fatores humanos (históricos, económicos, acessibilidades).
- Em Portugal: Litoralização (concentração da população e atividades económicas junto ao litoral, sobretudo entre Setúbal e Viana do Castelo) e Bipolarização (elevada concentração nas Áreas Metropolitanas de Lisboa e do Porto). Nos Açores destaca-se o litoral de S. Miguel e Terceira; na Madeira a vertente sul (Funchal). O interior e o litoral alentejano têm fraca densidade populacional.

2. MOBILIDADE DA POPULAÇÃO (MIGRAÇÕES):
- Migração (deslocação de população), Emigração (saída do país de origem), Imigração (entrada num país estrangeiro).
- Tipos de migração: Permanente vs Temporária vs Sazonal; Interna vs Externa; Intracontinental vs Intercontinental; Legal vs Clandestina; Êxodo rural (campo para a cidade) e Deriva urbana (cidade para o campo/periferia).
- Causas: económicas (procura de emprego e melhores condições de vida), políticas/bélicas (guerras, perseguições), naturais (catástrofes).
- Consequências nas áreas de partida (envelhecimento demográfico, falta de mão de obra, entrada de remessas) e nas áreas de chegada (rejuvenescimento, aumento da natalidade, mão de obra, diversidade cultural, mas possíveis problemas de integração).

3. ÁREAS DE FIXAÇÃO HUMANA (AS CIDADES):
- 3 critérios de definição de cidade: Demográfico (número de habitantes), Funcional (predomínio de atividades secundárias e terciárias) e Jurídico-administrativo (decisão legislativa).
- Suburbanização: crescimento das áreas periféricas (subúrbios) devido ao preço elevado do solo no centro e melhoria dos transportes.
- Função urbana (atividade principal da cidade: residencial, comercial, industrial, político-administrativa, cultural, religiosa) vs Área funcional (espaço da cidade especializado numa função).
- Principais áreas funcionais: CBD (Área Central de Negócios - comércio especializado, serviços, elevada acessibilidade, preço do solo muito elevado), áreas residenciais (classes altas, médias e bairros degradados), áreas industriais.
- Plantas urbanas: Irregular (ruas estreitas e tortuosas, típica de centros históricos medievais), Ortogonal (ruas retilíneas que se cruzam em ângulo reto), Radioconcêntrica (núcleo central de onde partem vias radiais cruzadas por vias circulares).
- Problemas urbanos (congestionamento de tráfego, poluição atmosférica e sonora, falta de espaços verdes, exclusão social, degradação de edifícios) e soluções (transportes públicos eficientes, pedonalização, reabilitação urbana, criação de parques e zonas verdes).`;

            document.getElementById('input-notes').value = demoNotes;
            showToast('Matéria de Geografia (8.º Ano) carregada! Clica em "Gerar Plano & Materiais com IA".', 'success');
        }

        // Chamada à API Gemini com Retry Exponencial
        async function generateStudySuite() {
            const subjectInput = document.getElementById('input-subject').value.trim() || 'Disciplina';
            appState.subject = subjectInput;
            appState.examDate = document.getElementById('input-exam-date').value;
            const combinedText = getCombinedTextContext();

            if (!combinedText && appState.uploadedFiles.length === 0) {
                showToast('Adiciona apontamentos, um ficheiro ou carrega o exemplo primeiro.', 'error');
                return;
            }

            const daysLeft = calculateDaysLeft(appState.examDate);
            const btn = document.getElementById('btn-generate-all');
            const loading = document.getElementById('setup-loading');

            btn.disabled = true;
            btn.classList.add('opacity-50');
            loading.classList.remove('hidden');

            const systemInstruction = `És um professor experiente do ensino básico/secundário em Portugal. Responde SEMPRE em Português Europeu (Portugal), usando terminologia escolar portuguesa rigorosa e clara. Cria materiais de estudo estruturados com base estrita nos apontamentos/imagens fornecidos.`;

            const prompt = `Analisa os seguintes conteúdos da disciplina "${appState.subject}". O aluno tem ${daysLeft} dias até ao teste.
Gera em JSON estruturado:
1. "roadmap": Lista de ${Math.min(daysLeft, 7)} etapas diárias de estudo até ao dia do teste (cada uma com "dayLabel", "title", "description", "completed": false).
2. "summary": Lista de 4 a 6 blocos temáticos de resumo ("topic", "keyPoints": array de 3 a 5 pontos claros e objetivos).
3. "flashcards": 8 cartões de memorização ("front": pergunta ou conceito curto, "back": definição ou resposta direta).
4. "practice": 6 exercícios práticos ("type": "mc" para escolha múltipla ou "tf" para verdadeiro/falso, "question", "options": array de 4 opções se mc ou ["Verdadeiro", "Falso"] se tf, "correctIndex": índice da resposta certa 0-3, "explanation": explicação clara do porquê).
5. "exam": Um teste final simulado com 8 questões ("id": 1..8, "type": "mc" | "tf" | "short", "points": valor numérico cuja soma total seja exatamente 20, "question", "options": array se mc/tf ou vazio se short, "correctAnswer": índice em string "0".."3" para mc/tf ou resposta modelo para short).

Conteúdo do aluno:
${combinedText}`;

            const payload = {
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents: [{ role: 'user', parts: buildUserContentParts(prompt) }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'OBJECT',
                        properties: {
                            roadmap: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        dayLabel: { type: 'STRING' },
                                        title: { type: 'STRING' },
                                        description: { type: 'STRING' },
                                        completed: { type: 'BOOLEAN' }
                                    },
                                    required: ['dayLabel', 'title', 'description', 'completed']
                                }
                            },
                            summary: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        topic: { type: 'STRING' },
                                        keyPoints: { type: 'ARRAY', items: { type: 'STRING' } }
                                    },
                                    required: ['topic', 'keyPoints']
                                }
                            },
                            flashcards: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        front: { type: 'STRING' },
                                        back: { type: 'STRING' }
                                    },
                                    required: ['front', 'back']
                                }
                            },
                            practice: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        type: { type: 'STRING' },
                                        question: { type: 'STRING' },
                                        options: { type: 'ARRAY', items: { type: 'STRING' } },
                                        correctIndex: { type: 'INTEGER' },
                                        explanation: { type: 'STRING' }
                                    },
                                    required: ['type', 'question', 'options', 'correctIndex', 'explanation']
                                }
                            },
                            exam: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        id: { type: 'INTEGER' },
                                        type: { type: 'STRING' },
                                        points: { type: 'NUMBER' },
                                        question: { type: 'STRING' },
                                        options: { type: 'ARRAY', items: { type: 'STRING' } },
                                        correctAnswer: { type: 'STRING' }
                                    },
                                    required: ['id', 'type', 'points', 'question', 'options', 'correctAnswer']
                                }
                            }
                        },
                        required: ['roadmap', 'summary', 'flashcards', 'practice', 'exam']
                    }
                }
            };

            try {
                const rawJson = await callGeminiAPI(payload);
                appState.studyData = JSON.parse(rawJson);
                appState.notesText = combinedText;
                appState.currentFlashcardIndex = 0;
                appState.flashcardMastered = {};
                appState.examAnswers = {};
                appState.examSubmitted = false;

                // Atualizar UI
                updateSidebarStatus();
                enableAllTabs();
                renderPlanView();
                renderSummaryView();
                renderFlashcardView();
                renderPracticeView();
                renderExamView();
                startExamTimer();

                showToast('Plano e materiais gerados com sucesso!', 'success');
                switchTab('plan');
            } catch (err) {
                showToast(err.message || 'Ocorreu um erro ao gerar os materiais. Tenta novamente.', 'error');
            } finally {
                btn.disabled = false;
                btn.classList.remove('opacity-50');
                loading.classList.add('hidden');
            }
        }

        function updateSidebarStatus() {
            const daysLeft = calculateDaysLeft(appState.examDate);
            document.getElementById('active-subject-card').classList.remove('hidden');
            document.getElementById('sidebar-subject-name').textContent = appState.subject;
            document.getElementById('sidebar-countdown-badge').textContent = `${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'}`;

            const fcCount = appState.studyData?.flashcards?.length || 0;
            const fcBadge = document.getElementById('nav-flashcards-count');
            fcBadge.textContent = fcCount;
            fcBadge.classList.remove('hidden');
        }

        // =========================================================
        // RENDERIZAÇÃO: PLANO & CONTAGEM DECRESCENTE
        // =========================================================
        function renderPlanView() {
            const daysLeft = calculateDaysLeft(appState.examDate);
            document.getElementById('plan-subject-title').textContent = appState.subject;
            document.getElementById('plan-days-left').textContent = daysLeft;

            if (appState.examDate) {
                const [y, m, d] = appState.examDate.split('-');
                document.getElementById('plan-date-subtitle').textContent = `Teste marcado para ${d}/${m}/${y}`;
            }

            const roadmap = appState.studyData.roadmap || [];
            const list = document.getElementById('plan-roadmap-list');

            list.innerHTML = roadmap.map((item, idx) => `
                <div onclick="toggleRoadmapTask(${idx})" class="p-4 rounded-xl border transition cursor-pointer flex items-start gap-3.5 ${item.completed ? 'bg-[#09090b]/60 border-emerald-500/30 opacity-75' : 'bg-[#121215] border-[#27272a] hover:border-zinc-700'}">
                    <div class="mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${item.completed ? 'bg-emerald-500 border-emerald-500 text-zinc-950' : 'border-zinc-600 bg-[#09090b]'}">
                        ${item.completed ? '<i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>' : ''}
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">${item.dayLabel}</span>
                            <h4 class="text-sm font-medium ${item.completed ? 'line-through text-zinc-500' : 'text-white'}">${item.title}</h4>
                        </div>
                        <p class="text-xs text-zinc-400 leading-relaxed">${item.description}</p>
                    </div>
                </div>
            `).join('');

            updatePlanProgress();
            lucide.createIcons();
        }

        function toggleRoadmapTask(idx) {
            const item = appState.studyData.roadmap[idx];
            if (item) {
                item.completed = !item.completed;
                renderPlanView();
            }
        }

        function updatePlanProgress() {
            const roadmap = appState.studyData?.roadmap || [];
            const total = roadmap.length;
            const done = roadmap.filter(i => i.completed).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            document.getElementById('plan-progress-percent').textContent = `${pct}%`;
            document.getElementById('plan-tasks-counter').textContent = `${done} / ${total} tarefas`;
            document.getElementById('plan-progress-bar').style.width = `${pct}%`;
        }

        // =========================================================
        // RENDERIZAÇÃO: RESUMO INTELIGENTE
        // =========================================================
        function renderSummaryView() {
            const container = document.getElementById('summary-content');
            const sections = appState.studyData.summary || [];

            container.innerHTML = sections.map((sec, i) => `
                <div class="bg-[#121215] border border-[#27272a] rounded-xl p-5 space-y-3">
                    <div class="flex items-center gap-2.5">
                        <span class="w-6 h-6 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-mono text-xs flex items-center justify-center font-semibold">${i + 1}</span>
                        <h3 class="text-base font-semibold text-white">${sec.topic}</h3>
                    </div>
                    <ul class="space-y-2 pl-2">
                        ${sec.keyPoints.map(pt => `
                            <li class="text-sm text-zinc-300 flex items-start gap-2.5 leading-relaxed">
                                <span class="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-2 shrink-0"></span>
                                <span>${pt}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `).join('');
        }

        // =========================================================
        // RENDERIZAÇÃO: FLASHCARDS INTERATIVOS
        // =========================================================
        function renderFlashcardView() {
            const cards = appState.studyData?.flashcards || [];
            if (!cards.length) return;

            const idx = appState.currentFlashcardIndex;
            const card = cards[idx];
            const isMastered = !!appState.flashcardMastered[idx];

            document.getElementById('fc-inner').classList.remove('rotate-y-180');
            document.getElementById('fc-front-text').textContent = card.front;
            document.getElementById('fc-back-text').textContent = card.back;
            document.getElementById('fc-counter').textContent = `Cartão ${idx + 1} de ${cards.length}`;

            const statusLabel = document.getElementById('fc-status-label');
            if (isMastered) {
                statusLabel.textContent = 'Dominado';
                statusLabel.className = 'text-emerald-400 font-medium';
            } else {
                statusLabel.textContent = 'Por rever';
                statusLabel.className = 'text-zinc-400';
            }

            const masteredCount = Object.values(appState.flashcardMastered).filter(Boolean).length;
            document.getElementById('fc-mastered-badge').textContent = `${masteredCount} de ${cards.length} dominados`;
        }

        function flipFlashcard() {
            document.getElementById('fc-inner').classList.toggle('rotate-y-180');
        }

        function nextFlashcard() {
            const len = appState.studyData.flashcards.length;
            appState.currentFlashcardIndex = (appState.currentFlashcardIndex + 1) % len;
            renderFlashcardView();
        }

        function prevFlashcard() {
            const len = appState.studyData.flashcards.length;
            appState.currentFlashcardIndex = (appState.currentFlashcardIndex - 1 + len) % len;
            renderFlashcardView();
        }

        function markFlashcard(mastered) {
            appState.flashcardMastered[appState.currentFlashcardIndex] = mastered;
            nextFlashcard();
        }

        function shuffleFlashcards() {
            const cards = appState.studyData.flashcards;
            for (let i = cards.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [cards[i], cards[j]] = [cards[j], cards[i]];
            }
            appState.currentFlashcardIndex = 0;
            appState.flashcardMastered = {};
            renderFlashcardView();
            showToast('Flashcards baralhados!');
        }

        // =========================================================
        // RENDERIZAÇÃO: EXERCÍCIOS PRÁTICOS
        // =========================================================
        function renderPracticeView() {
            const container = document.getElementById('practice-questions-list');
            const questions = appState.studyData.practice || [];

            container.innerHTML = questions.map((q, qIdx) => `
                <div id="practice-card-${qIdx}" class="bg-[#121215] border border-[#27272a] rounded-xl p-5 space-y-4">
                    <div class="flex items-start justify-between gap-3">
                        <p class="text-sm sm:text-base font-medium text-white leading-relaxed">
                            <span class="text-indigo-400 font-mono mr-1.5">${qIdx + 1}.</span> ${q.question}
                        </p>
                        <span class="shrink-0 text-[11px] font-mono px-2 py-0.5 rounded bg-[#09090b] border border-[#27272a] text-zinc-400">
                            ${q.type === 'tf' ? 'V / F' : 'Escolha Múltipla'}
                        </span>
                    </div>

                    <div class="grid grid-cols-1 ${q.type === 'tf' ? 'sm:grid-cols-2' : ''} gap-2">
                        ${q.options.map((opt, oIdx) => `
                            <button onclick="answerPractice(${qIdx}, ${oIdx})" id="p-opt-${qIdx}-${oIdx}" class="p-opt-${qIdx} text-left px-4 py-3 rounded-lg bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-sm text-zinc-300 transition flex items-center gap-3">
                                <span class="w-6 h-6 rounded-md bg-[#121215] border border-[#27272a] text-xs font-mono flex items-center justify-center shrink-0 text-zinc-400">
                                    ${q.type === 'tf' ? (oIdx === 0 ? 'V' : 'F') : String.fromCharCode(65 + oIdx)}
                                </span>
                                <span>${opt}</span>
                            </button>
                        `).join('')}
                    </div>

                    <div id="p-feedback-${qIdx}" class="hidden p-3.5 rounded-lg text-xs leading-relaxed"></div>
                </div>
            `).join('');
        }

        function answerPractice(qIdx, selectedIdx) {
            const q = appState.studyData.practice[qIdx];
            const isCorrect = selectedIdx === q.correctIndex;

            document.querySelectorAll(`.p-opt-${qIdx}`).forEach((btn, idx) => {
                btn.disabled = true;
                btn.classList.remove('hover:bg-zinc-900');
                if (idx === q.correctIndex) {
                    btn.className = `p-opt-${qIdx} text-left px-4 py-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-3`;
                } else if (idx === selectedIdx && !isCorrect) {
                    btn.className = `p-opt-${qIdx} text-left px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/40 text-sm text-red-200 flex items-center gap-3`;
                } else {
                    btn.classList.add('opacity-50');
                }
            });

            const fb = document.getElementById(`p-feedback-${qIdx}`);
            fb.classList.remove('hidden');
            fb.className = `p-3.5 rounded-lg text-xs leading-relaxed border ${isCorrect ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200' : 'bg-red-950/40 border-red-500/30 text-red-200'}`;
            fb.innerHTML = `<strong class="font-semibold">${isCorrect ? 'Correto!' : 'Incorreto.'}</strong> ${q.explanation}`;
        }

        async function generateMorePractice() {
            const btn = document.getElementById('btn-more-practice');
            btn.disabled = true;
            btn.innerHTML = `<div class="loader !w-3.5 !h-3.5"></div><span>A gerar...</span>`;

            const prompt = `Com base nestes apontamentos de ${appState.subject}, gera 5 NOVOS exercícios práticos diferentes dos anteriores (mistura de escolha múltipla "mc" e verdadeiro/falso "tf") em Português de Portugal.
Apontamentos: ${appState.notesText}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'ARRAY',
                        items: {
                            type: 'OBJECT',
                            properties: {
                                type: { type: 'STRING' },
                                question: { type: 'STRING' },
                                options: { type: 'ARRAY', items: { type: 'STRING' } },
                                correctIndex: { type: 'INTEGER' },
                                explanation: { type: 'STRING' }
                            },
                            required: ['type', 'question', 'options', 'correctIndex', 'explanation']
                        }
                    }
                }
            };

            try {
                const res = await callGeminiAPI(payload);
                appState.studyData.practice = JSON.parse(res);
                renderPracticeView();
                showToast('Novos exercícios prontos!', 'success');
            } catch (e) {
                showToast(e.message || 'Erro ao gerar novos exercícios.', 'error');
            } finally {
                btn.disabled = false;
                btn.innerHTML = `<i data-lucide="refresh-cw" class="w-3.5 h-3.5 text-indigo-400"></i><span>Gerar Novos Exercícios</span>`;
                lucide.createIcons();
            }
        }

        // =========================================================
        // RENDERIZAÇÃO E AVALIAÇÃO: TESTE FINAL
        // =========================================================
        function startExamTimer() {
            if (appState.examTimerInterval) clearInterval(appState.examTimerInterval);
            appState.examSecondsLeft = 45 * 60;
            updateExamTimerDisplay();

            appState.examTimerInterval = setInterval(() => {
                if (appState.examSubmitted) {
                    clearInterval(appState.examTimerInterval);
                    return;
                }
                if (appState.examSecondsLeft > 0) {
                    appState.examSecondsLeft--;
                    updateExamTimerDisplay();
                }
            }, 1000);
        }

        function updateExamTimerDisplay() {
            const mins = String(Math.floor(appState.examSecondsLeft / 60)).padStart(2, '0');
            const secs = String(appState.examSecondsLeft % 60).padStart(2, '0');
            document.getElementById('exam-timer').textContent = `${mins}:${secs}`;
        }

        function renderExamView() {
            const container = document.getElementById('exam-questions-container');
            const exam = appState.studyData.exam || [];
            document.getElementById('exam-result-card').classList.add('hidden');
            document.getElementById('exam-submit-bar').classList.remove('hidden');

            container.innerHTML = exam.map((q, idx) => {
                let inputHtml = '';
                if (q.type === 'short') {
                    inputHtml = `
                        <textarea oninput="saveExamAnswer(${idx}, this.value)" rows="3" placeholder="Escreve aqui a tua resposta completa..." class="w-full bg-[#09090b] border border-[#27272a] focus:border-indigo-500 rounded-lg p-3 text-sm text-zinc-200 placeholder-zinc-600 outline-hidden transition"></textarea>
                    `;
                } else {
                    inputHtml = `
                        <div class="grid grid-cols-1 ${q.type === 'tf' ? 'sm:grid-cols-2' : ''} gap-2">
                            ${q.options.map((opt, oIdx) => `
                                <label onclick="selectExamOption(${idx}, ${oIdx})" id="exam-opt-${idx}-${oIdx}" class="exam-opt-${idx} cursor-pointer px-4 py-3 rounded-lg bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-sm text-zinc-300 flex items-center gap-3 transition">
                                    <span class="w-5 h-5 rounded-full border border-zinc-600 flex items-center justify-center text-xs font-mono shrink-0">
                                        ${q.type === 'tf' ? (oIdx === 0 ? 'V' : 'F') : String.fromCharCode(65 + oIdx)}
                                    </span>
                                    <span>${opt}</span>
                                </label>
                            `).join('')}
                        </div>
                    `;
                }

                return `
                    <div class="bg-[#121215] border border-[#27272a] rounded-xl p-5 space-y-3.5">
                        <div class="flex items-start justify-between gap-3">
                            <p class="text-sm sm:text-base font-medium text-white leading-relaxed">
                                <span class="text-indigo-400 font-mono mr-1.5">${idx + 1}.</span> ${q.question}
                            </p>
                            <span class="shrink-0 text-xs font-mono px-2.5 py-1 rounded bg-[#09090b] border border-[#27272a] text-indigo-300">
                                ${q.points} val.
                            </span>
                        </div>
                        ${inputHtml}
                        <div id="exam-q-feedback-${idx}" class="hidden p-3.5 rounded-lg text-xs leading-relaxed"></div>
                    </div>
                `;
            }).join('');
        }

        function selectExamOption(qIdx, oIdx) {
            if (appState.examSubmitted) return;
            appState.examAnswers[qIdx] = String(oIdx);

            document.querySelectorAll(`.exam-opt-${qIdx}`).forEach((el, idx) => {
                if (idx === oIdx) {
                    el.className = `exam-opt-${qIdx} cursor-pointer px-4 py-3 rounded-lg bg-indigo-500/15 border border-indigo-500 text-sm text-white flex items-center gap-3 transition`;
                } else {
                    el.className = `exam-opt-${qIdx} cursor-pointer px-4 py-3 rounded-lg bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-sm text-zinc-300 flex items-center gap-3 transition`;
                }
            });
        }

        function saveExamAnswer(qIdx, val) {
            if (appState.examSubmitted) return;
            appState.examAnswers[qIdx] = val;
        }

        async function submitExam() {
            const exam = appState.studyData.exam || [];
            const btn = document.getElementById('btn-submit-exam');
            btn.disabled = true;
            btn.innerHTML = `<div class="loader !w-4 !h-4"></div><span>A corrigir o teste com IA...</span>`;

            // Preparar dados para correção pela IA (incluindo respostas curtas)
            const submissionSummary = exam.map((q, idx) => ({
                index: idx,
                question: q.question,
                type: q.type,
                maxPoints: q.points,
                options: q.options,
                expectedAnswer: q.correctAnswer,
                studentAnswer: appState.examAnswers[idx] ?? '(Sem resposta)'
            }));

            const prompt = `Corrige este teste de ${appState.subject} (escala de 0 a 20 valores, Portugal).
Para questões "mc" e "tf", studentAnswer é o índice ("0", "1", etc.) e expectedAnswer é o índice correto.
Para questões "short", avalia o rigor científico e clareza da resposta do aluno face à resposta esperada, atribuindo pontuação parcial se aplicável.

Submissão:
${JSON.stringify(submissionSummary)}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'OBJECT',
                        properties: {
                            totalScore: { type: 'NUMBER' },
                            overallFeedback: { type: 'STRING' },
                            questionResults: {
                                type: 'ARRAY',
                                items: {
                                    type: 'OBJECT',
                                    properties: {
                                        index: { type: 'INTEGER' },
                                        earnedPoints: { type: 'NUMBER' },
                                        isCorrect: { type: 'BOOLEAN' },
                                        comment: { type: 'STRING' }
                                    },
                                    required: ['index', 'earnedPoints', 'isCorrect', 'comment']
                                }
                            }
                        },
                        required: ['totalScore', 'overallFeedback', 'questionResults']
                    }
                }
            };

            try {
                const raw = await callGeminiAPI(payload);
                const grading = JSON.parse(raw);
                appState.examSubmitted = true;

                const score = Math.min(20, Math.max(0, Number(grading.totalScore.toFixed(1))));
                const pct = Math.round((score / 20) * 100);

                document.getElementById('exam-result-card').classList.remove('hidden');
                document.getElementById('exam-submit-bar').classList.add('hidden');
                document.getElementById('exam-grade-headline').textContent = `${score.toString().replace('.', ',')} valores (${pct}%)`;
                document.getElementById('exam-score-20').textContent = `${score} / 20`;
                document.getElementById('exam-feedback-summary').textContent = grading.overallFeedback;

                grading.questionResults.forEach(res => {
                    const fb = document.getElementById(`exam-q-feedback-${res.index}`);
                    if (fb) {
                        fb.classList.remove('hidden');
                        fb.className = `p-3.5 rounded-lg text-xs leading-relaxed border ${res.isCorrect ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200' : 'bg-amber-950/40 border-amber-500/30 text-amber-200'}`;
                        fb.innerHTML = `<strong>Cotação: ${res.earnedPoints} val.</strong> — ${res.comment}`;
                    }
                });

                window.scrollTo({ top: 0, behavior: 'smooth' });
                showToast('Teste corrigido pela IA!', 'success');
            } catch (e) {
                showToast(e.message || 'Erro ao corrigir o teste. Tenta novamente.', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4"></i><span>Submeter Teste para Correção</span>`;
                lucide.createIcons();
            }
        }

        async function regenerateExam() {
            showToast('A gerar uma nova versão do teste...');
            const prompt = `Gera uma NOVA versão de um teste final de ${appState.subject} (8 questões: escolha múltipla "mc", verdadeiro/falso "tf" e 2 de resposta curta "short", somando exatamente 20 valores) em Português de Portugal.
Apontamentos: ${appState.notesText}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: 'ARRAY',
                        items: {
                            type: 'OBJECT',
                            properties: {
                                id: { type: 'INTEGER' },
                                type: { type: 'STRING' },
                                points: { type: 'NUMBER' },
                                question: { type: 'STRING' },
                                options: { type: 'ARRAY', items: { type: 'STRING' } },
                                correctAnswer: { type: 'STRING' }
                            },
                            required: ['id', 'type', 'points', 'question', 'options', 'correctAnswer']
                        }
                    }
                }
            };

            try {
                const raw = await callGeminiAPI(payload);
                appState.studyData.exam = JSON.parse(raw);
                appState.examAnswers = {};
                appState.examSubmitted = false;
                renderExamView();
                startExamTimer();
                showToast('Novo teste pronto!', 'success');
            } catch (e) {
                showToast(e.message || 'Não foi possível gerar novo teste.', 'error');
            }
        }

        // =========================================================
        // TUTOR IA (CHAT)
        // =========================================================
        function askTutorQuick(text) {
            document.getElementById('tutor-input').value = text;
            handleTutorSubmit(new Event('submit'));
        }

        async function handleTutorSubmit(e) {
            e.preventDefault();
            const input = document.getElementById('tutor-input');
            const msg = input.value.trim();
            if (!msg) return;

            input.value = '';
            appendTutorMessage('user', msg);

            const loadingId = 'tutor-typing-' + Date.now();
            appendTutorLoading(loadingId);

            appState.chatHistory.push({ role: 'user', parts: [{ text: msg }] });

            const systemPrompt = `És um tutor escolar simpático e claro em Português Europeu (Portugal) para a disciplina de ${appState.subject}. Responde de forma concisa, organizada e pedagógica com base nos seguintes apontamentos do aluno:\n\n${appState.notesText}`;

            const payload = {
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: appState.chatHistory
            };

            try {
                const reply = await callGeminiAPI(payload);
                document.getElementById(loadingId)?.remove();
                appendTutorMessage('ai', reply);
                appState.chatHistory.push({ role: 'model', parts: [{ text: reply }] });
            } catch (err) {
                document.getElementById(loadingId)?.remove();
                appendTutorMessage('ai', `Não consegui obter uma resposta do Gemini: ${err.message || 'falha inesperada.'}`);
            }
        }

        function appendTutorMessage(sender, text) {
            const container = document.getElementById('tutor-messages');
            const wrapper = document.createElement('div');

            if (sender === 'user') {
                wrapper.className = 'flex justify-end';
                wrapper.innerHTML = `
                    <div class="bg-indigo-600 text-white rounded-2xl rounded-tr-none px-4 py-3 text-sm max-w-xl leading-relaxed">
                        ${escapeHtml(text)}
                    </div>
                `;
            } else {
                wrapper.className = 'flex items-start gap-3';
                wrapper.innerHTML = `
                    <div class="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                        <i data-lucide="sparkles" class="w-4 h-4"></i>
                    </div>
                    <div class="bg-[#09090b] border border-[#27272a] rounded-2xl rounded-tl-none px-4 py-3 text-sm text-zinc-200 max-w-2xl leading-relaxed whitespace-pre-line">
                        ${escapeHtml(text)}
                    </div>
                `;
            }

            container.appendChild(wrapper);
            lucide.createIcons();
            container.scrollTop = container.scrollHeight;
        }

        function appendTutorLoading(id) {
            const container = document.getElementById('tutor-messages');
            const div = document.createElement('div');
            div.id = id;
            div.className = 'flex items-center gap-3';
            div.innerHTML = `
                <div class="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                    <i data-lucide="sparkles" class="w-4 h-4"></i>
                </div>
                <div class="bg-[#09090b] border border-[#27272a] rounded-2xl px-4 py-3 flex items-center gap-2">
                    <div class="loader !w-4 !h-4"></div>
                    <span class="text-xs text-zinc-400">A pensar...</span>
                </div>
            `;
            container.appendChild(div);
            lucide.createIcons();
            container.scrollTop = container.scrollHeight;
        }

        function escapeHtml(str) {
            return str
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }
