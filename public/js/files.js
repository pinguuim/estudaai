const MAX_INLINE_FILE_BYTES = 10 * 1024 * 1024;
const MAX_INLINE_TOTAL_BYTES = 10 * 1024 * 1024;
const INLINE_IMAGE_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif'
]);
const OFFICE_EXTENSIONS = new Set(['pptx', 'docx', 'xlsx']);

function setupDragAndDrop() {
            const dropZone = document.getElementById('drop-zone');
            const fileInput = document.getElementById('file-input');

            dropZone.addEventListener('click', () => fileInput.click());

            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('border-indigo-500', 'bg-indigo-500/5');
            });

            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-500/5');
            });

            dropZone.addEventListener('drop', async (e) => {
                e.preventDefault();
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-500/5');
                if (e.dataTransfer.files?.length) {
                    await handleFiles(e.dataTransfer.files);
                }
            });

            fileInput.addEventListener('change', async (e) => {
                if (e.target.files?.length) {
                    await handleFiles(e.target.files);
                    fileInput.value = '';
                }
            });
        }

        async function handleFiles(fileList) {
            for (const file of fileList) {
                try {
                    const extension = file.name.split('.').pop().toLowerCase();
                    if (extension === 'pdf') {
                        if (file.size > MAX_INLINE_FILE_BYTES || getInlineFileBytes() + file.size > MAX_INLINE_TOTAL_BYTES) {
                            throw new Error('Os PDFs e imagens não podem ultrapassar 10 MB no total.');
                        }
                        const text = await extractTextFromPDF(file);
                        const base64Data = await fileToBase64(file);
                        appState.uploadedFiles.push({
                            name: file.name,
                            type: 'pdf',
                            textContent: text,
                            base64Data: base64Data.split(',')[1],
                            mimeType: 'application/pdf',
                            sizeBytes: file.size
                        });
                    } else if (file.type.startsWith('image/')) {
                        if (!INLINE_IMAGE_TYPES.has(file.type)) {
                            throw new Error('Formato de imagem não suportado. Usa JPG, PNG, WebP, HEIC ou HEIF.');
                        }
                        if (file.size > MAX_INLINE_FILE_BYTES || getInlineFileBytes() + file.size > MAX_INLINE_TOTAL_BYTES) {
                            throw new Error('Os PDFs e imagens não podem ultrapassar 10 MB no total.');
                        }
                        const base64Data = await fileToBase64(file);
                        appState.uploadedFiles.push({
                            name: file.name,
                            type: 'image',
                            base64Data: base64Data.split(',')[1],
                            mimeType: file.type,
                            sizeBytes: file.size
                        });
                    } else if (OFFICE_EXTENSIONS.has(extension)) {
                        const formData = new FormData();
                        formData.append('file', file);
                        const response = await fetch('/api/extract', { method: 'POST', body: formData });
                        const result = await response.json();
                        if (!response.ok) throw new Error(result.error || 'Não foi possível extrair o conteúdo do ficheiro.');
                        appState.uploadedFiles.push({
                            name: file.name,
                            type: 'text',
                            textContent: result.text
                        });
                    } else if (['txt', 'md', 'csv'].includes(extension)) {
                        const text = await file.text();
                        appState.uploadedFiles.push({
                            name: file.name,
                            type: 'text',
                            textContent: text
                        });
                    } else {
                        throw new Error('Formato não suportado. Usa PDF, PPTX, DOCX, XLSX, CSV, TXT, Markdown ou uma imagem compatível.');
                    }
                    showToast(`Ficheiro "${file.name}" carregado.`, 'success');
                } catch (err) {
                    showToast(`${file.name}: ${err.message || 'não foi possível ler o ficheiro.'}`, 'error');
                }
            }
            renderUploadedFiles();
        }

        function getInlineFileBytes() {
            return appState.uploadedFiles.reduce((total, file) => total + (file.sizeBytes || 0), 0);
        }

        async function extractTextFromPDF(file) {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const content = await page.getTextContent();
                fullText += content.items.map(item => item.str).join(' ') + '\n';
            }
            return fullText;
        }

        function fileToBase64(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }

        function renderUploadedFiles() {
            const list = document.getElementById('uploaded-files-list');
            if (appState.uploadedFiles.length === 0) {
                list.classList.add('hidden');
                list.innerHTML = '';
                return;
            }
            list.classList.remove('hidden');
            list.innerHTML = appState.uploadedFiles.map((f, idx) => `
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#09090b] border border-[#27272a] text-xs text-zinc-300">
                    <i data-lucide="${f.type === 'image' ? 'image' : 'file-text'}" class="w-3.5 h-3.5 text-indigo-400"></i>
                    <span class="max-w-[180px] truncate">${escapeHtml(f.name)}</span>
                    <button onclick="removeFile(${idx})" class="text-zinc-500 hover:text-red-400 ml-1">
                        <i data-lucide="x" class="w-3.5 h-3.5"></i>
                    </button>
                </div>
            `).join('');
            lucide.createIcons();
        }

        function removeFile(idx) {
            appState.uploadedFiles.splice(idx, 1);
            renderUploadedFiles();
        }

        // Exemplo Pré-carregado (Geografia 8.º Ano do Utilizador)
