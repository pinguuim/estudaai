async function callGeminiAPI(payload, retries = 3) {
            for (let attempt = 0; attempt <= retries; attempt++) {
                try {
                    const response = await fetch('/api/gemini', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });

                    const data = await response.json();
                    if (!response.ok) {
                        const error = new Error(data.error || `Erro HTTP ${response.status}`);
                        error.status = response.status;
                        throw error;
                    }

                    const text = data.text;
                    if (!text) throw new Error('Resposta vazia da IA');
                    return text;
                } catch (err) {
                    if (attempt === retries) throw err;
                    if (err.status && err.status < 500 && err.status !== 429) throw err;
                    await new Promise(res => setTimeout(res, Math.pow(2, attempt) * 1000));
                }
            }
        }

        // Enviar os ficheiros visuais diretamente ao Gemini, além do texto extraído.
        function buildUserContentParts(promptText) {
            const parts = [{ text: promptText }];
            for (const f of appState.uploadedFiles) {
                if ((f.type === 'image' || f.type === 'pdf') && f.base64Data) {
                    parts.push({
                        inlineData: {
                            mimeType: f.mimeType,
                            data: f.base64Data
                        }
                    });
                }
            }
            return parts;
        }

        function getCombinedTextContext() {
            const manualNotes = document.getElementById('input-notes').value.trim();
            const fileTexts = appState.uploadedFiles
                .filter(f => f.textContent)
                .map(f => `--- Ficheiro: ${f.name} ---\n${f.textContent}`)
                .join('\n\n');
            return [manualNotes, fileTexts].filter(Boolean).join('\n\n');
        }

        // Gerar Plano, Resumo, Flashcards, Exercícios e Teste Final
