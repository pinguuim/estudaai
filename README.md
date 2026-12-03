# EstudaIA

Aplicação de estudo em português que cria planos, resumos, flashcards e exercícios com o Gemini.

## Requisitos

- Node.js 20 ou superior
- Uma chave da API Gemini

## Configuração

1. Instala as dependências com `npm install`.
2. Cria `.env` a partir de `.env.example`.
3. Define a chave em `GEMINI_API_KEY` no `.env`.
4. Inicia a aplicação com `npm start` e abre `http://localhost:3000`.

Não abras `public/index.html` diretamente: o frontend usa as rotas do servidor para extrair documentos Office e contactar o Gemini. A chave fica no servidor e não é enviada ao navegador.

## Ficheiros suportados

- PDF: extração de texto e análise visual pelo Gemini
- PPTX: texto dos diapositivos
- DOCX: texto do documento
- XLSX: valores das folhas de cálculo
- CSV, TXT e Markdown
- Imagens JPEG, PNG, WebP, HEIC e HEIF

Os documentos Office são convertidos em texto antes da análise; imagens incorporadas em apresentações ou documentos não são extraídas. PDFs e imagens têm um limite conjunto de 10 MB por sessão de carregamento; ficheiros Office têm um limite de 15 MB e o texto extraído é limitado a 500.000 caracteres.

Executa `npm test` para validar a extração dos formatos Office.
